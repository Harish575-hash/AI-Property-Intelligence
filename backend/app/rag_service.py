import json
from datetime import datetime
from typing import List, Dict, Any
from app.database import get_db_connection
from app.document_processor import generate_local_embedding, calculate_cosine_similarity
from app.ai_service import generate_ai_chat_response

def run_rag_query(property_id: int, query: str) -> Dict[str, Any]:
    """Runs a complete RAG query against SQLite database chunks.
    Computes query embeddings, executes local vector math, ranks relevant chunks,
    generates responses, and logs transaction to chat history.
    """
    # 1. Fetch property metadata
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM properties WHERE id = ?", (property_id,))
    property_row = cursor.fetchone()
    if not property_row:
        conn.close()
        return {"answer": "Property not found.", "citations": []}
        
    property_data = dict(property_row)
    # Parse JSON fields
    property_data["risk_factors"] = json.loads(property_data.get("risk_factors", "[]"))
    property_data["budget_analytics"] = json.loads(property_data.get("budget_analytics", "{}"))
    property_data["extracted_metadata"] = json.loads(property_data.get("extracted_metadata", "{}"))
    
    # 2. Fetch all document chunks
    cursor.execute("SELECT * FROM document_chunks WHERE property_id = ?", (property_id,))
    chunk_rows = cursor.fetchall()
    
    if not chunk_rows:
        conn.close()
        return {"answer": "No document content indexed for this property.", "citations": []}
        
    # 3. Generate query embedding
    query_vector = generate_local_embedding(query)
    
    # 4. Perform vector search (cosine similarity ranking)
    scored_chunks = []
    for row in chunk_rows:
        row_dict = dict(row)
        try:
            chunk_vector = json.loads(row_dict["embedding"])
            score = calculate_cosine_similarity(query_vector, chunk_vector)
            scored_chunks.append({
                "chunk_index": row_dict["chunk_index"],
                "content": row_dict["content"],
                "score": score
            })
        except Exception as e:
            print(f"Skipping vector parsing error for chunk {row_dict['id']}: {e}")
            
    # Rank chunks by score descending
    scored_chunks.sort(key=lambda x: x["score"], reverse=True)
    
    # Select Top 3 relevant chunks
    top_citations = scored_chunks[:3]
    
    # 5. Synthesize response using context chunks and metadata
    answer = generate_ai_chat_response(query, top_citations, property_data)
    
    # 6. Log conversation to database chat history
    now_str = datetime.utcnow().isoformat()
    cursor.execute(
        "INSERT INTO chat_history (property_id, role, content, created_at) VALUES (?, ?, ?, ?)",
        (property_id, "user", query, now_str)
    )
    cursor.execute(
        "INSERT INTO chat_history (property_id, role, content, created_at) VALUES (?, ?, ?, ?)",
        (property_id, "assistant", answer, now_str)
    )
    
    conn.commit()
    conn.close()
    
    return {
        "answer": answer,
        "citations": top_citations
    }
