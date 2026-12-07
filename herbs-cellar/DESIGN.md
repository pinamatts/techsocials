# Herbs & Cellar sample site: design notes

Second pass on 2026-12-07 (see `sites/fadi/DESIGN.md` for the five tools and which could be used).

## References measured (2026-12-07, 1400 px wide, headless Chrome)
| Site | Why | What it does |
|---|---|---|
| elevenmadisonpark.com | Fine-dining benchmark | White page, EB Garamond 16 px text with +0.42 px tracking, navigation in a light (300) sans, uppercase, about 17.7 px. Very few elements. |
| toyoeatery.com | Top Manila restaurant | Black page. Hours, address and one "Reservations" link. System font, 14.4 px, weight 300. |

The lesson from both: premium restaurants say less, in lighter weights, on one background.

## Decisions
- **One theme.** The page is dark throughout (`#0e1410`, with `#141c16` and `#1a241c` as tints). The cream menu and review sections of the first build are gone. The booking ticket stays a bone-coloured card because it is an object, not a section.
- **Type:** Bodoni Moda for display (the logo and the gold sign are serif capitals), never under 21 px; Hanken Grotesk for text. Navigation and chips dropped from weight 600 to 500, buttons to 600.
- **Colour:** gold `#e3b04b` from the wine-wall light is the only accent; sage `#93a377` from the chairs marks vegetarian dishes and the seating sketch.
- **Headlines:** the italic gold second half is used once, on the hero line. It was on all eight headings before, which read as a template.
- **Hero:** two-line headline (74 px), 20-word subtext, caption under the photo instead of a pill on it.
- **Reviews:** one lead quote with two smaller ones beside it, instead of three equal columns.
- **Story:** text first, pictures second, so two image-left sections no longer follow each other.

## Not done
- The menu photo grid is still eight equal tiles. A menu is a list, and the count changes with every filter, so a fixed bento would leave gaps.
- Guest photos are phone shots from Google Maps. Their own photographer's pictures would lift the page more than any styling.
