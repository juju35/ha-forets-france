"""Diagnostics: the bulletins in hand, never the massif chosen."""

from __future__ import annotations

from collections import Counter
from typing import Any

from homeassistant.core import HomeAssistant

from .const import VERSION
from .coordinator import MassifConfigEntry


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: MassifConfigEntry) -> dict[str, Any]:
    coordinator = entry.runtime_data
    error = coordinator.last_exception
    return {
        "version": VERSION,
        "last_update_success": coordinator.last_update_success,
        "last_error": type(error).__name__ if error else None,
        "bulletins": {day.isoformat(): dict(Counter(massifs.values())) for day, massifs in coordinator.data.items()},
    }
