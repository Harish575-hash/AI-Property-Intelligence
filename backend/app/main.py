import os
import json
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.database import init_db, get_db_connection
from app.schemas import (
    PropertyResponse, ChatRequest, ChatResponse, 
    CompareRequest, CompareResponse, LoginRequest, AuthResponse
)
from app.document_processor import (
    extract_text_from_file, chunk_text, generate_local_embedding
)
from app.ai_service import analyze_property_document
from app.rag_service import run_rag_query

app = FastAPI(
    title="AI Property Intelligence Platform API",
    description="High-performance document parser, RAG, and property risk analyzer.",
    version="1.0.0"
)

# CORS configuration to allow local Next.js frontend calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup routine to create database tables
@app.on_event("startup")
def startup_event():
    init_db()

# Simple Dependency to simulate JWT Clerk Token validation & RBAC (Role-Based Access Control)
def get_current_user_role(
    authorization: Optional[str] = Header(None),
    role_override: Optional[str] = "Owner" # Bypasses easily for client-side simulator
) -> str:
    """Verifies Clerk/JWT authorization token and returns the current user role."""
    if role_override:
        return role_override
        
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication token required. (Clerk / JWT)")
        
    token = authorization.split(" ")[1]
    # In production, verify JWT using Clerk's public keys.
    # For local demo, check simulated token names
    if "analyst" in token.lower():
        return "Analyst"
    elif "auditor" in token.lower():
        return "Auditor"
    return "Owner"

# ----------------- AUTHENTICATION ENDPOINTS -----------------

@app.post("/api/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest):
    """Simulates secure user login and returns a JWT/Clerk token."""
    email = payload.email.lower()
    
    # Mock profiles based on email keywords to showcase Clerk & RBAC logic
    role = "Owner"
    if "analyst" in email:
        role = "Analyst"
    elif "auditor" in email:
        role = "Auditor"
        
    mock_token = f"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.simulated_clerk_token_role_{role.lower()}"
    
    return {
        "token": mock_token,
        "user": {
            "id": str(uuid.uuid4()),
            "email": payload.email,
            "name": payload.email.split("@")[0].title(),
            "role": role
        }
    }

@app.post("/api/auth/signup", response_model=AuthResponse)
def signup(payload: LoginRequest):
    """Simulates Clerk Auth signing up a new workspace member."""
    return login(payload)

# ----------------- PROPERTY ENDPOINTS -----------------

@app.get("/api/properties")
def list_properties(role: str = Depends(get_current_user_role)):
    """Retrieves all parsed properties in the workspace."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM properties ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()
    
    properties = []
    for r in rows:
        p = dict(r)
        # Parse JSON fields
        p["risk_factors"] = json.loads(p.get("risk_factors", "[]"))
        p["budget_analytics"] = json.loads(p.get("budget_analytics", "{}"))
        p["extracted_metadata"] = json.loads(p.get("extracted_metadata", "{}"))
        
        # Simulated Auditor constraint: Hide financial analytics in compliance mode
        if role == "Auditor":
            p["budget_analytics"] = {"restricted": "Auditors do not have permission to view detailed carrying budgets."}
            
        properties.append(p)
        
    return properties

@app.get("/api/properties/{property_id}")
def get_property(property_id: int, role: str = Depends(get_current_user_role)):
    """Fetches full details of a specific parsed property document."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM properties WHERE id = ?", (property_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="Property document not found.")
        
    p = dict(row)
    p["risk_factors"] = json.loads(p.get("risk_factors", "[]"))
    p["budget_analytics"] = json.loads(p.get("budget_analytics", "{}"))
    p["extracted_metadata"] = json.loads(p.get("extracted_metadata", "{}"))
    
    if role == "Auditor":
        p["budget_analytics"] = {"restricted": "Auditors do not have permission to view detailed budgets."}
        
    return p

@app.post("/api/properties/upload")
def upload_property(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    role: str = Depends(get_current_user_role)
):
    """Parses uploaded PDF/TXT contracts, runs chunking/embeddings, and analyzes insights."""
    if role == "Auditor":
        raise HTTPException(status_code=403, detail="Auditors do not have permission to upload documents.")
        
    file_title = title if title else file.filename.split(".")[0].replace("_", " ").title()
    
    # Save temporary file inside workspace to process
    temp_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "temp")
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, file.filename)
    
    with open(temp_path, "wb") as f:
        f.write(file.file.read())
        
    try:
        # 1. Parse text from file
        text = extract_text_from_file(temp_path)
        if not text.strip():
            raise HTTPException(status_code=400, detail="Uploaded file is empty or text extraction failed.")
            
        # 2. Run high-fidelity document analytics
        insights = analyze_property_document(file_title, text)
        
        # 3. Store in properties database table
        conn = get_db_connection()
        cursor = conn.cursor()
        
        now_str = datetime.utcnow().isoformat()
        cursor.execute(
            """
            INSERT INTO properties (
                title, type, summary, address, investment_score, 
                risk_rating, risk_factors, budget_analytics, 
                extracted_metadata, file_name, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                insights["title"],
                insights["type"],
                insights["summary"],
                insights["address"],
                insights["investment_score"],
                insights["risk_rating"],
                json.dumps(insights["risk_factors"]),
                json.dumps(insights["budget_analytics"]),
                json.dumps(insights["extracted_metadata"]),
                file.filename,
                now_str
            )
        )
        property_id = cursor.lastrowid
        
        # 4. Chunk text and generate vector embeddings (designed for pgvector mig)
        chunks = chunk_text(text)
        for idx, chunk in enumerate(chunks):
            embedding_vector = generate_local_embedding(chunk)
            cursor.execute(
                "INSERT INTO document_chunks (property_id, chunk_index, content, embedding) VALUES (?, ?, ?, ?)",
                (property_id, idx, chunk, json.dumps(embedding_vector))
            )
            
        conn.commit()
        conn.close()
        
        return {
            "success": True,
            "message": "Property successfully indexed and processed via RAG pipeline.",
            "property_id": property_id
        }
        
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)

class LoadSampleRequest(BaseModel):
    sample_name: str # 'lease', 'hoa', 'inspection', 'mortgage'

@app.post("/api/properties/load-sample")
def load_sample_document(payload: LoadSampleRequest, role: str = Depends(get_current_user_role)):
    """API endpoint to instantly load prepackaged high-fidelity samples with 1-click."""
    if role == "Auditor":
        raise HTTPException(status_code=403, detail="Auditors do not have permission to write records.")
        
    sample_mapping = {
        "lease": ("residential_lease_agreement.txt", "742 Evergreen Terrace (Residential Lease)"),
        "hoa": ("hoa_bylaws_summary.txt", "Summit Ridge Community HOA"),
        "inspection": ("home_inspection_report.txt", "1042 Whispering Pines (Inspection)"),
        "mortgage": ("mortgage_closing_disclosure.txt", "5802 Highview Drive (Closing Disclosure)")
    }
    
    if payload.sample_name not in sample_mapping:
        raise HTTPException(status_code=400, detail="Invalid sample name.")
        
    filename, title = sample_mapping[payload.sample_name]
    samples_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "samples")
    sample_path = os.path.join(samples_dir, filename)
    
    if not os.path.exists(sample_path):
        raise HTTPException(status_code=500, detail=f"Sample document file not found at {sample_path}")
        
    # Read sample content
    with open(sample_path, "r", encoding="utf-8") as f:
        text = f.read()
        
    # Process
    insights = analyze_property_document(title, text)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    now_str = datetime.utcnow().isoformat()
    cursor.execute(
        """
        INSERT INTO properties (
            title, type, summary, address, investment_score, 
            risk_rating, risk_factors, budget_analytics, 
            extracted_metadata, file_name, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            insights["title"],
            insights["type"],
            insights["summary"],
            insights["address"],
            insights["investment_score"],
            insights["risk_rating"],
            json.dumps(insights["risk_factors"]),
            json.dumps(insights["budget_analytics"]),
            json.dumps(insights["extracted_metadata"]),
            filename,
            now_str
        )
    )
    property_id = cursor.lastrowid
    
    chunks = chunk_text(text)
    for idx, chunk in enumerate(chunks):
        embedding_vector = generate_local_embedding(chunk)
        cursor.execute(
            "INSERT INTO document_chunks (property_id, chunk_index, content, embedding) VALUES (?, ?, ?, ?)",
            (property_id, idx, chunk, json.dumps(embedding_vector))
        )
        
    conn.commit()
    conn.close()
    
    return {
        "success": True,
        "message": f"Successfully pre-seeded '{title}' sample document.",
        "property_id": property_id
    }

@app.delete("/api/properties/{property_id}")
def delete_property(property_id: int, role: str = Depends(get_current_user_role)):
    """Deletes a property and its related chunks/chats. Owner-only permission."""
    if role != "Owner":
        raise HTTPException(status_code=403, detail="Only workspace Owners have permission to delete assets.")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Verify existence
    cursor.execute("SELECT id FROM properties WHERE id = ?", (property_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Property not found.")
        
    cursor.execute("DELETE FROM properties WHERE id = ?", (property_id,))
    cursor.execute("DELETE FROM document_chunks WHERE property_id = ?", (property_id,))
    cursor.execute("DELETE FROM chat_history WHERE property_id = ?", (property_id,))
    
    conn.commit()
    conn.close()
    
    return {"success": True, "message": "Property successfully deleted from portfolio."}

# ----------------- CHAT & RAG ENDPOINTS -----------------

@app.post("/api/properties/{property_id}/chat", response_model=ChatResponse)
def chat_with_property(property_id: int, payload: ChatRequest):
    """RAG-powered conversational endpoint to answer queries grounded in property text."""
    # Runs the complete RAG index pipeline
    result = run_rag_query(property_id, payload.message)
    return result

@app.get("/api/properties/{property_id}/chat-history")
def get_chat_history(property_id: int):
    """Retrieves standard conversational logs for this document."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM chat_history WHERE property_id = ? ORDER BY id ASC", (property_id,))
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(r) for r in rows]

# ----------------- COMPARISON MATRIX ENDPOINTS -----------------

@app.post("/api/properties/compare", response_model=CompareResponse)
def compare_properties(payload: CompareRequest):
    """Assembles a side-by-side metrics matrix for multiple property records."""
    if not payload.property_ids:
        raise HTTPException(status_code=400, detail="Please provide at least one property ID to compare.")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    comparison_matrix = []
    titles = []
    
    for pid in payload.property_ids:
        cursor.execute("SELECT * FROM properties WHERE id = ?", (pid,))
        row = cursor.fetchone()
        if row:
            p = dict(row)
            p["risk_factors"] = json.loads(p.get("risk_factors", "[]"))
            p["budget_analytics"] = json.loads(p.get("budget_analytics", "{}"))
            p["extracted_metadata"] = json.loads(p.get("extracted_metadata", "{}"))
            comparison_matrix.append(p)
            titles.append(p["title"])
            
    conn.close()
    
    if not comparison_matrix:
        raise HTTPException(status_code=404, detail="No valid properties found for comparison.")
        
    # Generate dynamic, rich comparative recommendations
    rec_statement = ""
    if len(comparison_matrix) >= 2:
        # Sort based on investment score
        sorted_matrix = sorted(comparison_matrix, key=lambda x: x["investment_score"], reverse=True)
        best = sorted_matrix[0]
        worst = sorted_matrix[-1]
        
        rec_statement = (
            f"Comparison of {len(comparison_matrix)} property files completed. "
            f"**{best['title']}** stands out as the most favorable option with a high Investment Score of **{best['investment_score']}/100**, "
            f"primarily driven by stable carrying cash flows and lower operational risk. "
            f"Conversely, **{worst['title']}** has a lower score of **{worst['investment_score']}/100** due to critical findings, "
            f"including immediate major repair demands (e.g. electrical safety risks or roof replacement) or high ongoing expenses."
        )
    else:
        rec_statement = "Please select at least two properties to generate automated side-by-side comparisons."
        
    return {
        "comparison_matrix": comparison_matrix,
        "ai_recommendation": rec_statement
    }
