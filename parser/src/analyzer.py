"""
Analyse statistique d'un log Wakfu.
"""

from collections import Counter


class Analyzer:

    def analyze(self, lines):

        stats = {}

        stats["total_lines"] = len(lines)

        prefixes = Counter()

        for line in lines:

            if "] " in line:
                prefix = line.split("] ", 1)[1]

                if ":" in prefix:
                    prefix = prefix.split(":", 1)[0]
                else:
                    prefix = prefix.split(" ", 1)[0]

                prefixes[prefix] += 1

        stats["prefixes"] = prefixes

        return stats