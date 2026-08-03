import re


class ActionClassifier:
    """
    Détermine le type d'une action.
    """

    DAMAGE_PATTERN = re.compile(r"-[\d\u202f ]+ PV")
    HEAL_PATTERN = re.compile(r"\+[\d\u202f ]+ PV")

    def classify(self, action):

        has_damage = False
        has_heal = False
        has_summon = False
        has_buff = False

        for event in action.events:

            message = event.message.lower()

            if self.DAMAGE_PATTERN.search(event.message):
                has_damage = True

            if self.HEAL_PATTERN.search(event.message):
                has_heal = True

            if "invoque" in message:
                has_summon = True

            if "niv." in message:
                has_buff = True

        #
        # Priorité
        #

        if has_summon:
            return "SUMMON"

        if has_damage:
            return "OFFENSIVE"

        if has_heal:
            return "HEAL"

        if has_buff:
            return "BUFF"

        return "OTHER"