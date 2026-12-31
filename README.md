# ha-forets-france

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-forets-france/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-forets-france/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-forets-france/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-forets-france/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-forets-france/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-forets-france/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-forets-france)](https://github.com/juju35/ha-forets-france/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-forets-france/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

# Forest Access France

Follow one of 26 forest areas in Bouches-du-Rhône. The sensor reads the [official departmental map](https://www.risque-prevention-incendie.fr/13/) daily bulletin for the current Paris date, every 15 minutes from June through September. It reports the published general status and its date. The codes are specific to this department.

**Check the official map before travelling.** Local orders, managed exceptions and temporary changes may apply. Missing bulletins, unknown codes, network failures and off-season dates mean unknown. The last update can lag by one polling interval. The integration does not infer access from weather.

## Installation

After release, add this repository to HACS as a custom integration, install and restart Home Assistant. For manual installation copy the integration folder under `custom_components` and restart. In Settings → Devices & services add **Forest Access France** and select a location. Repeat for another location.

## Dashboard

The integration registers the dashboard module automatically. Select the sensor in the visual editor. Override the title or disable the illustration if needed.

```yaml
type: custom:forets-france-card
entity: sensor.calanques
```

For the compact view use `custom:forets-france-mini-card`. Press + to show details. Mock data below illustrates the layout only.

| Light | Dark |
| --- | --- |
| ![Full](screenshots/card.png) | ![Full dark](screenshots/card-dark.png) |
| ![Mini](screenshots/mini.png) | ![Mini dark](screenshots/mini-dark.png) |

[Issues](https://github.com/juju35/ha-forets-france/issues) · [Discussions](https://github.com/juju35/homeassistant-projects/discussions) · [Support the project](https://buymeacoffee.com/julienstep9) · [MIT](LICENSE)
