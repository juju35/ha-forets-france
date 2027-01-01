"""One bulletin for every massif: read once for all the entries, and kept until its day is over."""

from __future__ import annotations

import asyncio
import logging
from datetime import date, datetime, timedelta
from time import monotonic

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util.hass_dict import HassKey

from .const import DOMAIN
from .data import PARIS, BulletinError, fetch, in_season

_LOGGER = logging.getLogger(__name__)

# The bulletin of the next day comes out at about 5 pm.
PUBLISHED_AT = 17
# A bulletin already read is read again now and then, as an exceptional closure changes it.
REREAD = 3_600

type MassifConfigEntry = ConfigEntry[BulletinCoordinator]


class BulletinCoordinator(DataUpdateCoordinator[dict[date, dict[str, str]]]):
    """The bulletins of today and tomorrow."""

    def __init__(self, hass: HomeAssistant) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=None,
            name=DOMAIN,
            update_interval=timedelta(minutes=15),
            always_update=False,
        )
        self._read_at: dict[date, float] = {}
        self._day = datetime.now(PARIS).date()
        self._first = asyncio.Lock()

    def _wanted(self, now: datetime) -> list[date]:
        today = now.date()
        days = [today, today + timedelta(days=1)] if now.hour >= PUBLISHED_AT else [today]
        return [day for day in days if in_season(day)]

    async def _async_update_data(self) -> dict[date, dict[str, str]]:
        now = datetime.now(PARIS)
        kept = {day: massifs for day, massifs in (self.data or {}).items() if day >= now.date()}
        self._read_at = {day: at for day, at in self._read_at.items() if day in kept}
        failure = None
        for day in self._wanted(now):
            if day in kept and monotonic() - self._read_at.get(day, 0) < REREAD:
                continue
            try:
                massifs = await fetch(self.hass, day)
            except BulletinError as err:
                failure = err
                continue
            if massifs is not None:
                kept[day] = massifs
                self._read_at[day] = monotonic()
        # A bulletin in hand holds all day: only the lack of today's one is a failure.
        if failure and now.date() not in kept:
            raise UpdateFailed(str(failure)) from failure
        return kept

    async def async_ensure(self) -> None:
        """Read the bulletin once, however many entries start together, and again after a pause without any."""
        async with self._first:
            if self.data is None or not self.last_update_success or not self._listeners:
                await self.async_refresh()

    @callback
    def async_look_at_day(self, _: datetime) -> None:
        """Midnight in Paris, whatever the time zone of Home Assistant: tomorrow is today."""
        today = datetime.now(PARIS).date()
        if today == self._day:
            return
        self._day = today
        self.async_update_listeners()
        self.hass.async_create_task(self.async_request_refresh())


DATA_BULLETIN: HassKey[BulletinCoordinator] = HassKey(DOMAIN)


@callback
def shared_coordinator(hass: HomeAssistant) -> BulletinCoordinator:
    """The one coordinator, made by the first entry. It sleeps by itself when no sensor listens."""
    if DATA_BULLETIN not in hass.data:
        hass.data[DATA_BULLETIN] = BulletinCoordinator(hass)
    return hass.data[DATA_BULLETIN]
