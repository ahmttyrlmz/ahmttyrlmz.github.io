"""Core inflection engine.

Suffixes are written as templates using the standard notation of Turkish
grammar:

* ``A``  two-way vowel (a / e)
* ``I``  four-way vowel (ı / i / u / ü)
* ``D``  d, or t after a voiceless consonant
* ``C``  c, or ç after a voiceless consonant
* ``(x)`` an optional sound that is only used when it prevents two vowels
  or two consonants from meeting, e.g. ``(y)I`` gives ``-yı`` after a
  vowel and ``-ı`` after a consonant.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from . import lexicon
from .phonology import (
    SOFTENING_MAP,
    VOICELESS_CONSONANTS,
    four_way,
    is_vowel,
    last_vowel,
    syllable_count,
    to_front,
    turkish_lower,
    two_way,
)


@dataclass(frozen=True)
class Suffix:
    name: str
    template: str
    description: str
    # Case suffixes take a "pronominal n" after a third person possessive:
    # evi + de -> evinde, not *evide.
    is_case: bool = False
    # Third person possessive suffixes trigger the pronominal n.
    is_third_person_possessive: bool = False


SUFFIXES: dict[str, Suffix] = {
    s.name: s
    for s in [
        Suffix("plural", "lAr", "plural"),
        Suffix("accusative", "(y)I", "accusative case (the definite object)", is_case=True),
        Suffix("dative", "(y)A", "dative case (to, towards)", is_case=True),
        Suffix("locative", "DA", "locative case (in, at, on)", is_case=True),
        Suffix("ablative", "DAn", "ablative case (from)", is_case=True),
        Suffix("genitive", "(n)In", "genitive case (of)"),
        Suffix("poss_1sg", "(I)m", "possessive: my"),
        Suffix("poss_2sg", "(I)n", "possessive: your (singular)"),
        Suffix("poss_3sg", "(s)I", "possessive: his / her / its", is_third_person_possessive=True),
        Suffix("poss_1pl", "(I)mIz", "possessive: our"),
        Suffix("poss_2pl", "(I)nIz", "possessive: your (plural)"),
        Suffix("poss_3pl", "lArI", "possessive: their", is_third_person_possessive=True),
        Suffix("with", "lI", "having, with (e.g. şekerli: with sugar)"),
        Suffix("without", "sIz", "lacking, without (e.g. şekersiz: without sugar)"),
        Suffix("agent", "CI", "a person who makes, sells or does something (e.g. kitapçı: bookseller)"),
        Suffix("abstract", "lIk", "abstract noun or object for a purpose (e.g. gözlük: glasses)"),
    ]
}

_OPTIONAL = re.compile(r"^\((.)\)(.*)$")


@dataclass
class Step:
    suffix: str
    before: str
    after: str
    added: str
    rules: list[str] = field(default_factory=list)


@dataclass
class Inflection:
    root: str
    result: str
    steps: list[Step]

    def explain(self) -> str:
        lines = [f"{self.root} -> {self.result}"]
        for i, step in enumerate(self.steps, start=1):
            lines.append(f"  {i}. {step.before} + {step.suffix} = {step.after} (added '-{step.added}')")
            for rule in step.rules:
                lines.append(f"       - {rule}")
        return "\n".join(lines)


def _soften(stem: str, is_root: bool) -> str:
    """Apply consonant softening (kitap -> kitab-ı) if the word allows it."""
    final = stem[-1]
    if final not in SOFTENING_MAP:
        return stem

    if is_root:
        if stem in lexicon.NO_SOFTENING:
            return stem
        if final == "t":
            if stem not in lexicon.T_SOFTENING and stem not in lexicon.MONOSYLLABIC_SOFTENING:
                return stem
        elif syllable_count(stem) == 1 and stem not in lexicon.MONOSYLLABIC_SOFTENING:
            return stem

    if final == "k" and len(stem) > 1 and stem[-2] == "n":
        return stem[:-1] + "g"  # renk -> rengi, not *renği
    return stem[:-1] + SOFTENING_MAP[final]


def _validate(word: str) -> None:
    if not word or not word.isalpha():
        raise ValueError(f"Expected a single word made of letters, got {word!r}")
    if last_vowel(turkish_lower(word)) is None:
        raise ValueError(f"{word!r} contains no vowels")


def analyze(word: str, suffixes: list[str], *, proper: bool = False) -> Inflection:
    """Inflect ``word`` with ``suffixes`` and return every step with its rules.

    Set ``proper=True`` for proper nouns such as names and cities. They are
    written with an apostrophe before the suffixes and keep their final
    consonant unchanged (Mehmet'i, İstanbul'da).
    """
    word = word.strip()
    _validate(word)
    unknown = [name for name in suffixes if name not in SUFFIXES]
    if unknown:
        raise ValueError(f"Unknown suffix(es): {', '.join(unknown)}. Available: {', '.join(SUFFIXES)}")

    root = turkish_lower(word)
    current = root
    display_suffixes = ""
    after_third_person = False
    steps: list[Step] = []

    for name in suffixes:
        suffix = SUFFIXES[name]
        rules: list[str] = []
        template = suffix.template
        optional_match = _OPTIONAL.match(template)

        if after_third_person and suffix.is_case:
            core = optional_match.group(2) if optional_match else template
            template = "n" + core
            rules.append("A pronominal 'n' is inserted after a third person possessive suffix.")
        elif optional_match:
            optional, core = optional_match.groups()
            ends_with_vowel = is_vowel(current[-1])
            optional_is_vowel = optional in "AI" or is_vowel(optional)
            if optional_is_vowel != ends_with_vowel:
                template = optional + core
                if ends_with_vowel:
                    rules.append(f"Buffer consonant '{optional}' is added because the word ends in a vowel.")
                else:
                    rules.append("A connecting vowel is added because the word ends in a consonant.")
            else:
                template = core

        vowel = last_vowel(current)
        if current == root and root in lexicon.FRONT_HARMONY_EXCEPTIONS:
            vowel = to_front(vowel)
            rules.append(f"'{root}' is a loanword that takes front-vowel suffixes.")

        added = ""
        previous = current[-1]
        for char in template:
            if char == "A":
                char = two_way(vowel)
            elif char == "I":
                char = four_way(vowel)
            elif char == "D":
                char = "t" if previous in VOICELESS_CONSONANTS else "d"
                if char == "t":
                    rules.append(f"'d' becomes 't' after the voiceless consonant '{previous}'.")
            elif char == "C":
                char = "ç" if previous in VOICELESS_CONSONANTS else "c"
                if char == "ç":
                    rules.append(f"'c' becomes 'ç' after the voiceless consonant '{previous}'.")
            if is_vowel(char):
                vowel = char
            added += char
            previous = char

        if any(c in suffix.template for c in "AI"):
            rules.append(f"Vowel harmony selects '{''.join(c for c in added if is_vowel(c))}'.")

        stem = current
        if is_vowel(added[0]) and not proper:
            stem = _soften(current, is_root=(current == root))
            if stem != current:
                rules.append(f"Final '{current[-1]}' softens to '{stem[-1]}' before a vowel.")

        before = (word + "'" + display_suffixes if display_suffixes else word) if proper else current
        current = stem + added
        display_suffixes += added
        after = (word + "'" + display_suffixes) if proper else current
        steps.append(Step(suffix=name, before=before, after=after, added=added, rules=rules))
        after_third_person = suffix.is_third_person_possessive

    result = steps[-1].after if steps else (word if proper else root)
    return Inflection(root=word if proper else root, result=result, steps=steps)


def inflect(word: str, *suffixes: str, proper: bool = False) -> str:
    """Return the inflected form of ``word``.

    >>> inflect("kitap", "plural", "locative")
    'kitaplarda'
    >>> inflect("İstanbul", "locative", proper=True)
    "İstanbul'da"
    """
    return analyze(word, list(suffixes), proper=proper).result
