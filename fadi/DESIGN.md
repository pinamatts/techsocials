# FADi sample site: design notes

Second pass on 2026-12-07, after Matt sent a Threads post listing five "unslop" tools. The idea behind all of them is the same: look at real references before styling.

## What each tool is, and what was used
| Tool | What it is | Used here? |
|---|---|---|
| Impeccable (impeccable.style) | Design skill, installed in `~/.claude/skills/impeccable` | Yes: craft floor and critique method |
| Taste Skill | Anti-slop skill, installed in `~/.claude/skills/taste-skill` | Yes: layout rules and the AI-tells list |
| ThinkUI (thinkui.xyz) | Paid MCP server of real UI references. $7.99 a month, or 12 free calls | No: needs Matt's account |
| Uizze (uizze.com) | Paid UI reference library for agents | No: needs Matt's account |
| Outclass (outclass.design) | AI designer for mobile app screens, exports to Figma | No: it is for apps, not websites |

## Reference measured (2026-12-07, 1400 px wide, headless Chrome)
| Site | Why | What it does |
|---|---|---|
| mastec.com | Category leader in telecom and infrastructure contracting | Figtree only. Hero headline 90 px, weight 700, line-height 0.8. White body, one saturated accent (orange #FF5B24) with navy #00284E and blue #0057B8. Body copy 18 px. |
| dycomind.com | Closest US peer (telecom contractor) | Blocked automated reading (403). Not measured. |

## Decisions
- **Type:** Archivo (width 108) for headlines at weight 800 with line-height 1; Public Sans for text. One family for display, as MasTec does.
- **Colour:** white page, FADi logo blue `#0030c8` as the single accent, tint `#eef2fb`. Navy `#081238` appears once, on the scope request, as the one deliberate colour switch.
- **Hero:** the drone photo is left clean so the people spelling "FADi" read; the headline sits under it in two lines; subtext is 20 words; both buttons are inside the first screen (bottom edge at 808 px of 900).
- **Field log:** photos keep their real proportions in a masonry, so GPS stamps are not cropped.
- **Removed on this pass:** the caption pill laid over the hero photo, the dark map section (theme flip), the forced 4:5 crop on field photos, the 3-line hero headline, most middle dots.
- **Kept on purpose:** numbered service stages (the order is the information), hairlines on short lists.

## Not done
- No real-reference search through ThinkUI or Uizze.
- Icons are hand-drawn inline SVG in one stroke weight. Taste Skill prefers an icon library; Impeccable accepts authored SVG.
