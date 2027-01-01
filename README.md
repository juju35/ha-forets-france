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

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-forets-france">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

Can you walk in the Calanques today, and tomorrow? Access to the 25 massifs of **Bouches-du-Rhône**, the only department covered so far, as the [prefecture publishes it](https://www.risque-prevention-incendie.fr/13/), with Lovelace cards included.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-forets-france&category=integration)

| Card | Type | What it shows |
|---|---|---|
| [Forest Access](#forest-access) | `custom:forets-france-card` | The access to a massif today and tomorrow |
| [Forest Access Mini](#forest-access-mini) | `custom:forets-france-mini-card` | The illustrated header, with a zoom to the full card |

| Forest Access | Forest Access Mini |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card.png" alt="Forest Access card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini.png" alt="Forest Access Mini card" width="380"></picture> |

## Features

- **Permitted or prohibited today**, as the prefecture publishes it
- **Tomorrow too**, from the evening before, as soon as the bulletin is out
- **Not regulated** out of the season (1 June to 30 September): nothing is then asked to the site
- **Nothing is ever inferred**: while the bulletin is not out, the state is unknown, never permitted
- **Several massifs**: one device per massif, one request for all of them
- **Diagnostics without the massif**
- **Full and mini cards**, shipped with the integration and added to the dashboards by themselves, with a visual editor
- French, English, German, Spanish, Italian, Dutch, European Portuguese, Polish, Serbian (Cyrillic and Latin), Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek

### Forest Access

- **A header that follows the state**: the sign of the creek is green, red with a chain, or neutral, like the access
- The access of today, and that of tomorrow

### Forest Access Mini

- The same header, alone
- A button unfolds the full card, and folds it back, as does a click anywhere else

> [!IMPORTANT]
> This is the access of the public, not the fire weather index. The official map prevails: check it before you leave.

## Prerequisites

- Home Assistant 2025.8.0 or newer
- Outbound access to `www.risque-prevention-incendie.fr`
- A massif of Bouches-du-Rhône

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-forets-france&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-forets-france` — Type: **Integration**
3. Open **Forest Access France** and click **Install**
4. Restart Home Assistant

The cards are part of the integration: refresh the browser after the restart.

### Manual

1. Download `forets_france.zip` from the [latest release](https://github.com/juju35/ha-forets-france/releases/latest)
2. Extract it into `/config/custom_components/forets_france/`
3. Restart Home Assistant
<!-- ha-marketplace:exclude-end -->

## Configuration

Go to **Settings → Devices & services → Add integration**, search for **Forest Access France** and choose a massif. Add the integration again for another one.

### Sensors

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

### Cards

Add the card from the card picker and choose the sensor of today in the visual editor: the card finds the one of tomorrow. In YAML:

```yaml
type: custom:forets-france-card
entity: sensor.calanques_access_today
```

```yaml
type: custom:forets-france-mini-card
entity: sensor.calanques_access_today
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `entity` | both | | The sensor of today of the massif |
| `title` | both | name of the massif | Card title |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The boat sails in while the access is allowed; the chain and the sign move while it is prohibited. `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | The button that unfolds the full card |

## Screenshots

### Forest Access

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card.png" alt="Forest Access" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/card-dark.png" alt="Forest Access, dark theme" width="400"> |

### Forest Access Mini

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini.png" alt="Forest Access Mini" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/mini-dark.png" alt="Forest Access Mini, dark theme" width="380"> |

### Animations

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/allowed.gif" alt="the boat sails in while the access is allowed, light" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/allowed-dark.gif" alt="the boat sails in while the access is allowed, dark" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/prohibited.gif" alt="the chain and the sign move while the access is prohibited, light" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-forets-france/main/screenshots/prohibited-dark.gif" alt="the chain and the sign move while the access is prohibited, dark" width="380"> |

## How it works

The prefecture publishes one bulletin a day for all the massifs. The integration looks for the one of today and, from 5 pm in Paris, for the one of tomorrow, every 15 minutes until it is out. A bulletin already read is kept until its day is over, and read again every hour, as an exceptional closure changes it.

The bulletin is the same for everybody: your massif is sent to nobody.

To debug:

```yaml
logger:
  default: warning
  logs:
    custom_components.forets_france: debug
```

## Development

```bash
pip install -r requirements_test.txt
uvx ruff check .
uvx ruff format --check .
pytest
node --test test/*.test.mjs
python scripts/screenshots.py   # the captures, with mock data (needs Playwright)
```

The integration is in `custom_components/forets_france/`, its cards in `custom_components/forets_france/frontend/forets-france-card.js`. The CI runs the tests on the latest Home Assistant and on 2025.8.0, the oldest supported. The **Screenshots** workflow renders the captures on the pull requests: do not commit them by hand.

### Releasing

1. Bump `version` in `custom_components/forets_france/manifest.json`, `VERSION` in `custom_components/forets_france/const.py` and `FORETS_FRANCE_CARD_VERSION` in `custom_components/forets_france/frontend/forets-france-card.js`
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-forets-france/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`)

## Translations

The integration and its cards follow the language of Home Assistant; the names of the massifs stay as published. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-forets-france/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
