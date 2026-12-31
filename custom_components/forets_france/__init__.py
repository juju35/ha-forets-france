"""Configuration entry lifecycle."""

from homeassistant.const import Platform
from homeassistant.core import CoreState
from homeassistant.helpers import config_validation as cv

from .const import DOMAIN
from .frontend import async_register_resource, async_remove_resource, async_setup_frontend

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.SENSOR]


async def async_setup(hass, config):
    await async_setup_frontend(hass)
    return True


async def async_setup_entry(hass, entry):
    if hass.state is CoreState.running:
        await async_register_resource(hass)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass, entry):
    if not any(e.entry_id != entry.entry_id for e in hass.config_entries.async_entries(DOMAIN)):
        await async_remove_resource(hass)
