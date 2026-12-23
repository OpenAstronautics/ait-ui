# AIT UI Architecture

- **Layer:** UI (shared interface library)
- **Package:** `@ait/ait-ui`
- **Repository:** `https://github.com/OpenAstronautics/ait-ui`
- **License:** Apache-2.0
- **AIT-4L standard commit:** `26a4ace93a57af8e35d4872b6b0fd541b0fd33d2` ([AIT-4L v0.3.0](https://github.com/OpenAstronautics/AITSoftwareCollection/blob/26a4ace93a57af8e35d4872b6b0fd541b0fd33d2/standards/FOUR-LAYER-APPLICATION-ARCHITECTURE.md))

## Source mapping

| Path | Responsibility |
| --- | --- |
| `src/appearance.ts`, `src/styles.css`, `src/desktop.css` | Semantic light/dark/system and desktop skin tokens, density scales, and appearance storage helpers. |
| `src/workbench.tsx`, `src/panels.tsx`, `src/commands.tsx`, `src/data-grid.tsx` | Domain-neutral workbench layout, collapsible panels, accessible command/menu bars, and bounded tables. |
| `src/desktop.tsx` | Frameless desktop shell, detached tool-window title bar, window controls, about panel, and theme picker. |
| `gallery/` | Synthetic bilingual component gallery for interactive and browser smoke verification. |
| `test/components.test.mjs` | Deterministic unit suite covering markup, settings fallback, accessibility, and desktop chrome. |

## Dependency boundaries

- Allowed runtime peer dependency: React 19 (`react: ^19.0.0`).
- Forbidden imports: product modules, `@ait/ait-sdk`, Tauri APIs, or OS-specific host calls.
