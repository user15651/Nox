from collections import Counter


class UnmatchedAnalyzer:

    def analyze(self, events):

        actors = Counter()
        prefixes = Counter()
        messages = Counter()

        for event in events:

            # Comptage des acteurs

            if event.actor:
                actors[event.actor] += 1
            else:
                actors["<Aucun>"] += 1

            # Premier mot du message

            first_word = event.message.split(" ")[0]

            prefixes[first_word] += 1

            # Message complet

            messages[event.message] += 1

        return {
            "actors": actors,
            "prefixes": prefixes,
            "messages": messages,
        }