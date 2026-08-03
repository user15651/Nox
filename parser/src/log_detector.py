from collections import defaultdict


class LogDetector:
    """
    Détecte automatiquement si un log provient
    d'un jeu à 1 compte ou 2 comptes.
    """

    SINGLE_ACCOUNT = "SINGLE_ACCOUNT"
    DUAL_ACCOUNT = "DUAL_ACCOUNT"

    def detect(self, events):

        signatures = defaultdict(list)

        for event in events:
            signatures[event.signature].append(event.timestamp)

        duplicated_signatures = 0

        for timestamps in signatures.values():

            if len(timestamps) > 1:
                duplicated_signatures += 1

        total_unique_events = len(signatures)

        if total_unique_events == 0:
            return self.SINGLE_ACCOUNT

        ratio = duplicated_signatures / total_unique_events

        print()
        print("===== Analyse du log =====")
        print(f"Evénements uniques      : {total_unique_events:,}")
        print(f"Signatures dupliquées   : {duplicated_signatures:,}")
        print(f"Taux de duplication     : {ratio:.2%}")

        if ratio > 0.05:
            return self.DUAL_ACCOUNT

        return self.SINGLE_ACCOUNT