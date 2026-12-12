# Home Connect Dishwasher Card

A standalone Home Assistant dashboard card for [Home Connect](https://www.home-assistant.io/integrations/home_connect/) dishwashers.

<picture>
  <img src="docs/images/card-preview.png" height="600" alt="Dishwasher card preview" />
</picture>

## Features

- Automatic Home Connect entity discovery from a Home Assistant `device_id`
- Operation state, programme, progress, finish time, connectivity, remote-start and door status
- Programme selection, start-delay presets and dishwasher options
- Power-on and confirmed programme-stop actions
- Salt and rinse aid warnings (yellow when nearly empty, red when empty)
- Responsive layout with reduced-motion support
- German, English and Danish labels
- No frontend-card dependencies

## Compatibility

The supported minimum is **Home Assistant 2026.6.0 or newer**. The card has been tested with a **Siemens iQ300 dishwasher** using the Home Connect integration. It should also work with other Home Connect dishwashers that expose the corresponding standard entities. Available controls and status fields depend on the capabilities and enabled entities of the individual appliance.

## Installation

### HACS

1. Open HACS.
2. Add this repository as a custom repository with category **Dashboard**.
3. Install **Home Connect Dishwasher Card**.
4. Reload the browser.

HACS installs the resource as:

```text
/hacsfiles/homeassistant_custom_dishwasher_card/homeassistant_custom_dishwasher_card.js
```

### Manual

Copy `dist/homeassistant_custom_dishwasher_card.js` to Home Assistant and register it as a JavaScript module.

## Configuration

```yaml
type: custom:dishwasher-card
device_id: 0123456789abcdef0123456789abcdef
title: Geschirrspüler
```

The card discovers the Home Connect entities attached to the device. Entity IDs can also be supplied explicitly:

```yaml
type: custom:dishwasher-card
title: Geschirrspüler
entities:
  operation: sensor.geschirrspuler_operation_state
  progress: sensor.geschirrspuler_program_progress
  finish: sensor.geschirrspuler_program_finish_time
  selectedProgram: select.geschirrspuler_selected_program
  door: sensor.geschirrspuler_door
  connectivity: binary_sensor.geschirrspuler_connectivity
  salt: sensor.geschirrspuler_salt
  rinseAid: sensor.geschirrspuler_rinse_aid
```

When both `device_id` and `entities` are set, the card discovers the device's entities and
the explicit entity IDs take precedence.

### Salt and rinse aid warnings

The card shows warnings directly below the title, independent of the dishwasher's power or
operation state. Selecting a warning opens the sensor's more-info dialog.

| Sensor state | Warning |
| --- | --- |
| `nearly_empty` | Yellow: refill soon |
| `empty` | Red: refill now |
| `present`, `confirmed` (legacy `*_nearly_empty` sensors) | Yellow: refill soon |
| `full`, `off`, `unknown`, `unavailable`, or no sensor | None |

Discovery looks for `sensor.*_salt` and `sensor.*_rinse_aid` first and falls back to the
legacy `sensor.*_salt_nearly_empty` and `sensor.*_rinse_aid_nearly_empty` sensors:

```yaml
type: custom:dishwasher-card
device_id: 0123456789abcdef0123456789abcdef
entities:
  salt: sensor.siemens_dishwasher_salt
  rinseAid: sensor.siemens_dishwasher_rinse_aid
```

Optional settings:

```yaml
type: custom:dishwasher-card
device_id: 0123456789abcdef0123456789abcdef
accent_color: var(--primary-color)
show_program: true
show_delay: true
show_options: true
program_names:
  dishcare_dishwasher_program_auto_2: Auto
```

## Requirements

- Home Assistant 2026.6.0 or newer
- The [Home Connect](https://www.home-assistant.io/integrations/home_connect/) integration configured
- The relevant entities enabled in the entity registry

## Development

```bash
npm ci
npm test
npm run build
```

`npm run build` validates the source and writes the HACS distribution file.

Detailed development, architecture, compatibility, and operational guidance is available
in [docs/index.md](docs/index.md).

## Release process

1. Merge releasable Conventional Commits into `main`.
2. Release Please creates or updates the release pull request and keeps all version sources aligned.
3. Merge the release pull request after Jenkins, HACS and Dependency Review are green.
4. The resulting version tag publishes `dist/homeassistant_custom_dishwasher_card.js` as the GitHub release asset.

## Support

Use GitHub Issues for bug reports and feature requests. Security issues should follow [SECURITY.md](SECURITY.md).

## License

MIT
