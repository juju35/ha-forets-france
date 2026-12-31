from datetime import date

import pytest

from custom_components.forets_france.data import parse


@pytest.mark.parametrize(
    ("level", "expected"),
    [(0, None), (1, "permitted"), (2, "permitted"), (3, "prohibited"), (4, "prohibited"), (5, None), (True, None)],
)
def test_levels(level, expected):
    state, attrs = parse({"massifs": {"133": [level, 0]}}, "133", date(2026, 8, 15))
    assert state == expected
    assert attrs["valid_on"] == ("2026-08-15" if expected else None)


def test_missing():
    assert parse({}, "133", date.today())[0] is None
