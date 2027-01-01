"""The access of a massif, today and tomorrow."""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import ATTRIBUTION, CONF_PLACE, DOMAIN
from .coordinator import BulletinCoordinator, MassifConfigEntry
from .data import OPTIONS, PARIS, SOURCE, access

PARALLEL_UPDATES = 0


async def async_setup_entry(
    hass: HomeAssistant, entry: MassifConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities(
        AccessSensor(entry.runtime_data, entry, key, days) for key, days in (("access", 0), ("access_tomorrow", 1))
    )


class AccessSensor(CoordinatorEntity[BulletinCoordinator], SensorEntity):
    """Permitted or prohibited, as the prefecture publishes it. Unknown until it does."""

    _attr_attribution = ATTRIBUTION
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_has_entity_name = True
    _attr_options = OPTIONS

    def __init__(self, coordinator: BulletinCoordinator, entry: MassifConfigEntry, key: str, days: int) -> None:
        super().__init__(coordinator)
        self._code = entry.data[CONF_PLACE]
        self._ahead = timedelta(days=days)
        self._attr_translation_key = key
        self._attr_unique_id = f"{DOMAIN}_{self._code}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, self._code)},
            name=entry.title,
            entry_type=DeviceEntryType.SERVICE,
            configuration_url=SOURCE,
        )

    @property
    def _access(self) -> dict[str, Any]:
        return access(self.coordinator.data, self._code, datetime.now(PARIS).date() + self._ahead)

    @property
    def native_value(self) -> str | None:
        return self._access["status"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return {"source": SOURCE, "valid_on": self._access["valid_on"]}
