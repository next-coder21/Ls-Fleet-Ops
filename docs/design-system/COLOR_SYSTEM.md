# Color system

## Canonical palette

| Token | Hex | Purpose |
|---|---|---|
| `foundation.titanium` | `#EEEDE9` | application canvas |
| `foundation.ceramic` | `#FAFAF7` | primary surface |
| `foundation.silver` | `#DDDFDA` | secondary/recessed surface |
| `foundation.carbon` | `#20231F` | primary text |
| `foundation.mineral` | `#747970` | supporting detail |
| `foundation.graphite` | `#303530` | dark foundation |
| `chroma.volt` | `#B6FF38` | selection and motion |
| `chroma.pink` | `#FF429E` | intelligence origin |
| `chroma.red` | `#FF473D` | critical/safety state |
| `chroma.blue` | `#6681FF` | routes/connectivity |
| `chroma.cyan` | `#55E7D6` | energy/telemetry |
| `chroma.amber` | `#FFC857` | warning/planning |

## Token architecture

Define canonical palette values once, derive perceptually balanced OKLCH tonal scales (`50` through `950`), then map components only to semantic tokens: canvas, surface, raised, recessed, overlay, interactive, text primary/secondary/muted/inverse, border, divider, focus, selection, disabled, shadow, map, and chart.

Canonical hex values remain unchanged. All derived scales must be display-gamut safe and contrast-tested. Aim for roughly 75% quiet surfaces, 15% structural contrast, and 10% meaningful signals; never treat a signature color as a default background.

## Themes and semantics

Titanium Light uses warm titanium canvas, ceramic surfaces, carbon text, and restrained signals. Carbon Dark uses layered graphite surfaces, soft neutral text, and no pure-black default canvas. Respect system preference, persist an explicit user choice, and prevent theme flash.

Operational status always has text/icon support: Available emerald, Moving Volt, Dispatched/In Transit Blue, Idle/Parked Mineral, Maintenance Due Amber, Under Maintenance orange, Breakdown/Critical Red, Scheduled violet, Offline Graphite, Intelligence Pink, Energy Cyan. Intelligence origin never replaces severity color.
