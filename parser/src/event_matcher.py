import re


class EventMatcher:
    """
    Associe les doublons locaux.

    Deux événements sont considérés comme jumeaux si :

        - leur acteur est identique
        - leur message normalisé est identique
        - ils apparaissent dans une petite fenêtre
        - aucun des deux n'a déjà été associé
    """

    WINDOW_SIZE = 30

    def normalize(self, text: str) -> str:

        text = text.replace("\u202f", " ")

        text = re.sub(r"\s+", " ", text)

        return text.strip()

    def signature(self, event):

        return (
            event.actor,
            self.normalize(event.message),
        )

    def match(self, events):

        twins = {}

        used = set()

        total = len(events)

        for i in range(total):

            if i in used:
                continue

            sig = self.signature(events[i])

            #
            # Recherche locale uniquement
            #

            limit = min(total, i + self.WINDOW_SIZE + 1)

            for j in range(i + 1, limit):

                if j in used:
                    continue

                if self.signature(events[j]) != sig:
                    continue

                twins[i] = j
                twins[j] = i

                used.add(i)
                used.add(j)

                break

        return twins