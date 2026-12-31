"""Daily access bulletin for Bouches-du-Rhône, not the fire weather index."""

import asyncio
import json
from datetime import datetime
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

OPTIONS = ["permitted", "prohibited"]
SOURCE = "https://www.risque-prevention-incendie.fr/13/"
PLACES = {
    "1322": "Sainte-Baume",
    "1313": "Grand Caunet",
    "134": "Cap Canaille",
    "133": "Calanques",
    "1312": "Garlaban",
    "1311": "Etoile",
    "132": "Arbois",
    "1317": "Montaiguet",
    "138": "Collines de Gardanne",
    "1323": "Sainte-Victoire",
    "1320": "Regagnas",
    "139": "Concors",
    "136": "Chaine des Cotes",
    "1325": "Trevaresse",
    "1319": "Quatre Termes",
    "1314": "Lançon",
    "1324": "Sulauze",
    "1318": "Pont de Rhaud",
    "1315": "Les Roques",
    "131": "Alpilles",
    "1321": "Rougadou",
    "1327": "Montagnette Partie Incendiée",
    "1316": "Montagnette",
    "137": "Chambremont",
    "135": "Castillon",
    "1310": "Cote Bleue",
}


def parse(data, code, day):
    item = data.get("massifs", {}).get(code)
    level = item[0] if isinstance(item, list) and item else None
    status = (
        {1: "permitted", 2: "permitted", 3: "prohibited", 4: "prohibited"}.get(level) if type(level) is int else None
    )
    return status, {"source": SOURCE, "valid_on": day.isoformat() if status else None}


async def read(hass, code):
    day = datetime.now(ZoneInfo("Europe/Paris")).date()
    if 6 <= day.month <= 9:
        url = f"https://www.risque-prevention-incendie.fr/static/13/import_data/{day:%Y%m%d}.json"
        try:
            async with asyncio.timeout(10), async_get_clientsession(hass).get(url, allow_redirects=False) as response:
                if response.status == 200:
                    raw = bytearray()
                    async for part in response.content.iter_chunked(4096):
                        raw.extend(part)
                        if len(raw) > 65536:
                            return parse({}, code, day)
                    payload = json.loads(raw)
                    if isinstance(payload, dict) and isinstance(payload.get("massifs"), dict):
                        return parse(payload, code, day)
        except (ClientError, TimeoutError, ValueError, RecursionError):
            pass
    return parse({}, code, day)
