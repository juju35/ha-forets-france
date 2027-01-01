"""The daily access bulletin of the massifs of Bouches-du-Rhône, not the fire weather index."""

from __future__ import annotations

import asyncio
import json
from datetime import date
from typing import Any
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

OPTIONS = ["permitted", "prohibited", "off_season"]
SOURCE = "https://www.risque-prevention-incendie.fr/13/"
BULLETIN = "https://www.risque-prevention-incendie.fr/static/13/import_data/{day:%Y%m%d}.json"
PARIS = ZoneInfo("Europe/Paris")
MAX_BYTES = 65_536
# The massifs of the official list, which the bulletin numbers from 1 to 25 after the number of the department.
PLACES = {
    "131": "Alpilles",
    "132": "Arbois",
    "133": "Calanques",
    "134": "Cap Canaille",
    "135": "Castillon",
    "136": "Chaîne des Côtes",
    "137": "Chambremont",
    "138": "Collines de Gardanne",
    "139": "Concors",
    "1310": "Côte Bleue",
    "1311": "Étoile",
    "1312": "Garlaban",
    "1313": "Grand Caunet",
    "1314": "Lançon",
    "1315": "Les Roques",
    "1316": "Montagnette",
    "1317": "Montaiguet",
    "1318": "Pont de Rhaud",
    "1319": "Quatre Termes",
    "1320": "Regagnas",
    "1321": "Rougadou",
    "1322": "Sainte-Baume",
    "1323": "Sainte-Victoire",
    "1324": "Sulauze",
    "1325": "Trévaresse",
}
# From 3 on, the massif is closed: checked against the closures the prefecture announced for 5 September 2026.
LEVELS = {1: "permitted", 2: "permitted", 3: "prohibited", 4: "prohibited"}


class BulletinError(Exception):
    """The site does not answer, or not as expected."""


def in_season(day: date) -> bool:
    """Access is regulated from 1 June to 30 September."""
    return 6 <= day.month <= 9


def parse(raw: bytes | bytearray) -> dict[str, str]:
    """The access of each massif. A level that is not known is left out: no permission is ever inferred."""
    try:
        massifs = json.loads(raw)["massifs"]
        levels = {code: item[0] for code, item in massifs.items() if isinstance(item, list) and item}
    except (KeyError, ValueError, TypeError, AttributeError, RecursionError) as err:
        raise BulletinError("Unexpected answer") from err
    return {code: LEVELS[level] for code, level in levels.items() if type(level) is int and level in LEVELS}


async def fetch(hass: HomeAssistant, day: date) -> dict[str, str] | None:
    """The bulletin of a day, or None while it is not published."""
    raw = bytearray()
    try:
        async with asyncio.timeout(10):
            session = async_get_clientsession(hass)
            async with await session.get(BULLETIN.format(day=day), allow_redirects=False) as response:
                if response.status == 404:
                    return None
                if response.status != 200:
                    raise BulletinError(f"HTTP {response.status}")
                async for part in response.content.iter_chunked(4_096):
                    raw.extend(part)
                    if len(raw) > MAX_BYTES:
                        raise BulletinError("The answer is too large")
    except (ClientError, TimeoutError) as err:
        raise BulletinError(type(err).__name__) from err
    return parse(raw)


def access(bulletins: dict[date, dict[str, str]], code: str, day: date) -> dict[str, Any]:
    """The access of a massif on a day, null while no bulletin gives it."""
    status = bulletins.get(day, {}).get(code) if in_season(day) else "off_season"
    return {"status": status, "valid_on": day.isoformat() if status else None}
