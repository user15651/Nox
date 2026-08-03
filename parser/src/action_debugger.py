from pathlib import Path


class ActionDebugger:
    """
    Génère un fichier texte permettant de visualiser
    toutes les actions détectées.
    """

    def export(self, actions, output_file):

        output_file.parent.mkdir(parents=True, exist_ok=True)

        with open(output_file, "w", encoding="utf-8") as file:

            file.write("=" * 80 + "\n")
            file.write("NOX - ACTION DEBUGGER\n")
            file.write("=" * 80 + "\n\n")

            for index, action in enumerate(actions, start=1):

                file.write("=" * 80 + "\n")

                file.write(f"Action #{index}\n\n")

                file.write(f"Caster    : {action.caster}\n")
                file.write(f"Spell     : {action.spell}\n")
                file.write(f"Type      : {action.action_type}\n")
                file.write(f"Timestamp : {action.timestamp}\n")
                file.write(f"Events    : {len(action.events)}\n")

                file.write("\n")

                for i, event in enumerate(action.events, start=1):

                    file.write(f"{i:02d}. ")

                    file.write(event.message)

                    file.write("\n")

                file.write("\n")