"""Configuration entry lifecycle."""

from __future__ import annotations

from homeassistant.const import Platform
from homeassistant.core import CoreState, HomeAssistant
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN
from .coordinator import MassifConfigEntry, shared_coordinator
from .frontend import async_register_resource, async_remove_resource, async_setup_frontend

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.SENSOR]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    await async_setup_frontend(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: MassifConfigEntry) -> bool:
    if hass.state is CoreState.running:
        await async_register_resource(hass)
    coordinator = shared_coordinator(hass)
    await coordinator.async_ensure()
    if not coordinator.last_update_success:
        raise ConfigEntryNotReady("The bulletin cannot be read")
    entry.async_on_unload(async_track_time_change(hass, coordinator.async_look_at_day, minute="/30", second=5))
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: MassifConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: MassifConfigEntry) -> None:
    if not any(e.entry_id != entry.entry_id for e in hass.config_entries.async_entries(DOMAIN)):
        await async_remove_resource(hass)
