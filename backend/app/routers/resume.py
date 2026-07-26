from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.db_models import User, Resume, CoverLetter
from app.schemas.schemas import ResumeOut, ResumeImproveRequest, ResumeImproveResponse, CoverLetterRequest, CoverLetterOut
from app.services.resume_parser import ResumeParser
from app.services.ai_service import AIService

router = APIRouter(prefix="/resume", tags=["Resumes & Cover Letters"])

@router.post("/upload", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Ensure allowed extensions
    filename = file.filename
    ext = filename.split(".")[-1].lower()
    if ext not in ["pdf", "docx", "doc"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload PDF or DOCX."
        )
    
    try:
        file_bytes = await file.read()
        
        # Parse resume text and components using ResumeParser
        file_content, parsed_data = ResumeParser.parse_resume(filename, file_bytes)
        
        # Run ATS Review on the text and components
        ats_analysis = AIService.analyze_resume_ats(parsed_data, file_content)
        ats_score = ats_analysis.get("ats_score", 70)
        
        # Save to DB
        db_resume = Resume(
            user_id=current_user.id,
            filename=filename,
            file_content=file_content,
            parsed_data=parsed_data,
            ats_score=ats_score,
            ats_analysis=ats_analysis
        )
        db.add(db_resume)
        db.commit()
        db.refresh(db_resume)
        
        return db_resume
        
    except ValueError as val_err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(val_err))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while parsing the resume: {str(e)}"
        )

@router.get("/my-resumes", response_model=List[ResumeOut])
def get_user_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc()).all()

@router.get("/{resume_id}", response_model=ResumeOut)
def get_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume

@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    db.delete(resume)
    db.commit()
    return None

@router.post("/improve", response_model=ResumeImproveResponse)
def improve_bullet(
    req: ResumeImproveRequest,
    current_user: User = Depends(get_current_user)
):
    improved_data = AIService.improve_bullet_point(req.bullet_point, req.job_title)
    return improved_data

@router.post("/cover-letter", response_model=CoverLetterOut)
def generate_cover_letter_endpoint(
    req: CoverLetterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume_text = ""
    if req.resume_id:
        resume = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
        if resume:
            resume_text = resume.file_content or ""
    
    # Generate content using Gemini service
    letter_content = AIService.generate_cover_letter(
        resume_text=resume_text,
        job_desc=req.job_description,
        job_title=req.job_title,
        company=req.company_name
    )
    
    # Save to Database
    db_letter = CoverLetter(
        user_id=current_user.id,
        resume_id=req.resume_id,
        job_description=req.job_description,
        job_title=req.job_title,
        company_name=req.company_name,
        letter_content=letter_content
    )
    db.add(db_letter)
    db.commit()
    db.refresh(db_letter)
    
    return db_letter

@router.get("/cover-letters/all", response_model=List[CoverLetterOut])
def get_user_cover_letters(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(CoverLetter).filter(CoverLetter.user_id == current_user.id).order_by(CoverLetter.created_at.desc()).all()
