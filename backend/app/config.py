import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]

load_dotenv(BASE_DIR / ".env", encoding="utf-8-sig")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
