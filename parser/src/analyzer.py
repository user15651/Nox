"""
Analyse statistique d'un log Wakfu.
"""

import re
from collections import Counter


class Analyzer:

    # Gère 3 formats de lignes rencontrés dans le log :
    #   1) "Acteur: 20 % Dommages infligés (...)"          -> groupe 2
    #   2) "Acteur lance le sort Pendule (Critiques)"       -> groupe 2
    #   3) "[Propriétaire] Invocation: Engrainé (+3 Niv.)"  -> groupe 1 (on garde le propriétaire, pas l'invocation)
    ACTOR_REGEX = re.compile(
        r"\[Information \(combat\)\]\s+(?:\[([^\]]+)\]|(.+?)(?:\s+lance le sort\b|\s*:))"
    )

    def analyze(self, lines):

        stats = {
            "total_lines": len(lines),
            "actors": Counter()
        }

        for line in lines:

            match = self.ACTOR_REGEX.search(line)

            if match:
                actor = (match.group(1) or match.group(2)).strip()
                stats["actors"][actor] += 1

        return stats