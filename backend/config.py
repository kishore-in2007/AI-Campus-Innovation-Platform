import os
from dotenv import load_dotenv

# Load .env from this backend folder explicitly
_ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(_ENV_PATH, override=True)
from datetime import timedelta

class Config:
    # Database configuration
    MYSQL_HOST = 'localhost'
    MYSQL_USER = 'root'
    MYSQL_PASSWORD = 'kishoremade@2007'  # Change this
    MYSQL_DB = 'campus_hackathon'
    MYSQL_CURSORCLASS = 'DictCursor'
    MYSQL_PORT = 3306      
    # JWT Configuration
    SECRET_KEY = 'your-secret-key-change-in-production'  # Change in production
    JWT_SECRET_KEY = 'jwt-secret-key-change-in-production'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    # File upload configuration
    UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
    MAX_CONTENT_LENGTH = 400 * 1024 * 1024  # 400MB max file size
    ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip'}
    
    # CORS settings
    CORS_ORIGINS = ['http://localhost:3000']  # React frontend URL

    # Frontend base URL (used for share links)
    FRONTEND_URL = os.getenv('FRONTEND_URL', 'http://localhost:3000')
    
    # Ollama configuration
    # Make sure the model name matches exactly what /api/tags returns
    OLLAMA_URL = os.getenv('OLLAMA_URL', 'http://localhost:11434/api/generate')
    OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'llama3.2:3b')  # smaller model to fit memory
    OLLAMA_VISION_MODEL = os.getenv('OLLAMA_VISION_MODEL', 'moondream:1.8b-v2-q2_K')

    # Gemini configuration
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
    GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-1.5-flash-latest')
    USE_GEMINI = os.getenv('USE_GEMINI', 'true').lower() == 'true'

    # Optional LinkedIn fetcher proxy (external service)
    LINKEDIN_API_URL = os.getenv('LINKEDIN_API_URL')
    LINKEDIN_API_KEY = os.getenv('LINKEDIN_API_KEY')

    # Provider selection (default: People Data Labs)
    LINKEDIN_PROVIDER = os.getenv('LINKEDIN_PROVIDER', 'pdl')
    PDL_API_KEY = os.getenv('PDL_API_KEY')
    PDL_PERSON_ENRICH_URL = os.getenv(
        'PDL_PERSON_ENRICH_URL',
        'https://api.peopledatalabs.com/v5/person/enrich'
    )

    # SMTP email configuration
    SMTP_HOST = os.getenv('SMTP_HOST')
    SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
    SMTP_USER = os.getenv('SMTP_USER')
    SMTP_PASSWORD = os.getenv('SMTP_PASSWORD')
    SMTP_USE_TLS = os.getenv('SMTP_USE_TLS', 'true').lower() == 'true'
    SMTP_FROM = os.getenv('SMTP_FROM')
