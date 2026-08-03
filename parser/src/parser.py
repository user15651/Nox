from pathlib import Path

from reader import LogReader
from event_parser import EventParser
from event_matcher import EventMatcher
from action_builder import ActionBuilder
from action_debugger import ActionDebugger


def main():

    print("=" * 60)
    print("NOX - Parseur Wakfu")
    print("=" * 60)

    root = Path(__file__).resolve().parents[2]

    log = root / "data" / "logs" / "combat.txt"

    # --------------------------------------------------
    # Lecture
    # --------------------------------------------------

    reader = LogReader(log)

    lines = reader.read()

    print(f"Lignes lues          : {len(lines):,}")

    # --------------------------------------------------
    # Parsing
    # --------------------------------------------------

    parser = EventParser()

    combat_events = []
    game_events = []
    other_events = []
    unparsed = []

    for line in lines:

        event = parser.parse(line)

        if event is None:
            unparsed.append(line)
            continue

        if event.category == "combat":
            combat_events.append(event)

        elif event.category == "jeu":
            game_events.append(event)

        else:
            other_events.append(event)

    print(f"Combat               : {len(combat_events):,}")
    print(f"Jeu                  : {len(game_events):,}")
    print(f"Autres catégories    : {len(other_events):,}")
    print(f"Non reconnues        : {len(unparsed):,}")

    # --------------------------------------------------
    # Event Matcher
    # --------------------------------------------------

    matcher = EventMatcher()

    twins = matcher.match(combat_events)

    print()
    print("=" * 60)
    print("EVENT MATCHER")
    print("=" * 60)

    print(f"Evénements combat    : {len(combat_events):,}")
    print(f"Evénements associés  : {len(twins):,}")
    print(f"Evénements sans jumeau : {len(combat_events) - len(twins):,}")

    # --------------------------------------------------
    # Construction des actions
    # --------------------------------------------------

    builder = ActionBuilder()

    actions = builder.build(combat_events)

    print()
    print(f"Actions détectées    : {len(actions):,}")

    # --------------------------------------------------
    # Export debug
    # --------------------------------------------------

    debugger = ActionDebugger()

    debug_file = (
        root
        / "data"
        / "outputs"
        / "debug"
        / "actions.txt"
    )

    debugger.export(actions, debug_file)

    print()
    print("Fichier debug créé :")
    print(debug_file)

    # --------------------------------------------------
    # Aperçu des premières paires
    # --------------------------------------------------

    print()
    print("=" * 60)
    print("PREMIÈRES PAIRES")
    print("=" * 60)

    shown = set()
    count = 0

    for a, b in twins.items():

        if a in shown:
            continue

        shown.add(a)
        shown.add(b)

        print()
        print(f"[{a}] {combat_events[a].message}")
        print(f"[{b}] {combat_events[b].message}")

        count += 1

        if count == 10:
            break


if __name__ == "__main__":
    main()