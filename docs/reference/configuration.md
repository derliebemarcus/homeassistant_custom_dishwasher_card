# Configuration

The minimum card configuration is:

```yaml
type: custom:dishwasher-card
device_id: 0123456789abcdef0123456789abcdef
```

Optional keys include `title`, `accent_color`, `show_program`, `show_delay`,
`show_options`, `program_names`, and explicit entity mappings below `entities`.

Device-based discovery is preferred. Explicit entity IDs may be supplied when Home
Connect naming or registry behavior requires an override. Unknown optional entities are
ignored without preventing the card from rendering.

## Salt and rinse aid alerts

The entity keys `salt` and `rinseAid` drive the supply warnings shown directly below the
card title.

Discovery prefers the `*_salt` and `*_rinse_aid` sensors (states `empty`, `nearly_empty`,
`full`) and falls back to the legacy `*_salt_nearly_empty` and `*_rinse_aid_nearly_empty`
event sensors (states `present`, `confirmed`, `off`).

| State | Severity |
| --- | --- |
| `empty` | Critical (red, `--error-color`) |
| `nearly_empty`, `present`, `confirmed` | Warning (yellow, `--warning-color`) |
| Anything else, or a missing entity | No warning |

Warnings are shown regardless of power or operation state and open the sensor's more-info
dialog when selected.

## Entity precedence

With only `entities`, the card uses the given IDs. With `device_id` and `entities`, the card
discovers the device's entities and the explicit IDs override the discovered ones.
