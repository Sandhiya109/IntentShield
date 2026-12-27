"""IntentShield AI/NLP Text Detection Module.

Exposes the reusable multi-label dark-pattern detector (`detect_dark_patterns`)
and the Flask blueprint (`ai_nlp_bp`) for backend integration.
"""

from .config import CATEGORIES
from .text_detector import DarkPatternDetector, ModelNotReadyError, detect_dark_patterns

__all__ = [
    "CATEGORIES",
    "DarkPatternDetector",
    "ModelNotReadyError",
    "detect_dark_patterns",
]
