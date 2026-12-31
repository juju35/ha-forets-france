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
