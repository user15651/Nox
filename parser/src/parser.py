from pathlib import Path

from reader import LogReader
from deduplicator import Deduplicator
from indexer import CombatIndexer


def main():

    print("=" * 40)
    print("NOX - Parseur Wakfu")
    print("=" * 40)

    root = Path(__file__).resolve().parents[2]

    log = root / "data" / "logs" / "combat.txt"

    reader = LogReader(log)

    lines = reader.read()

    print(f"Lignes lues      : {len(lines):,}")

    dedup = Deduplicator()

    cleaned, duplicates = dedup.clean(lines)

    print(f"Doublons         : {duplicates:,}")
    print(f"Lignes conservées: {len(cleaned):,}")

    indexer = CombatIndexer()

    index = indexer.build(cleaned)

    print()
    print("Acteurs détectés")
    print("-" * 40)

    for actor, count in index["actors"].most_common():
        print(f"{actor:<35} {count}")


if __name__ == "__main__":
    main()