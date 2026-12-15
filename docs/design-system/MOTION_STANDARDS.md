# Motion standards

| Token | Duration | Appropriate use |
|---|---:|---|
| immediate | 80-120ms | press and immediate feedback |
| micro | 120-180ms | small selection and field feedback |
| component | 180-250ms | component state transition |
| panel | 250-350ms | drawer/context panel |
| spatial | 350-500ms | map focus or object relationship |

Animate transform and opacity before layout properties. Motion must communicate selection, state, spatial relation, loading transition, or panel expansion; it must not fabricate progress, delay inputs, blink status, or imply unmeasured vehicle movement. Respect `prefers-reduced-motion` and an application override: substitute an immediate or brief opacity change, preserve state visibility, and allow playback to pause.
