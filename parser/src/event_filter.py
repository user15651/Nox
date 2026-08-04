import re


class EventFilter:

    REMOVE_REGEX = [

        r"^Propagateur \(\+\d+ Niv\.\)$",

        r"^\+0 PV",
        r"^-0 PV",

        r"^\+0 Armure",
        r"^-0 Armure",
    ]

    MATCHING_REGEX = [

        # Temps reporté
        r"^\d+ seconde reportée pour le tour suivant\.$",
        r"^\d+ secondes reportées pour le tour suivant\.$",

        # Connexion
        r"vient de quitter notre monde",
        r"a rejoint notre monde",

        # Commerce
        r"\[Commerce\]",
        r"\[Recrutement\]",

        # Drops
        r"Vous obtenez",
        r"a obtenu",
        r"Butin",
        r"Récompense",
        r"Expérience",
        r"Kamas",
        r"\bXP\b",
    ]

    def should_remove(self, event):

        for regex in self.REMOVE_REGEX:

            if re.search(regex, event.message):
                return True

        return False

    def should_skip_matching(self, event):

        for regex in self.MATCHING_REGEX:

            if re.search(regex, event.message, re.IGNORECASE):
                return True

        return False