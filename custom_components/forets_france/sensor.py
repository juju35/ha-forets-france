"""Read-only public information."""

from datetime import timedelta

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity

from .const import DOMAIN
from .data import OPTIONS, read

SCAN_INTERVAL = timedelta(minutes=15)


async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([LocalStatus(entry.data["place"], entry.title)], True)


class LocalStatus(SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = OPTIONS
    _attr_translation_key = "status"
    _attr_icon = "mdi:forest"

    def __init__(self, code, title):
        self.code = code
        self._attr_unique_id = f"{DOMAIN}_{code}"
        self._attr_name = title

    async def async_update(self):
        self._attr_native_value, self._attr_extra_state_attributes = await read(self.hass, self.code)
