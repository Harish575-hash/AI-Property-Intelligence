import sqlite3
import os
import json
from datetime import datetime

DATABASE_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
DATABASE_PATH = os.path.join(DATABASE_DIR, "platform.db")

def get_db_connection():
    """Establishes and returns a connection to the SQLite database."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initializes the database directory and tables if they do not exist.
    The schema is designed to closely match standard PostgreSQL tables, making 
    it a drop-in replacement when migrating to PostgreSQL + pgvector.
    """
    os.makedirs(DATABASE_DIR, exist_ok=True)
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Properties table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS properties (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        summary TEXT,
        address TEXT,
        investment_score INTEGER DEFAULT 0,
        risk_rating TEXT DEFAULT 'Medium',
        risk_factors TEXT, -- JSON array of strings
        budget_analytics TEXT, -- JSON map of revenue/expenses/etc.
        extracted_metadata TEXT, -- JSON map of key details
        file_name TEXT,
        created_at TEXT NOT NULL
    )
    """)
    
    # 2. Document chunks table (Simulates pgvector matching on the embedding field)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS document_chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        property_id INTEGER NOT NULL,
        chunk_index INTEGER NOT NULL,
        content TEXT NOT NULL,
        embedding TEXT, -- JSON serialized floating point array (e.g. 384/1536 dims)
        FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
    )
    """)
    
    # 3. Chat History table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        property_id INTEGER NOT NULL,
        role TEXT NOT NULL, -- 'user' or 'assistant'
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (property_id) REFERENCES properties (id) ON DELETE CASCADE
    )
    """)
    
    conn.commit()
    conn.close()
    print("Database successfully initialized!")

if __name__ == "__main__":
    init_db()
