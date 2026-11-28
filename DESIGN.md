# DESIGN.md — Omer Mohammed Abdelhadi Portfolio

## Direction: "Calm SOC console"
A dark, precise interface that borrows from security-operations dashboards: hairline borders, status dots, monospace labels, a living network map. Restraint over spectacle. One accent colour (cyan) does nearly all the work.

**Dark mode only.** There is no light theme or theme toggle; the page stays dark regardless of the visitor's system setting.

## Tokens
| Token | Value |
|---|---|
| --bg | #0A0F1A |
| --surface | #111827 |
| --surface-2 | #162033 |
| --border | #1F2A3D |
| --text | #E6EDF7 |
| --muted | #8A99B3 |
| --accent | #22D3EE |
| --accent-2 (status only) | #34D399 |
| --warn | #F59E0B |

## Type
- Inter 400/500/600/700: headings and body. Headings tracking -0.02em.
- JetBrains Mono 400/500: eyebrows, tags, section numbers, terminal, stats.
- Scale: h1 clamp(2.6rem, 6vw, 4.75rem) · h2 clamp(1.8rem, 3.5vw, 2.6rem) · h3 1.25rem · body 1.0625rem/1.7 · small 0.875rem · mono label 0.75rem uppercase 0.12em.

## Space and shape
- 4px base; section padding clamp(80px, 12vw, 140px) vertical; container 1180px; gutter 16px → 32px.
- Radius: 14px cards, 10px buttons, 999px pills.
- Elevation by border + glow, not heavy shadows. Hover: border → accent at 40%, glow rgba(accent, .18).

## Components
- Section header: mono number `01 //` + eyebrow, h2, optional lead paragraph.
- Button: primary (accent bg, dark text), ghost (border), icon button (42px square).
- Card: surface, 1px border, 14px radius, 24–32px padding.
- Pill tag: mono 0.75rem, surface-2 bg, border.
- Status chip: pulsing green dot + mono text.
- Terminal card: title bar with 3 dots, mono body, prompt in accent.

## Motion
- Ease: power3.out (enter), power2.inOut (move). Durations 0.4–0.9s; stagger 0.08s.
- Enter: opacity 0 → 1, y 24 → 0, once.
- Only transform/opacity. Everything disabled under prefers-reduced-motion.
