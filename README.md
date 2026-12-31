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

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/custom_components/forets_france/brand/icon.png" alt="Forest Access France" width="120"></p>

<p align="center"><a href="https://buymeacoffee.com/julienstep9">Buy me a coffee</a> · <a href="https://github.com/juju35/ha-forets-france">Star on GitHub</a></p>

Follow one of 26 forest areas in Bouches-du-Rhône. The sensor reads the [official departmental map](https://www.risque-prevention-incendie.fr/13/) daily bulletin for the current Paris date, every 15 minutes from June through September. It reports the published general status and its date. The codes are specific to this department.

**Check the official map before travelling.** Local orders, managed exceptions and temporary changes may apply. Missing bulletins, unknown codes, network failures and off-season dates mean unknown. The last update can lag by one polling interval. The integration does not infer access from weather.

<!-- ha-marketplace:exclude-start -->
## Installation

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-forets-france&category=integration)

After the first release, open **Settings → Marketplace → Custom repositories** and add `https://github.com/juju35/ha-forets-france` as **integration**. Install **Forest Access France** and restart Home Assistant.

### Manual installation

Copy the integration folder under `custom_components` and restart.

<!-- ha-marketplace:exclude-end -->

## Configuration

In Settings → Devices & services add **Forest Access France** and select a location. Repeat for another location.

## Dashboard

The integration registers the dashboard module automatically. Select the sensor in the visual editor. Override the title or disable the illustration if needed.

```yaml
type: custom:forets-france-card
entity: sensor.calanques
```

For the compact view use `custom:forets-france-mini-card`. Press + to show details. Mock data below illustrates the layout only.

| Light | Dark |
| --- | --- |
| ![Full](https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card.png) | ![Full dark](https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card-dark.png) |
| ![Mini](https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini.png) | ![Mini dark](https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini-dark.png) |

## Development

Enable debug logging temporarily in configuration.yaml and remove it after troubleshooting.

```yaml
logger:
  logs:
    custom_components.forets_france: debug
```

Install `requirements_test.txt`, run `pytest` and `node --test test/*.test.mjs`. Generate mock captures with `python scripts/screenshots.py`.

[Report a problem](https://github.com/juju35/ha-forets-france/issues) · [Discussions](https://github.com/juju35/homeassistant-projects/discussions)

## Translations

Home Assistant loads translations for setup and sensor states in 22 languages. Published names and source data retain their original wording.

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Serbian (Cyrillic) | `sr` |
| Serbian (Latin) | `sr-Latn` |
| Romanian | `ro` |
| Danish | `da` |
| Swedish | `sv` |
| Bulgarian | `bg` |
| Russian | `ru` |
| Ukrainian | `uk` |
| Hungarian | `hu` |
| Slovak | `sk` |
| Czech | `cs` |
| Slovenian | `sl` |
| Latvian | `lv` |
| Greek | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-forets-france/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
