import io
import logging
import re
import PyPDF2
import docx2txt
from app.services.ai_service import AIService

logger = logging.getLogger(__name__)

class ResumeParser:
    @staticmethod
    def clean_text(text: str) -> str:
        # Standardize space characters
        text = re.sub(r'[ \t]+', ' ', text)
        # Squeeze three or more consecutive linebreaks down to two
        text = re.sub(r'\n{3,}', '\n\n', text)
        return text.strip()

    @staticmethod
    def extract_text_from_pdf(file_bytes: bytes) -> str:
        text = ""
        try:
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        except Exception as e:
            logger.error(f"Failed to extract text from PDF: {str(e)}")
            raise ValueError("Invalid PDF format or corrupted file.")
        return text

    @staticmethod
    def extract_text_from_docx(file_bytes: bytes) -> str:
        try:
            docx_file = io.BytesIO(file_bytes)
            text = docx2txt.process(docx_file)
            return text
        except Exception as e:
            logger.error(f"Failed to extract text from DOCX: {str(e)}")
            raise ValueError("Invalid DOCX format or corrupted file.")

    @classmethod
    def parse_resume(cls, filename: str, file_bytes: bytes) -> tuple[str, dict]:
        extension = filename.split(".")[-1].lower()
        
        if extension == "pdf":
            text = cls.extract_text_from_pdf(file_bytes)
        elif extension in ["docx", "doc"]:
            text = cls.extract_text_from_docx(file_bytes)
        else:
            raise ValueError("Unsupported file format. Please upload PDF or DOCX.")
        
        text = cls.clean_text(text)
        
        if not text.strip():
            raise ValueError("Uploaded file appears to be empty or contains unreadable text (e.g., scanned images without OCR).")
        
        # Structure the extracted text into components using AIService
        parsed_json = AIService.parse_resume_content(text)
        
        return text, parsed_json
