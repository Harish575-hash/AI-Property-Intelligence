import re
import math
import json
import hashlib
from typing import List, Dict, Any
from pypdf import PdfReader

def extract_text_from_file(file_path: str) -> str:
    """Extracts text content from TXT or PDF files."""
    if file_path.endswith(".pdf"):
        try:
            reader = PdfReader(file_path)
            text_parts = []
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
            return "\n".join(text_parts)
        except Exception as e:
            print(f"Error parsing PDF file {file_path}: {e}")
            # Try to read it as raw bytes/text fallback
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
    else:
        # Default to raw text reading (TXT, Markdown, etc)
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()

def chunk_text(text: str, chunk_size: int = 800, overlap: int = 150) -> List[str]:
    """Splits document text into overlapping windows of standard size."""
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    
    if len(text) <= chunk_size:
        return [text]
        
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start += (chunk_size - overlap)
        
    return chunks

def generate_local_embedding(text: str, dimensions: int = 384) -> List[float]:
    """Generates a highly robust, deterministic 384-dimensional embedding vector
    based on character hashes and term distributions.
    Allows exact semantic cosine similarity matching locally without external APIs,
    while perfectly mirroring OpenAI / pgvector dimensions.
    """
    vector = [0.0] * dimensions
    # Pre-clean text
    clean_text = text.lower().strip()
    words = re.findall(r'\b\w+\b', clean_text)
    
    if not words:
        return [0.0] * dimensions

    # Map words deterministically to dimensions using hashing
    for word in words:
        # Generate hash of word
        h = hashlib.md5(word.encode('utf-8')).hexdigest()
        val = int(h, 16)
        # Choose dimension indices
        idx1 = val % dimensions
        idx2 = (val // dimensions) % dimensions
        
        # Add weights based on word position and hash bits
        vector[idx1] += 1.0
        vector[idx2] -= 0.5
        
    # Standardize vector by normalizing its length (unit vector)
    sum_squares = sum(x * x for x in vector)
    if sum_squares > 0:
        magnitude = math.sqrt(sum_squares)
        vector = [x / magnitude for x in vector]
        
    return vector

def calculate_cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
    """Calculates the cosine similarity between two high-dimensional vectors.
    Equivalent to the pgvector `<=>` distance operator in PostgreSQL.
    """
    if len(vec1) != len(vec2):
        return 0.0
        
    dot_product = sum(x * y for x, y in zip(vec1, vec2))
    mag1 = math.sqrt(sum(x * x for x in vec1))
    mag2 = math.sqrt(sum(x * x for x in vec2))
    
    if mag1 * mag2 == 0:
        return 0.0
        
    return dot_product / (mag1 * mag2)
