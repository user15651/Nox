from pathlib import Path


class UnmatchedExporter:

    def export(self, events, twins, output_file):

        output_file = Path(output_file)

        output_file.parent.mkdir(parents=True, exist_ok=True)

        exported_events = []

        with open(output_file, "w", encoding="utf-8") as f:

            f.write("=" * 80 + "\n")
            f.write("UNMATCHED EVENTS\n")
            f.write("=" * 80 + "\n\n")

            for index, event in enumerate(events):

                if index in twins:
                    continue

                message = event.message

                # ----------------------------------------
                # Evénements volontairement ignorés
                # ----------------------------------------

                if message == "Vous avez rejoint automatiquement un combat.":
                    continue

                if message.startswith("Votre combat est verrouillé"):
                    continue

                if message == "Ce combat est verrouillé automatiquement.":
                    continue

                if "(Ponction)" in message:
                    continue

                if "(Marque Husse)" in message:
                    continue

                exported_events.append(event)

                f.write(f"Index      : {index}\n")
                f.write(f"Timestamp  : {event.timestamp}\n")
                f.write(f"Acteur     : {event.actor}\n")
                f.write(f"Message    : {message}\n")
                f.write("-" * 80 + "\n")

        return exported_events