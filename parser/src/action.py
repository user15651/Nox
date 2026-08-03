from dataclasses import dataclass, field

from event import Event


@dataclass
class Action:
    """
    Représente une action de combat.
    """

    caster: str

    spell: str

    timestamp: str

    events: list[Event] = field(default_factory=list)

    action_type: str = "UNKNOWN"

    total_damage: int = 0

    total_heal: int = 0

    def add_event(self, event: Event):

        self.events.append(event)

    def __len__(self):

        return len(self.events)

    def __str__(self):

        return (
            f"{self.caster} -> "
            f"{self.spell} | "
            f"{self.action_type} | "
            f"{len(self.events)} events"
        )