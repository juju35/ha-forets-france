"""The bulletin: what it says, and what it never lets one infer."""

from datetime import date

import pytest

from custom_components.forets_france.data import PLACES, BulletinError, access, parse

SUMMER = date(2026, 9, 5)
# The massifs closed on 5 September 2026: the prefecture announced these nine.
CLOSED = ["132", "136", "1310", "1311", "1312", "1314", "1315", "1318", "1319"]


@pytest.mark.parametrize(
    ("level", "expected"),
    [(0, None), (1, "permitted"), (2, "permitted"), (3, "prohibited"), (4, "prohibited"), (5, None), ("true", None)],
)
def test_levels(level, expected) -> None:
    bulletins = {SUMMER: parse(f'{{"massifs": {{"133": [{level}, 0], "134": []}}}}'.encode())}
    shown = access(bulletins, "133", SUMMER)
    assert shown == {"status": expected, "valid_on": "2026-09-05" if expected else None}


def test_names_of_a_known_closure() -> None:
    assert [PLACES[code] for code in CLOSED] == [
        "Arbois",
        "Chaîne des Côtes",
        "Côte Bleue",
        "Étoile",
        "Garlaban",
        "Lançon",
        "Les Roques",
        "Pont de Rhaud",
        "Quatre Termes",
    ]
    assert len(PLACES) == 25


@pytest.mark.parametrize(
    ("day", "expected"),
    [
        (date(2026, 5, 31), "off_season"),
        (date(2026, 6, 1), None),
        (date(2026, 9, 30), None),
        (date(2026, 10, 1), "off_season"),
    ],
)
def test_season(day, expected) -> None:
    """Without a bulletin, the season alone never permits anything."""
    assert access({}, "133", day)["status"] == expected


@pytest.mark.parametrize("raw", [b"", b"<html>", b"[]", b"{}", b'{"massifs": []}', b'{"massifs": null}'])
def test_unexpected(raw) -> None:
    with pytest.raises(BulletinError):
        parse(raw)
