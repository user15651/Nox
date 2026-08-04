from pathlib import Path

from reader import LogReader
from event_parser import EventParser
from event_filter import EventFilter
from event_matcher import EventMatcher

from action_builder import ActionBuilder
from action_debugger import ActionDebugger

from exporters.unmatched_exporter import UnmatchedExporter
from unmatched_analyzer import UnmatchedAnalyzer


def main():

    print("=" * 60)
    print("NOX - Parseur Wakfu")
    print("=" * 60)

    root = Path(__file__).resolve().parents[2]

    log_file = root / "data" / "logs" / "combat.txt"

    # ==================================================
    # Lecture
    # ==================================================

    reader = LogReader(log_file)

    lines = reader.read()

    print(f"Lignes lues          : {len(lines):,}")

    # ==================================================
    # Parsing
    # ==================================================

    parser = EventParser()

    combat_events = []
    game_events = []
    other_events = []
    unparsed_events = []

    for line in lines:

        event = parser.parse(line)

        if event is None:
            unparsed_events.append(line)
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
    print(f"Non reconnues        : {len(unparsed_events):,}")

    # ==================================================
    # Filtrage
    # ==================================================

    event_filter = EventFilter()

    filtered_events = []
    removed_events = []
    skipped_events = []

    for event in combat_events:

        if event_filter.should_remove(event):
            removed_events.append(event)
            continue

        if event_filter.should_skip_matching(event):
            skipped_events.append(event)
            continue

        filtered_events.append(event)

    print()
    print("=" * 60)
    print("EVENT FILTER")
    print("=" * 60)

    print(f"Evénements analysés  : {len(filtered_events):,}")
    print(f"Supprimés            : {len(removed_events):,}")
    print(f"Ignorés matching     : {len(skipped_events):,}")

    # ==================================================
    # Matching
    # ==================================================

    matcher = EventMatcher()

    twins = matcher.match(filtered_events)

    # ==================================================
    # Export des événements non associés
    # ==================================================

    unmatched_exporter = UnmatchedExporter()

    unmatched_file = (
        root
        / "data"
        / "outputs"
        / "debug"
        / "unmatched_events.txt"
    )

    unmatched_events = unmatched_exporter.export(
        filtered_events,
        twins,
        unmatched_file
    )

    print()
    print("=" * 60)
    print("EVENT MATCHER")
    print("=" * 60)

    print(f"Evénements associés    : {len(twins):,}")
    print(f"Evénements sans jumeau : {len(unmatched_events):,}")

    # ==================================================
    # Analyse des événements non associés
    # ==================================================

    analyzer = UnmatchedAnalyzer()

    stats = analyzer.analyze(unmatched_events)

    print()
    print("=" * 60)
    print("UNMATCHED ANALYSIS")
    print("=" * 60)

    print()
    print("Top acteurs")
    print("-" * 60)

    for actor, count in stats["actors"].most_common(15):
        print(f"{actor:<35} {count}")

    print()
    print("Top préfixes")
    print("-" * 60)

    for prefix, count in stats["prefixes"].most_common(15):
        print(f"{prefix:<35} {count}")

    print()
    print("Top messages")
    print("-" * 60)

    for message, count in stats["messages"].most_common(20):
        print(f"{count:>4}  {message}")

    print()
    print(f"Evénements exportés : {len(unmatched_events)}")
    print(unmatched_file)

    # ==================================================
    # Construction des actions
    # ==================================================

    builder = ActionBuilder()

    actions = builder.build(filtered_events)

    print()
    print(f"Actions détectées    : {len(actions):,}")

    # ==================================================
    # Export debug des actions
    # ==================================================

    debugger = ActionDebugger()

    action_file = (
        root
        / "data"
        / "outputs"
        / "debug"
        / "actions.txt"
    )

    debugger.export(actions, action_file)

    print()
    print("Fichier actions :")
    print(action_file)


if __name__ == "__main__":
    main()