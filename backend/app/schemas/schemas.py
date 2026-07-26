from pydantic import BaseModel, EmailStr, Field
from typing import List, Dict, Any, Optional
from datetime import datetime, date

# ==========================================
# AUTHENTICATION SCHEMAS
# ==========================================

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    password: Optional[str] = None
    avatar_url: Optional[str] = None

class UserOut(UserBase):
    id: str
    streak_count: int
    last_activity_date: Optional[date] = None
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[str] = None


# ==========================================
# RESUME & ATS SCHEMAS
# ==========================================

class ResumeOut(BaseModel):
    id: str
    filename: str
    parsed_data: Optional[Dict[str, Any]] = None
    ats_score: int
    ats_analysis: Optional[Dict[str, Any]] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class ResumeImproveRequest(BaseModel):
    bullet_point: str
    job_title: Optional[str] = None

class ResumeImproveResponse(BaseModel):
    original: str
    improved: str
    explanation: str


# ==========================================
# COVER LETTER SCHEMAS
# ==========================================

class CoverLetterRequest(BaseModel):
    resume_id: Optional[str] = None
    job_description: str
    job_title: str
    company_name: str

class CoverLetterOut(BaseModel):
    id: str
    job_title: str
    company_name: str
    letter_content: str
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# INTERVIEW & QUESTION SCHEMAS
# ==========================================

class InterviewCreate(BaseModel):
    company_name: Optional[str] = None
    job_role: str
    interview_type: str = "Technical"  # HR, Technical, Behavioral, Coding, Managerial
    difficulty: str = "Mid"            # Entry, Mid, Senior
    mode: str = "text"                 # text, voice, coding
    custom_skills: Optional[str] = None
    question_count: Optional[int] = Field(default=7, ge=5, le=10)

class QuestionOut(BaseModel):
    id: str
    question_text: str
    category: str
    sample_solution: Optional[str] = None
    user_answer: Optional[str] = None
    score: int
    feedback: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class InterviewOut(BaseModel):
    id: str
    title: str
    company_name: Optional[str] = None
    job_role: str
    interview_type: str
    difficulty: str
    mode: str
    overall_score: int
    weakness_analysis: Optional[Dict[str, Any]] = None
    created_at: datetime
    questions: List[QuestionOut] = []

    class Config:
        from_attributes = True

class AnswerSubmit(BaseModel):
    answer: str

class CodingSubmit(BaseModel):
    code: str
    language: str


# ==========================================
# LEADERBOARD & STATS SCHEMAS
# ==========================================

class LeaderboardOut(BaseModel):
    rank: int
    full_name: Optional[str] = None
    email: str
    score: int
    interviews_completed: int

class AchievementOut(BaseModel):
    badge_name: str
    description: str
    badge_icon: str
    unlocked_at: datetime

    class Config:
        from_attributes = True

class DashboardStats(BaseModel):
    interviews_completed: int
    average_score: float
    streak_count: int
    total_resumes: int
    recent_interviews: List[InterviewOut]
    weekly_progress: List[Dict[str, Any]] # e.g. [{"day": "Mon", "score": 82}]
    performance_trend: List[Dict[str, Any]] # [{"name": "HR", "score": 75}]
