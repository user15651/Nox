import re

from action import Action
from action_classifier import ActionClassifier


class ActionBuilder:
    """
    Construit les Actions à partir des Events.

    Deux lancements identiques très proches dans le temps
    sont fusionnés afin d'éviter le découpage provoqué
    par le mode 2 comptes de Wakfu.
    """

    SPELL_PATTERN = re.compile(
        r"^(.*?) lance le sort (.*?)(?: \(Critiques\))?$"
    )

    MERGE_WINDOW_MS = 100

    def __init__(self):

        self.classifier = ActionClassifier()

    # -------------------------------------------------

    def _to_ms(self, timestamp):

        hms, ms = timestamp.split(",")

        h, m, s = map(int, hms.split(":"))

        return (
            h * 3600000
            + m * 60000
            + s * 1000
            + int(ms)
        )

    # -------------------------------------------------

    def build(self, events):

        actions = []

        current_action = None

        for event in events:

            match = self.SPELL_PATTERN.match(event.message)

            #
            # Nouveau lancement de sort
            #

            if match:

                caster = match.group(1)

                spell = match.group(2)

                #
                # Première action
                #

                if current_action is None:

                    current_action = Action(

                        caster=caster,

                        spell=spell,

                        timestamp=event.timestamp,

                    )

                    current_action.add_event(event)

                    continue

                #
                # Comparaison avec l'action en cours
                #

                dt = (
                    self._to_ms(event.timestamp)
                    - self._to_ms(current_action.timestamp)
                )

                same_caster = (
                    caster == current_action.caster
                )

                same_spell = (
                    spell == current_action.spell
                )

                #
                # Fusion
                #

                if (
                    same_caster
                    and same_spell
                    and dt <= self.MERGE_WINDOW_MS
                ):

                    current_action.add_event(event)

                    continue

                #
                # Fin de l'action précédente
                #

                current_action.action_type = (
                    self.classifier.classify(current_action)
                )

                actions.append(current_action)

                #
                # Nouvelle action
                #

                current_action = Action(

                    caster=caster,

                    spell=spell,

                    timestamp=event.timestamp,

                )

                current_action.add_event(event)

                continue

            #
            # Aucun sort rencontré
            #

            if current_action is None:
                continue

            current_action.add_event(event)

        #
        # Dernière action
        #

        if current_action is not None:

            current_action.action_type = (
                self.classifier.classify(current_action)
            )

            actions.append(current_action)

        return actions