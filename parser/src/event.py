from dataclasses import dataclass, field
from hashlib import sha256
from typing import Optional


@dataclass
class Event:
    """
    Représente un événement issu d'une ligne du log Wakfu.
    """

    category: str
    timestamp: str
    actor: Optional[str]
    message: str
    raw: str

    signature: str = field(init=False)

    def __post_init__(self):
        self.signature = self.compute_signature()

    def compute_signature(self) -> str:
        """
        Calcule une signature indépendante du timestamp.

        Deux événements identiques auront la même signature,
        même si leur heure diffère de quelques millisecondes.
        """

        actor = self.actor or ""

        data = (
            f"{self.category}|"
            f"{actor}|"
            f"{self.message}"
        )

        return sha256(data.encode("utf-8")).hexdigest()

    def __str__(self):

        actor = self.actor if self.actor else "SYSTEM"

        return (
            f"[{self.category}] "
            f"{actor} -> "
            f"{self.message}"
        )