from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict, Any
from datetime import date, timedelta
from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.db_models import User, Resume, Interview, Question, Achievement, Leaderboard
from app.schemas.schemas import DashboardStats, LeaderboardOut, AchievementOut
from app.services.ai_service import AIService

router = APIRouter(prefix="/analytics", tags=["Analytics & Gamification"])

@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Total Resumes
    resumes_count = db.query(Resume).filter(Resume.user_id == current_user.id).count()
    
    # User's interviews
    interviews = db.query(Interview).filter(Interview.user_id == current_user.id).order_by(Interview.created_at.desc()).all()
    
    completed_interviews = [i for i in interviews if i.overall_score > 0]
    interviews_count = len(completed_interviews)
    
    # Calculate average score
    avg_score = 0.0
    if interviews_count > 0:
        avg_score = float(sum(i.overall_score for i in completed_interviews) / interviews_count)
        
    # Get weekly progress graph (past 7 days)
    weekly_progress = []
    today = date.today()
    for i in range(6, -1, -1):
        day_date = today - timedelta(days=i)
        day_name = day_date.strftime("%a")
        
        # Calculate avg score of interviews completed on this day
        day_interviews = [
            interview for interview in completed_interviews
            if interview.created_at.date() == day_date
        ]
        
        if day_interviews:
            day_score = int(sum(x.overall_score for x in day_interviews) / len(day_interviews))
        else:
            day_score = 0
            
        weekly_progress.append({"day": day_name, "score": day_score})
        
    # Get performance trends by category
    category_scores = {}
    for interview in completed_interviews:
        if interview.weakness_analysis:
            for cat, score in interview.weakness_analysis.items():
                if cat not in category_scores:
                    category_scores[cat] = []
                category_scores[cat].append(score)
                
    performance_trend = []
    for cat, scores in category_scores.items():
        performance_trend.append({
            "name": cat,
            "score": int(sum(scores) / len(scores))
        })
        
    # Default tags if empty
    if not performance_trend:
        performance_trend = [
            {"name": "Technical", "score": 0},
            {"name": "Behavioral", "score": 0},
            {"name": "HR", "score": 0},
            {"name": "Coding", "score": 0},
            {"name": "Managerial", "score": 0}
        ]

    return DashboardStats(
        interviews_completed=interviews_count,
        average_score=round(avg_score, 1),
        streak_count=current_user.streak_count,
        total_resumes=resumes_count,
        recent_interviews=interviews[:5],  # returns up to 5 recent interviews
        weekly_progress=weekly_progress,
        performance_trend=performance_trend
    )

@router.get("/weaknesses")
def get_weakness_analysis(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    interviews = db.query(Interview).filter(
        Interview.user_id == current_user.id,
        Interview.overall_score > 0
    ).all()
    
    if not interviews:
        return {
            "radar_data": [
                {"subject": "Technical", "score": 0, "fullMark": 100},
                {"subject": "Behavioral", "score": 0, "fullMark": 100},
                {"subject": "HR", "score": 0, "fullMark": 100},
                {"subject": "Coding", "score": 0, "fullMark": 100},
                {"subject": "Managerial", "score": 0, "fullMark": 100}
            ],
            "weaknesses": ["No interview data available yet. Please complete a mock interview to run weakness diagnostic analysis."]
        }
        
    # Aggregate category scores
    cat_scores = {}
    for interview in interviews:
        if interview.weakness_analysis:
            for cat, val in interview.weakness_analysis.items():
                if cat not in cat_scores:
                    cat_scores[cat] = []
                cat_scores[cat].append(val)
                
    radar_data = []
    weak_categories = []
    
    for cat, scores in cat_scores.items():
        avg_cat_score = int(sum(scores) / len(scores))
        radar_data.append({
            "subject": cat,
            "score": avg_cat_score,
            "fullMark": 100
        })
        if avg_cat_score < 75:
            weak_categories.append(cat)
            
    # Gather low-scoring questions
    weak_questions = db.query(Question).join(Interview).filter(
        Interview.user_id == current_user.id,
        Question.score > 0,
        Question.score < 75
    ).limit(5).all()
    
    weakness_bullets = []
    for cat in weak_categories:
        weakness_bullets.append(f"Demonstrated weaker answers in '{cat}' questions (average score below 75%).")
        
    for q in weak_questions:
        weakness_bullets.append(f"Difficulty answering question: '{q.question_text[:70]}...' (Score: {q.score}%)")
        
    if not weakness_bullets:
        weakness_bullets.append("Excellent performance! No immediate major weaknesses detected. Keep practicing to maintain excellence.")
        
    return {
        "radar_data": radar_data,
        "weaknesses": weakness_bullets
    }

@router.get("/roadmap")
def get_personalized_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch user's weaknesses
    weakness_info = get_weakness_analysis(current_user, db)
    
    # Fetch recent completed interviews
    interviews = db.query(Interview).filter(
        Interview.user_id == current_user.id,
        Interview.overall_score > 0
    ).limit(3).all()
    
    history_list = [{"role": i.job_role, "score": i.overall_score, "type": i.interview_type} for i in interviews]
    
    # Call Gemini
    roadmap = AIService.generate_learning_roadmap(weakness_info, history_list)
    return roadmap

@router.get("/career-advice")
def get_career_advice(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get user resume
    latest_resume = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc()).first()
    resume_data = latest_resume.parsed_data if latest_resume else {}
    
    # Get interview scores
    interviews = db.query(Interview).filter(
        Interview.user_id == current_user.id,
        Interview.overall_score > 0
    ).all()
    
    history_list = [{"role": i.job_role, "score": i.overall_score} for i in interviews]
    
    advice = AIService.generate_career_advice(resume_data, history_list)
    return advice

@router.get("/leaderboard", response_model=List[LeaderboardOut])
def get_leaderboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    entries = db.query(
        Leaderboard.score,
        Leaderboard.interviews_completed,
        User.full_name,
        User.email
    ).join(User, Leaderboard.user_id == User.id).order_by(Leaderboard.score.desc()).all()
    
    out = []
    for rank, entry in enumerate(entries, start=1):
        out.append(LeaderboardOut(
            rank=rank,
            full_name=entry.full_name,
            email=entry.email,
            score=entry.score,
            interviews_completed=entry.interviews_completed
        ))
    return out

@router.get("/badges", response_model=List[AchievementOut])
def get_unlocked_badges(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(Achievement).filter(Achievement.user_id == current_user.id).order_by(Achievement.unlocked_at.desc()).all()
