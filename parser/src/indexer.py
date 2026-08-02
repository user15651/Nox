"""
Indexeur du combat.
"""

import re
from collections import Counter


class CombatIndexer:

    ACTOR_REGEX = re.compile(
        r"\[Information \(combat\)\]\s+(.+?)\s*:"
    )

    def build(self, lines):

        index = {}
        index["actors"] = Counter()

        for line in lines:

            match = self.ACTOR_REGEX.search(line)

            if match:
                actor = match.group(1).strip()
                index["actors"][actor] += 1

        return index