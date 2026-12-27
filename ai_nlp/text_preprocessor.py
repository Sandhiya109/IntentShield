"""NLTK-based text preprocessing and sentence segmentation for IntentShield.

The same preprocessing pipeline is used during model training, evaluation, and
inference so feature distributions remain strictly consistent.

Design priorities:
- Remove HTML markup, scripts, styles, and URLs cleanly.
- Normalize whitespace and special characters while preserving meaningful
  numbers, currency symbols ($ £ € ₹ ¥), percentages, and clock/time expressions.
- Preserve domain-critical words and negations (e.g., 'only', 'remaining',
  'extra', 'additional', 'fee', 'charge', 'selected', 'automatically',
  'subscription', 'no', 'not', 'never', 'without').
- Keep exact original sentence strings available for evidence extraction.
"""

from __future__ import annotations

import html
import re
from typing import List

import nltk
from nltk.corpus import stopwords
from nltk.tokenize import sent_tokenize, word_tokenize

from .config import MAX_SENTENCES, MAX_TEXT_LENGTH

# Words that must NEVER be stripped as stopwords because they carry crucial
# dark-pattern, negation, temporal, or quantity semantics.
PRESERVED_WORDS = {
    # Explicitly required domain words
    "only",
    "remaining",
    "extra",
    "additional",
    "fee",
    "fees",
    "charge",
    "charges",
    "selected",
    "automatically",
    "subscription",
    "subscriptions",
    # Negations and contrast (vital for distinguishing transparent vs manipulative text)
    "no",
    "not",
    "nor",
    "never",
    "none",
    "nothing",
    "neither",
    "without",
    "dont",
    "wont",
    "cant",
    "isnt",
    "arent",
    "wasnt",
    "werent",
    "doesnt",
    "didnt",
    # Temporal, scarcity, and obligation cues
    "now",
    "just",
    "last",
    "left",
    "before",
    "after",
    "until",
    "during",
    "within",
    "under",
    "over",
    "more",
    "less",
    "most",
    "few",
    "all",
    "each",
    "per",
    "any",
    "once",
    "already",
    "again",
    "out",
    "off",
    "up",
    "by",
    "at",
    "your",
    "you",
    "will",
    "may",
    "can",
    "must",
    "should",
    "do",
    "does",
    "did",
    "be",
    "been",
    "is",
    "are",
    "was",
    "were",
    "has",
    "have",
    "had",
    "this",
    "that",
    "these",
    "those",
    "for",
    "from",
    "with",
    "about",
    "if",
    "or",
    "and",
    "but",
    "while",
    "when",
    "where",
    "before",
    "then",
    "than",
    "here",
    "there",
    "too",
    "very",
    "own",
    "same",
}

# Precompiled regular expressions
_SCRIPT_STYLE_RE = re.compile(r"<(script|style)\b[^>]*>.*?</\1>", re.IGNORECASE | re.DOTALL)
_BLOCK_TAG_RE = re.compile(r"</?(?:p|div|li|br|h[1-6]|tr|td|th|section|article|header|footer|ul|ol)\b[^>]*>", re.IGNORECASE)
_HTML_TAG_RE = re.compile(r"<[^>]+>")
_URL_RE = re.compile(r"\b(?:https?://|www\.)\S+\b", re.IGNORECASE)
_EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
_WHITESPACE_RE = re.compile(r"\s+")
# Keep letters, digits, whitespace, currency symbols, %, :, /, -, and decimal dots between digits
_NON_MEANINGFUL_CHAR_RE = re.compile(r"[^\w\s$£€₹¥%:/.-]")
_STANDALONE_PUNCT_RE = re.compile(r"(?<!\d)[./-](?!\d)|(?<!\d):(?!\d)")
_CONTRACTION_APOSTROPHE_RE = re.compile(r"(\w)['’](\w)")
_CURRENCY_SPACING_RE = re.compile(r"([$£€₹¥])\s*(\d)")
_PERCENT_SPACING_RE = re.compile(r"(\d)\s*(%)")

# TF-IDF token pattern aligned with preprocess_text output so numbers, currency
# symbols, percentages, and HH:MM clock times are retained as real features.
TFIDF_TOKEN_PATTERN = r"(?u)(?:\d{1,2}:\d{2}(?::\d{2})?|\d+(?:\.\d+)?%?|\b[a-zA-Z0-9_]+\b|[$£€₹¥])"

# Very short exclamatory interjections that are clearer when merged with the
# immediately following sentence (e.g., "Hurry! Only 2 minutes left!").
_INTERJECTION_PREFIXES = {
    "hurry",
    "quick",
    "wait",
    "warning",
    "alert",
    "attention",
    "notice",
    "heads up",
    "act fast",
    "act now",
    "last chance",
    "dont miss out",
    "don't miss out",
    "limited time",
    "flash sale",
    "stop",
}

_STOPWORDS_CACHE: set[str] | None = None


def _ensure_nltk_resources() -> None:
    """Verify required NLTK corpora are installed without triggering network calls."""
    required = [
        ("tokenizers/punkt_tab", "punkt_tab"),
        ("corpora/stopwords", "stopwords"),
    ]
    missing: List[str] = []
    for path, name in required:
        try:
            nltk.data.find(path)
        except LookupError:
            missing.append(name)

    if missing:
        missing_str = ", ".join(missing)
        raise RuntimeError(
            f"Missing required NLTK data package(s): {missing_str}. "
            "Install them once using: "
            f"python -c \"import nltk; [nltk.download(p) for p in {missing!r}]\""
        )


def get_stopwords() -> set[str]:
    """Return the customized NLTK English stopword set."""
    global _STOPWORDS_CACHE
    if _STOPWORDS_CACHE is None:
        _ensure_nltk_resources()
        base = set(stopwords.words("english"))
        _STOPWORDS_CACHE = base - PRESERVED_WORDS
    return _STOPWORDS_CACHE


def validate_text_input(text: object, *, allow_empty: bool = False) -> str:
    """Validate incoming text input type, emptiness, and maximum length.

    Args:
        text: Candidate input value.
        allow_empty: If False, raises ValueError on empty or whitespace-only text.

    Returns:
        The validated original string.

    Raises:
        TypeError: If text is not a string.
        ValueError: If text is empty (when allow_empty is False) or exceeds MAX_TEXT_LENGTH.
    """
    if not isinstance(text, str):
        raise TypeError(f"Expected text input to be a string, got {type(text).__name__}.")

    if len(text) > MAX_TEXT_LENGTH:
        raise ValueError(
            f"Input text exceeds the maximum allowed length of {MAX_TEXT_LENGTH:,} characters."
        )

    if not allow_empty and not text.strip():
        raise ValueError("Input text cannot be empty or whitespace only.")

    return text


def strip_html(raw_text: str, preserve_blocks: bool = True) -> str:
    """Remove HTML scripts, styles, and tags while unescaping entities."""
    cleaned = _SCRIPT_STYLE_RE.sub(" ", raw_text)
    if preserve_blocks:
        cleaned = _BLOCK_TAG_RE.sub("\n", cleaned)
    cleaned = _HTML_TAG_RE.sub(" ", cleaned)
    cleaned = html.unescape(cleaned)
    return cleaned


def split_sentences(website_text: str) -> List[str]:
    """Split website text into meaningful sentences preserving original wording.

    HTML block tags and newlines act as hard boundaries before NLTK sentence
    tokenization. Very short leading interjections such as 'Hurry!' are merged
    with the immediately following sentence so evidence remains coherent.

    Args:
        website_text: Validated raw website text (plain text or HTML snippet).

    Returns:
        Ordered list of non-empty original sentence strings.
    """
    validate_text_input(website_text, allow_empty=False)
    _ensure_nltk_resources()

    # Preserve block breaks if HTML markup is present
    has_html = "<" in website_text and ">" in website_text
    working_text = strip_html(website_text, preserve_blocks=True) if has_html else website_text

    raw_blocks = [block.strip() for block in re.split(r"[\r\n]+", working_text) if block.strip()]
    raw_sentences: List[str] = []
    for block in raw_blocks:
        normalized_block = _WHITESPACE_RE.sub(" ", block).strip()
        for sent in sent_tokenize(normalized_block):
            sent_clean = sent.strip()
            if sent_clean:
                raw_sentences.append(sent_clean)

    # Merge very short interjection-only prefixes (e.g., "Hurry!", "Warning!")
    merged: List[str] = []
    idx = 0
    while idx < len(raw_sentences):
        current = raw_sentences[idx]
        normalized_probe = re.sub(r"[^a-z\s']", "", current.lower()).strip()
        is_short_interjection = (
            normalized_probe in _INTERJECTION_PREFIXES
            and idx + 1 < len(raw_sentences)
            and current.endswith(("!", ":", "."))
        )
        if is_short_interjection:
            merged.append(f"{current} {raw_sentences[idx + 1]}")
            idx += 2
        else:
            merged.append(current)
            idx += 1

    # Filter out punctuation-only or empty artifacts
    sentences = [s for s in merged if re.search(r"[A-Za-z0-9]", s)]
    if len(sentences) > MAX_SENTENCES:
        raise ValueError(
            f"Input text contains too many sentences ({len(sentences)}); "
            f"maximum supported is {MAX_SENTENCES}."
        )
    return sentences


def tokenize_and_filter(text: str) -> List[str]:
    """Normalize, tokenize with NLTK, and filter non-essential stopwords.

    Preserves numbers, currency symbols ($ £ € ₹ ¥), percentages, and HH:MM
    time expressions.
    """
    if not text:
        return []

    stop_words = get_stopwords()

    # Replace URLs and emails so they do not pollute vocabulary
    cleaned = strip_html(text, preserve_blocks=False)
    cleaned = _URL_RE.sub(" urltoken ", cleaned)
    cleaned = _EMAIL_RE.sub(" emailtoken ", cleaned)
    cleaned = cleaned.lower()

    # Normalize contractions cleanly (e.g., "don't" -> "dont", "you're" -> "youre")
    cleaned = _CONTRACTION_APOSTROPHE_RE.sub(r"\1\2", cleaned)

    # Keep currency symbols and percentages attached nicely / spaced consistently
    cleaned = _CURRENCY_SPACING_RE.sub(r" \1 \2", cleaned)
    cleaned = _PERCENT_SPACING_RE.sub(r"\1% ", cleaned)

    # Strip remaining noise symbols while retaining numbers, currency, %, :, /, -, .
    cleaned = _NON_MEANINGFUL_CHAR_RE.sub(" ", cleaned)
    cleaned = _STANDALONE_PUNCT_RE.sub(" ", cleaned)
    cleaned = _WHITESPACE_RE.sub(" ", cleaned).strip()

    if not cleaned:
        return []

    raw_tokens = word_tokenize(cleaned)
    filtered: List[str] = []
    for tok in raw_tokens:
        # Handle tokens where NLTK splits "$", "£", "€", "₹", "¥", or "%"
        if tok in {"$","£","€","₹","¥"}:
            filtered.append(tok)
            continue
        if tok == "%" and filtered and filtered[-1].replace(".", "", 1).isdigit():
            filtered[-1] = f"{filtered[-1]}%"
            continue
        # Remove pure punctuation leftovers
        if not re.search(r"[a-z0-9]", tok):
            continue
        if tok in stop_words:
            continue
        filtered.append(tok)

    return filtered


def preprocess_text(text: str) -> str:
    """Apply the full consistent preprocessing pipeline and return normalized text.

    Args:
        text: Raw sentence or passage string.

    Returns:
        Space-joined normalized token string ready for TF-IDF vectorization.
        Returns an empty string for empty/whitespace-only inputs.
    """
    validate_text_input(text, allow_empty=True)
    if not text.strip():
        return ""

    tokens = tokenize_and_filter(text)
    return " ".join(tokens)


# General English negation cues used for Pang & Lee-style negation-scope tagging.
# This is domain-agnostic linguistics so linear n-gram models can distinguish
# negated disclosures (e.g., "no hidden fees", "not pre-selected") from
# affirmative claims (e.g., "hidden fees", "pre-selected").
_NEGATION_CUES = {
    "no",
    "not",
    "never",
    "none",
    "nothing",
    "neither",
    "without",
    "zero",
    "dont",
    "wont",
    "cant",
    "isnt",
    "arent",
    "wasnt",
    "werent",
    "doesnt",
    "didnt",
}

_NEGATION_STOP_WORDS = {
    "but",
    "however",
    "unless",
    "except",
    "although",
    "while",
}


def apply_negation_scope(normalized_text: str, window: int = 5) -> str:
    """Apply domain-agnostic negation-scope tagging to preprocessed text.

    Replaces up to `window` tokens following a negation cue (until a contrast
    conjunction such as 'but' or 'unless') with `neg_<token>`.

    Args:
        normalized_text: Output string from `preprocess_text`.
        window: Maximum number of following tokens to tag.

    Returns:
        Space-joined feature string ready for TF-IDF vectorization.
    """
    if not normalized_text or window <= 0:
        return normalized_text

    tokens = normalized_text.split()
    out: List[str] = []
    remaining = 0

    for tok in tokens:
        if tok in _NEGATION_CUES:
            out.append(tok)
            remaining = window
            continue

        if remaining > 0:
            if tok in _NEGATION_STOP_WORDS:
                remaining = 0
                out.append(tok)
            else:
                out.append(f"neg_{tok}")
                remaining -= 1
        else:
            out.append(tok)

    return " ".join(out)


def preprocess_for_model(text: str, negation_window: int = 5) -> str:
    """Consistent end-to-end feature-text pipeline used for training and inference."""
    cleaned = preprocess_text(text)
    if not cleaned:
        return ""
    return apply_negation_scope(cleaned, window=negation_window)
