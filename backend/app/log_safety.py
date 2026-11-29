"""Remove secrets from text before it is stored or logged (standard library only)."""
import re

_PATTERNS = [
    (re.compile(r"gsk_[A-Za-z0-9]{8,}"), "[redacted-key]"),  # Groq API keys
    (re.compile(r"(?i)bearer\s+[A-Za-z0-9._~+/=-]{8,}"), "Bearer [redacted]"),
    (re.compile(r"(?i)\b(api[_-]?key|token|secret|password|authorization)\b(\s*[:=]\s*)\S+"), r"\1\2[redacted]"),
    (re.compile(r"\b[A-Fa-f0-9]{32,}\b"), "[redacted-hex]"),  # job tokens, hashes
]


def redact(text: str | None) -> str | None:
    if text is None:
        return None
    for pattern, repl in _PATTERNS:
        text = pattern.sub(repl, text)
    return text
