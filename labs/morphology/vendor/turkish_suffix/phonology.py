"""Basic Turkish phonology: vowels, consonants and the rules that depend on them."""

BACK_VOWELS = set("aıou")
FRONT_VOWELS = set("eiöü")
ROUNDED_VOWELS = set("ouöü")
VOWELS = BACK_VOWELS | FRONT_VOWELS

# Voiceless consonants ("fıstıkçı şahap"). A suffix starting with d or c
# becomes t or ç after one of these.
VOICELESS_CONSONANTS = set("fstkçşhp")

# Consonants that may soften before a vowel-initial suffix.
SOFTENING_MAP = {"p": "b", "ç": "c", "t": "d", "k": "ğ"}

_FRONT_COUNTERPART = {"a": "e", "ı": "i", "o": "ö", "u": "ü"}


def turkish_lower(text: str) -> str:
    """Lowercase a string using Turkish rules (I -> ı, İ -> i)."""
    return text.replace("I", "ı").replace("İ", "i").lower()


def is_vowel(char: str) -> bool:
    return char in VOWELS


def last_vowel(word: str) -> str | None:
    for char in reversed(word):
        if is_vowel(char):
            return char
    return None


def syllable_count(word: str) -> int:
    """In Turkish every syllable has exactly one vowel."""
    return sum(1 for char in word if is_vowel(char))


def to_front(vowel: str) -> str:
    """Return the front counterpart of a vowel (used for loanword exceptions)."""
    return _FRONT_COUNTERPART.get(vowel, vowel)


def two_way(vowel: str) -> str:
    """Resolve the archiphoneme A: a after back vowels, e after front vowels."""
    return "a" if vowel in BACK_VOWELS else "e"


def four_way(vowel: str) -> str:
    """Resolve the archiphoneme I: ı, i, u or ü depending on the last vowel."""
    if vowel in BACK_VOWELS:
        return "u" if vowel in ROUNDED_VOWELS else "ı"
    return "ü" if vowel in ROUNDED_VOWELS else "i"
