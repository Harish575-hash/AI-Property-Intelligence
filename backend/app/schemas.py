from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

class PropertyBase(BaseModel):
    title: str
    type: str
    address: Optional[str] = None
    file_name: Optional[str] = None

class PropertyCreate(PropertyBase):
    summary: Optional[str] = None
    investment_score: int = 0
    risk_rating: str = "Medium"
    risk_factors: List[str] = []
    budget_analytics: Dict[str, Any] = {}
    extracted_metadata: Dict[str, Any] = {}

class PropertyResponse(PropertyBase):
    id: int
    summary: Optional[str] = None
    investment_score: int
    risk_rating: str
    risk_factors: List[str]
    budget_analytics: Dict[str, Any]
    extracted_metadata: Dict[str, Any]
    created_at: str

    class Config:
        from_attributes = True

class ChatMessageBase(BaseModel):
    role: str # 'user' or 'assistant'
    content: str

class ChatMessageCreate(ChatMessageBase):
    pass

class ChatMessageResponse(ChatMessageBase):
    id: int
    property_id: int
    created_at: str

    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    role_override: Optional[str] = "Owner" # Simulator role check

class Citation(BaseModel):
    chunk_index: int
    content: str
    score: float

class ChatResponse(BaseModel):
    answer: str
    citations: List[Citation] = []

class CompareRequest(BaseModel):
    property_ids: List[int]

class CompareResponse(BaseModel):
    comparison_matrix: List[Dict[str, Any]]
    ai_recommendation: str

class LoginRequest(BaseModel):
    email: str
    password: str

class AuthResponse(BaseModel):
    token: str
    user: Dict[str, Any]
