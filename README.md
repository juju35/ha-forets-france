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

Can you walk in the Calanques today, and tomorrow? Access to the 25 massifs of **Bouches-du-Rhône**, the only department covered so far.

- **Permitted or prohibited today**, as the [prefecture publishes it](https://www.risque-prevention-incendie.fr/13/)
- **Tomorrow too**, from the evening before, as soon as the bulletin is out
- **Not regulated** out of the season (1 June to 30 September): nothing is then asked to the site
- **Nothing is ever inferred**: while the bulletin is not out, the state is unknown, never permitted
- **One request for all your massifs**, and a bulletin already read is kept until its day is over
- **A header that follows the state**: the sign of the creek is green, red with a chain, or neutral, like the access
- **Full and mini cards**, 22 languages, diagnostics without the massif

This is the access of the public, not the fire weather index. The official map prevails: check it before you leave.

<!-- ha-marketplace:exclude-start -->
## Installation

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-forets-france&category=integration)

After the first release, open **Settings → Marketplace → Custom repositories** and add `https://github.com/juju35/ha-forets-france` as **integration**. Install **Forest Access France** and restart Home Assistant.

### Manual installation

Copy the integration folder under `custom_components` and restart.

<!-- ha-marketplace:exclude-end -->

## Configuration

In **Settings → Devices & services**, add **Forest Access France** and choose a massif. Repeat for another one.

| Sensor | States |
|---|---|
| Access today | `permitted`, `prohibited`, `off_season`; unknown while the bulletin is not out |
| Access tomorrow | The same, for the next day |

A notification when a massif closes tomorrow:

```yaml
triggers:
  - trigger: state
    entity_id: sensor.calanques_access_tomorrow
    to: prohibited
actions:
  - action: notify.notify
    data:
      message: The Calanques are closed tomorrow.
```

## Dashboard

The card is added to the dashboards by itself. Choose the sensor of today in the visual editor: the card finds the one of tomorrow.

```yaml
type: custom:forets-france-card
entity: sensor.calanques_access_today
```

`custom:forets-france-mini-card` shows the header alone: a button unfolds the full card, a click elsewhere folds it back.

| Option | Card | Default | Description |
|---|---|---|---|
| `entity` | both | | The sensor of today of the massif |
| `title` | both | name of the massif | Card title |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | The button that unfolds the full card |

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
