"""How often the assistant may be asked. It counts in memory, so a restart forgets."""

import time
from collections import Counter, deque

MINUTE = 60
DAY = 24 * 60 * 60


class Limits:
    def __init__(self, a_minute: int, a_day: int, all_a_day: int) -> None:
        self._a_minute = a_minute
        self._a_day = a_day
        self._all_a_day = all_a_day
        self._questions: deque[tuple[float, str]] = deque()  # of the last 24 hours

    def has_room(self, visitor: str, now: float | None = None) -> bool:
        """Whether one more is allowed. Counts nothing."""
        now = time.monotonic() if now is None else now
        while self._questions and now - self._questions[0][0] >= DAY:
            self._questions.popleft()
        if len(self._questions) >= self._all_a_day:
            return False
        counts = Counter(who for _, who in self._questions)
        lately = sum(
            who == visitor and now - at < MINUTE for at, who in self._questions
        )
        return counts[visitor] < self._a_day and lately < self._a_minute

    def allows(self, visitor: str, now: float | None = None) -> bool:
        """Counts the question if it is allowed."""
        now = time.monotonic() if now is None else now
        if not self.has_room(visitor, now):
            return False
        self._questions.append((now, visitor))
        return True
