# Circuit Path design system

The single source of truth for how Circuit Path looks, built the atomic way: tokens, then
atoms, molecules, organisms, templates and pages. The structure follows IBM Carbon (tokens
named by role, one spacing scale, one type scale, components listed with their states); the
look is Circuit Path's own: dark navy, one sky-blue accent, phone first. Code:
`learn/css/app.css`, tokens in its `:root`. The `ux-designer` and `visual-designer` agents
in `.claude/agents/` work from this file; change it whenever a token or component changes.

## Tokens

### Colour

| Token | Value | Role | Contrast |
|---|---|---|---|
| `--bg` | `#0f172a` | page background | |
| `--card` | `#1e293b` | surfaces: step card, tile, option, banner | |
| `--border` | `#334155` | hairlines and outlines | 1.4:1 on card |
| `--text` | `#f8fafc` | body text | 17:1 on bg |
| `--muted` | `#94a3b8` | secondary text, labels | 7.0:1 on bg, 5.7:1 on card |
| `--accent` | `#38bdf8` | the one action colour: primary button, selection, sim traces | 8.3:1 on bg |
| `--accent-strong` | `#0ea5e9` | pressed primary, logic pad on | |
| `--right` | `#22c55e` | correct, progress | 6.4:1 on card |
| `--wrong` | `#ef4444` | incorrect | 3.9:1 on card |
| `--amber` | `#f59e0b` | sim highlight, warnings | 6.8:1 on card |
| `--wire` | `#94a3b8` | schematic wires | |

Text on the primary button is `#082f49` (6.5:1 on `--accent`). Scene tones (`s-accent`,
`s-right`, `s-amber`, `s-wrong`, `s-muted`, `s-ink`) map to these tokens; fills are 25 %.

### Type

The system-ui font stack. Scale in rem: **0.8** caption · **0.9** label, small text ·
**1** body · **1.15** step and card titles · **1.6** screen titles. Weight carries
hierarchy before colour does.

### Space

A 4 px base, used as **4 · 8 · 12 · 16 · 24 · 32**.

### Shape

Radius **8** small controls · **12** inputs, options, banners · **14** (`--radius`) cards
and tiles · **999** pills, progress bars, slider tracks.

### Motion

150 ms for state changes (toggle, selection), 300 ms for progress, ease-out. Everything
stops under `prefers-reduced-motion` (already in `app.css`).

### Layout

Phone first from 320 px. Footer action bar `--footer-h` 76 px. Tiles widen at 520 px;
the program view splits at 560 px; the wide layout starts at 700 px.

## Atoms

| Atom | Class | States and rules |
|---|---|---|
| Button | `.btn` `.btn-primary` `.btn-ghost` `.btn-danger` | default, pressed, disabled; ≥ 44 px tall; one primary per screen |
| Option | `.option` | default, selected, right, wrong; full width |
| Slider | `.control input[type=range]` | label and value in `.control-head` |
| Toggle | `.toggle` `.toggle-track` | off, on; 44 × 26 track |
| Logic pad | `.logic .lg-pad` | off, on (`.on`) |
| Readout | `.readout` | label = value |
| Answer input | `.answer-input` | unit shown beside it |
| Progress bar | `.progress` `.progress-bar` | fills with `--right` |
| Subject icon | `.tile-icon` `.subject-icon` | stroked SVG, 24-unit viewBox, 1.8 stroke, `--accent` |
| Lesson marker | `.lesson-icon` | 30 px circle: default, done (`--right`), next (`--accent`) |

## Molecules

Control (label + slider + value) · readout row (`.readouts`) · answer row (`.answer-row`) ·
option list (`.options`) · banner (`.banner`: title, text, actions) · subject tile
(`.tile`: icon, title, count, bar) · lesson link (`.lesson`).

## Organisms

Step card (`.step-text`, `.sim-figure`, `.controls`, `.readouts`) · topbar (close and
progress) · footer action bar (`.footer`) · tile grid (`.level-title`, `.tiles`) · unit
card (`.unit-card`, `.lessons`) · program view (`.program`) · end summary (`.end-stats`,
`.end-sources`).

## Templates and pages

Home `#home` · subject `#subject-<id>` · lesson player `#lesson-<id>` · practice
`#practice-<unitId>` · end screen (after the last step).

## Known gaps

- `--wrong` on `--card` is 3.9:1: enough for icons and large text, short of 4.5:1 for
  small text.
- `--border` on `--card` is 1.4:1: where an outline is the only sign a control can be
  tapped, it needs 3:1.
- `.py-status .btn` is 40 px tall, under the 44 px target.
- `app.css` still has off-scale values (font sizes 0.85, 0.95, 1.1, 1.2 rem and px sizes;
  gaps of 10 and 14 px; radii of 4, 6, 10 and 13 px). Fold them onto the scales when a
  rule is touched.
