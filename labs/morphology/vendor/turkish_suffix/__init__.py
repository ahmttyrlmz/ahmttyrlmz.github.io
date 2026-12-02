"""Turkish Suffix Engine: inflect Turkish words using the rules of the language."""

from .engine import SUFFIXES, Inflection, Step, Suffix, analyze, inflect

__all__ = ["SUFFIXES", "Inflection", "Step", "Suffix", "analyze", "inflect"]
__version__ = "0.1.0"
