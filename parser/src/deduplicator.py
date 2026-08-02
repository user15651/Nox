"""
Suppression des doublons.
"""


class Deduplicator:

    def clean(self, lines):

        cleaned = []

        previous = None

        duplicates = 0

        for line in lines:

            if line == previous:
                duplicates += 1
                continue

            cleaned.append(line)
            previous = line

        return cleaned, duplicates