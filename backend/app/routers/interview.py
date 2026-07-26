from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.db_models import User, Resume, Interview, Question, Achievement, Leaderboard
from app.schemas.schemas import InterviewCreate, InterviewOut, QuestionOut, AnswerSubmit
from app.services.ai_service import AIService

router = APIRouter(prefix="/interview", tags=["Interviews"])

@router.post("/setup", response_model=InterviewOut, status_code=status.HTTP_201_CREATED)
def setup_interview(
    setup: InterviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch user's latest resume to tailor questions
    latest_resume = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc()).first()
    resume_data = latest_resume.parsed_data if latest_resume else {}
    
    # Generate Questions using AIService
    company = setup.company_name or "General"
    title_display = f"{setup.difficulty} {setup.interview_type} Interview for {setup.job_role} at {company}"
    
    # Create Interview Object
    db_interview = Interview(
        user_id=current_user.id,
        title=title_display,
        company_name=setup.company_name,
        job_role=setup.job_role,
        interview_type=setup.interview_type,
        difficulty=setup.difficulty,
        mode=setup.mode,
        overall_score=0,
        weakness_analysis={}
    )
    db.add(db_interview)
    db.commit()
    db.refresh(db_interview)
    
    try:
        raw_questions = AIService.generate_interview_questions(
            resume_data=resume_data,
            company=company,
            role=setup.job_role,
            difficulty=setup.difficulty,
            interview_type=setup.interview_type,
            count=setup.question_count or 7
        )
        
        # Save generated questions to DB
        for item in raw_questions:
            db_question = Question(
                interview_id=db_interview.id,
                question_text=item.get("question_text", "Explain your experience in software engineering."),
                category=item.get("category", setup.interview_type),
                sample_solution=item.get("sample_solution", "")
            )
            db.add(db_question)
            
        db.commit()
        db.refresh(db_interview)
        return db_interview
        
    except Exception as e:
        # If question generation fails, delete the empty interview record and raise error
        db.delete(db_interview)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate questions: {str(e)}"
        )

@router.get("/my-interviews", response_model=List[InterviewOut])
def get_user_interviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Interview).filter(Interview.user_id == current_user.id).order_by(Interview.created_at.desc()).all()

@router.get("/{interview_id}", response_model=InterviewOut)
def get_interview(
    interview_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    interview = db.query(Interview).filter(Interview.id == interview_id, Interview.user_id == current_user.id).first()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found")
    return interview

@router.post("/{interview_id}/answer/{question_id}", response_model=QuestionOut)
def submit_answer(
    interview_id: str,
    question_id: str,
    answer_in: AnswerSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify interview ownership
    interview = db.query(Interview).filter(Interview.id == interview_id, Interview.user_id == current_user.id).first()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview session not found")
        
    question = db.query(Question).filter(Question.id == question_id, Question.interview_id == interview.id).first()
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found in this session")
        
    # Evaluate answer using AIService
    evaluation = AIService.evaluate_answer(
        question=question.question_text,
        category=question.category,
        sample_solution=question.sample_solution or "Accurate explanation",
        user_answer=answer_in.answer
    )
    
    # Save answer and feedback
    question.user_answer = answer_in.answer
    question.score = evaluation.get("score", 70)
    question.feedback = evaluation
    question.answered_at = datetime.utcnow()
    
    db.commit()
    db.refresh(question)
    return question

@router.post("/{interview_id}/finish", response_model=InterviewOut)
def finish_interview(
    interview_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    interview = db.query(Interview).filter(Interview.id == interview_id, Interview.user_id == current_user.id).first()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found")
        
    answered_questions = [q for q in interview.questions if q.user_answer is not None]
    if not answered_questions:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No questions have been answered yet.")
        
    # Calculate overall score
    total_score = sum(q.score for q in answered_questions)
    overall_score = int(total_score / len(answered_questions))
    interview.overall_score = overall_score
    
    # Aggregate weakness analysis
    cat_scores = {}
    for q in answered_questions:
        cat = q.category.capitalize()
        if cat not in cat_scores:
            cat_scores[cat] = []
        cat_scores[cat].append(q.score)
        
    weakness_summary = {cat: int(sum(scores)/len(scores)) for cat, scores in cat_scores.items()}
    interview.weakness_analysis = weakness_summary
    
    db.commit()
    
    # Update Leaderboard
    lb = db.query(Leaderboard).filter(Leaderboard.user_id == current_user.id).first()
    if not lb:
        lb = Leaderboard(user_id=current_user.id, score=0, interviews_completed=0)
        db.add(lb)
        
    lb.score += overall_score
    lb.interviews_completed += 1
    lb.updated_at = datetime.utcnow()
    db.commit()
    
    # Gamification: Unlock achievements/badges
    unlock_badges(db, current_user.id, lb.interviews_completed, overall_score, current_user.streak_count)
    
    db.refresh(interview)
    return interview

def unlock_badges(db: Session, user_id: str, completed_count: int, latest_score: int, streak_count: int):
    badges_to_check = []
    
    if completed_count >= 1:
        badges_to_check.append({
            "name": "First Step",
            "desc": "Completed your first interview simulation.",
            "icon": "Award"
        })
    if completed_count >= 5:
        badges_to_check.append({
            "name": "Interview Veteran",
            "desc": "Completed 5 mock interviews.",
            "icon": "ShieldCheck"
        })
    if latest_score >= 90:
        badges_to_check.append({
            "name": "A-Grade Professional",
            "desc": "Scored 90%+ in a single interview simulation.",
            "icon": "Zap"
        })
    if streak_count >= 5:
        badges_to_check.append({
            "name": "Unstoppable",
            "desc": "Maintained a 5-day practice streak.",
            "icon": "Flame"
        })
        
    for badge in badges_to_check:
        # Check if already unlocked
        exists = db.query(Achievement).filter(
            Achievement.user_id == user_id,
            Achievement.badge_name == badge["name"]
        ).first()
        
        if not exists:
            new_badge = Achievement(
                user_id=user_id,
                badge_name=badge["name"],
                description=badge["desc"],
                badge_icon=badge["icon"]
            )
            db.add(new_badge)
            
    db.commit()
