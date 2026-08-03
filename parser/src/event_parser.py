import re

from event import Event


class EventParser:
    """
    Transforme une ligne du log Wakfu en objet Event.
    """

    PATTERN = re.compile(
        r"^(?P<timestamp>[\d:,]+)\s*-\s*"
        r"\[Information \((?P<category>.*?)\)\]\s*"
        r"(?:(?P<actor>.+?):\s*)?"
        r"(?P<message>.*)$"
    )

    def parse(self, line: str):

        match = self.PATTERN.match(line)

        if not match:
            return None

        return Event(
            category=match.group("category").lower(),
            timestamp=match.group("timestamp"),
            actor=match.group("actor"),
            message=match.group("message"),
            raw=line,
        )