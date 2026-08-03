"""
Analyse des doublons d'un log Wakfu.
"""

from collections import defaultdict


class Deduplicator:

    def analyze(self, lines):

        occurrences = defaultdict(list)

        for line_number, line in enumerate(lines, start=1):
            occurrences[line].append(line_number)

        duplicates = {
            line: positions
            for line, positions in occurrences.items()
            if len(positions) > 1
        }

        return duplicates