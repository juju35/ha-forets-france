"""Config flow, sensors, shared bulletin and diagnostics, with the site mocked."""

import json
from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.const import STATE_UNKNOWN
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.forets_france import coordinator as module
from custom_components.forets_france.const import DOMAIN
from custom_components.forets_france.data import BULLETIN
from custom_components.forets_france.diagnostics import async_get_config_entry_diagnostics

TODAY = date(2026, 8, 15)
TOMORROW = date(2026, 8, 16)
ACCESS = "sensor.calanques_access_today"
NEXT = "sensor.calanques_access_tomorrow"


@pytest.fixture(autouse=True)
def frontend():
    """The card is not served here."""
    with (
        patch(f"custom_components.{DOMAIN}.async_setup_frontend"),
        patch(f"custom_components.{DOMAIN}.async_register_resource"),
        patch(f"custom_components.{DOMAIN}.async_remove_resource"),
    ):
        yield


def _publish(aioclient_mock, day, level=None, **answer) -> None:
    body = {"json": {"massifs": {"133": [level, 0], "134": [3, 0]}}} if level else answer
    aioclient_mock.get(BULLETIN.format(day=day), **body)


async def _setup(hass, code="133", title="Calanques", state=ConfigEntryState.LOADED) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, title=title, data={"place": code}, unique_id=code)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is state
    return entry


async def _at(hass, freezer, *when) -> None:
    freezer.move_to(datetime(*when, tzinfo=UTC))
    async_fire_time_changed(hass, datetime(*when, tzinfo=UTC) + timedelta(seconds=10))
    await hass.async_block_till_done(wait_background_tasks=True)


async def test_flow(hass) -> None:
    for expected in (FlowResultType.CREATE_ENTRY, FlowResultType.ABORT):
        result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
        with patch(f"custom_components.{DOMAIN}.async_setup_entry", return_value=True):
            result = await hass.config_entries.flow.async_configure(result["flow_id"], {"place": "133"})
        assert result["type"] is expected


async def test_a_day(hass, aioclient_mock, freezer) -> None:
    """Morning, evening once tomorrow is published, a failure, then midnight."""
    freezer.move_to(datetime(2026, 8, 15, 8, tzinfo=UTC))
    _publish(aioclient_mock, TODAY, 2)
    _publish(aioclient_mock, TOMORROW, 3)
    entry = await _setup(hass)
    await _setup(hass, "134", "Cap Canaille")
    assert hass.states.get(ACCESS).state == "permitted"
    assert hass.states.get(ACCESS).attributes["valid_on"] == "2026-08-15"
    assert hass.states.get(NEXT).state == STATE_UNKNOWN
    assert hass.states.get("sensor.cap_canaille_access_today").state == "prohibited"
    assert aioclient_mock.call_count == 1

    await _at(hass, freezer, 2026, 8, 15, 15, 20)
    assert hass.states.get(NEXT).state == "prohibited"

    aioclient_mock.clear_requests()
    _publish(aioclient_mock, TODAY, status=503)
    _publish(aioclient_mock, TOMORROW, status=503)
    with patch.object(module, "REREAD", 0):
        await _at(hass, freezer, 2026, 8, 15, 15, 40)
        assert aioclient_mock.call_count >= 2
        assert hass.states.get(ACCESS).state == "permitted"
        await _at(hass, freezer, 2026, 8, 15, 22, 0)
    assert hass.states.get(ACCESS).state == "prohibited"
    assert hass.states.get(ACCESS).attributes["valid_on"] == "2026-08-16"

    diagnostics = await async_get_config_entry_diagnostics(hass, entry)
    assert diagnostics["bulletins"] == {"2026-08-16": {"prohibited": 2}}
    assert "Calanques" not in json.dumps(diagnostics)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.config_entries.async_remove(entry.entry_id)


async def test_not_published(hass, aioclient_mock, freezer) -> None:
    freezer.move_to(datetime(2026, 8, 15, 8, tzinfo=UTC))
    _publish(aioclient_mock, TODAY, status=404)
    await _setup(hass)
    assert hass.states.get(ACCESS).state == STATE_UNKNOWN


@pytest.mark.parametrize("answer", [{"status": 500}, {"text": "<html>"}, {"exc": TimeoutError()}])
async def test_site_down(hass, aioclient_mock, freezer, answer) -> None:
    freezer.move_to(datetime(2026, 8, 15, 8, tzinfo=UTC))
    _publish(aioclient_mock, TODAY, **answer)
    await _setup(hass, state=ConfigEntryState.SETUP_RETRY)


async def test_off_season(hass, aioclient_mock, freezer) -> None:
    """Nothing is asked to the site out of the season, but for 1 June on the eve."""
    freezer.move_to(datetime(2026, 5, 31, 8, tzinfo=UTC))
    _publish(aioclient_mock, date(2026, 6, 1), 3)
    await _setup(hass)
    assert hass.states.get(ACCESS).state == "off_season"
    assert aioclient_mock.call_count == 0
    await _at(hass, freezer, 2026, 5, 31, 15, 20)
    assert hass.states.get(NEXT).state == "prohibited"
