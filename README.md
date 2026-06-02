# Propvia + AI 🏢🤖
### Full-Stack AI Property Ingestion, Compliance Auditor & Conversational RAG Explorer

Propvia + AI is a startup-ready, enterprise-grade AI Property Intelligence Platform. It processes real-world property documents (Lease Agreements, HOA Bylaws, Physical Inspection Hazards, Mortgage Closing Disclosures), builds a highly accurate semantic index utilizing a local vector similarity mathematical engine, extracts key compliance clauses, and hosts a live conversational chatbot with grounded citation snippets. 

The application is styled with a premium, glassmorphic dark-mode interface that simulates modern SaaS platforms.

---

## 🚀 Key Feature Highlights

- **1-Click Sandbox Loader**: Seed the system instantly with high-fidelity, real-world property agreements—no file uploads required for quick hiring review!
- **Hierarchical Contract Parser & Vectorizer**: Parses PDF and TXT documents, segments them into 1,000-character overlapping semantic chunks, and builds localized 384-dimensional vector embeddings.
- **Grounded Conversational RAG**: Ask contract queries (e.g., pet deposits, late fees, exterior regulations) and get response answers directly tied to **grounded citations** displaying exact chunk snippets and cosine similarity scores.
- **Yield Comparison Matrix**: Select multiple properties to compile side-by-side spec comparison tables and dynamic AI-Compiled investor yield recommendation write-ups.
- **Simulated Clerk Auth JWT Session & RBAC**: Centralized workspace context manager with a live **Role Switcher** dropdown.
- **Dynamic Role Masking (Security Compliance)**:
  - **Owner / Analyst**: Full workspace access to ingest, edit, and explore carrying costs.
  - **Auditor**: Instantly denies document additions/deletions and masks financial fields and area charts behind a secure `🔒 RESTRICTED` view.

---

## 🛠️ Technology Stack & Architecture

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Recharts (carrying budgets analytics), Lucide React (icons).
- **Backend**: FastAPI (Python 3.11/3.12), Pydantic v2 schemas.
- **RAG / Vector Engine**: NumPy-powered local cosine similarity calculations (simulating standard Postgres + `pgvector` indexing) with deterministic sentence encoders.
- **Database**: SQLite (portable local developer mode, architected for future PostgreSQL + `pgvector` migration).

```mermaid
graph TD
    A[Upload Property PDF / TXT] --> B[FastAPI Document Processor]
    B --> C[Overlapping Semantic Chunks]
    C --> D[Generate Local 384D Embeddings]
    D --> E[Index Vector Database]
    F[User Conversational Question] --> G[Compute Query Cosine Similarity]
    G --> H[Retrieve Top Chunks]
    H --> I[Grounded Chat Answer + Cosine Score Citations]
    E --> J[(SQLite Database)]
```

---

## 💻 Local Setup & Startup Guide

### Prerequisites
- Python 3.11 or 3.12
- Node.js (v18+)

### 1. Backend Server Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the database initializer:
   ```bash
   python app/database.py
   ```
5. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload
   ```
   The backend server will run on `http://127.0.0.1:8000`.

### 2. Frontend Web App Setup
1. Navigate to the frontend directory in a new terminal window:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Boot the Next.js development server:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`** in your browser to explore!

---

## 🔒 Simulated Role Testing Cheat-Sheet
When logging into the Auth Portal, type these email addresses to instantly simulate specific security access models:

- **Owner**: `owner@propvia.ai` (Full dashboard access, budgets, edits, and deletions)
- **Analyst**: `analyst@propvia.ai` (Full index access and edits, but property deletion is blocked)
- **Auditor**: `auditor@propvia.ai` (Read-only access; financial area charts, carrying cash flows, and upload buttons are securely restricted and hidden)

---

## 📄 License & Professional Portfolio Status
This repository is developed as a showcase centerpiece for full-stack AI/ML engineering, highlighting custom vector search, production design patterns, and role-based data security.
