"""Select a published location."""

import voluptuous as vol
from homeassistant import config_entries

from .const import DOMAIN
from .data import PLACES


class LocalConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            code = user_input["place"]
            await self.async_set_unique_id(code)
            self._abort_if_unique_id_configured()
            return self.async_create_entry(title=PLACES[code], data=user_input)
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {vol.Required("place"): vol.In(dict(sorted(PLACES.items(), key=lambda item: item[1])))}
            ),
        )
