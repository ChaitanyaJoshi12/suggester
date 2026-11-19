"""Works out what "this weekend" means: Friday 6pm to Sunday 11:59pm, IST."""

from datetime import date, datetime, time, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))


def now_ist() -> datetime:
    return datetime.now(IST)


def weekend_window(now: datetime) -> tuple[datetime, datetime]:
    """Return (start, end) of the current or next weekend.

    Mon-Thu -> the coming Friday 6pm. Fri-Sun -> this weekend
    (even if it already started, so Saturday still counts).
    """
    now = now.astimezone(IST)
    weekday = now.weekday()  # Mon=0 ... Fri=4, Sat=5, Sun=6
    days_to_friday = (4 - weekday) if weekday <= 4 else -(weekday - 4)
    friday = now.date() + timedelta(days=days_to_friday)
    start = datetime.combine(friday, time(18, 0), IST)
    end = datetime.combine(friday + timedelta(days=2), time(23, 59, 59), IST)
    return start, end


def day_window(now: datetime, day: str) -> tuple[datetime, datetime]:
    """Narrow the weekend to "sat", "sun" or "any" (the whole weekend)."""
    start, end = weekend_window(now)
    if day == "any":
        return start, end
    saturday = start.date() + timedelta(days=1)
    target = saturday if day == "sat" else saturday + timedelta(days=1)
    return (datetime.combine(target, time(0, 0), IST),
            datetime.combine(target, time(23, 59, 59), IST))


def overlaps(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    return a_start <= b_end and b_start <= a_end


def today_ist(now: datetime) -> date:
    return now.astimezone(IST).date()
