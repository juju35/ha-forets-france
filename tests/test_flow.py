"""One entry per location."""

import pytest
from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType

from custom_components.forets_france.const import DOMAIN


@pytest.mark.usefixtures("enable_custom_integrations")
async def test_form(hass):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    assert "place" in result["data_schema"].schema


@pytest.mark.usefixtures("enable_custom_integrations")
async def test_location_entry(hass):
    from unittest.mock import AsyncMock, patch

    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, "http", {})
    with (
        patch(f"custom_components.{DOMAIN}.frontend.async_register_resource", return_value=True),
        patch(
            f"custom_components.{DOMAIN}.sensor.read",
            new=AsyncMock(return_value=("permitted", {"source": "https://example.org"})),
        ),
    ):
        result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})

        result = await hass.config_entries.flow.async_configure(result["flow_id"], {"place": "133"})
        assert result["type"] is FlowResultType.CREATE_ENTRY
        await hass.async_block_till_done()
        assert any(s.state == "permitted" for s in hass.states.async_all("sensor"))
        assert await hass.config_entries.async_unload(result["result"].entry_id)
