"""Word lists for the irregular cases that the general rules do not cover.

Turkish is very regular, but loanwords and a number of short native words
behave differently. These lists are intentionally small and easy to extend.
"""

# Loanwords whose suffixes take front vowels even though their last vowel
# is a back vowel, e.g. saat -> saatler, kalp -> kalbi, rol -> rolü.
FRONT_HARMONY_EXCEPTIONS = {
    "alkol", "dikkat", "gol", "hal", "harf", "hayal", "kalp", "kontrol",
    "rol", "saat", "sembol",
}

# One-syllable words that soften their final consonant, e.g. renk -> rengi.
# Most one-syllable words do not: top -> topu, at -> atı.
MONOSYLLABIC_SOFTENING = {
    "dert", "dip", "gök", "güç", "kalp", "kap", "kurt", "renk", "taç",
    "tat", "uç", "yurt",
}

# Words ending in t that soften. Final t usually stays (sepet -> sepeti),
# so softening is opt-in for t.
T_SOFTENING = {
    "ağıt", "armut", "damat", "geçit", "kağıt", "kanat", "kilit", "öğüt",
    "umut", "yiğit", "yoğurt",
}

# Words of more than one syllable that do not soften, mostly loanwords.
NO_SOFTENING = {"hukuk", "ittifak", "iştirak", "tebrik"}
