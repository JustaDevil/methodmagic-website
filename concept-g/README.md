# Concept G: "The funnel"

Prototype only. Not linked from the live site, not deployed.

**Idea:** the site is the Steam funnel a game's players fall through: See, Visit, Wishlist, Buy, Review.
Players are dots. Without a plan, every step leaks them. Each service section is pinned to the step it
fixes, and as you scroll, that step of the funnel widens and its real number shows. The goal is to say what
METHOD//MAGIC does, and for whom, in the first few seconds: "More people see your game. More of them buy it."

- Hero: headline, the v1 positioning line, booking CTA and a live funnel that alternates "without a plan" and
  "with METHOD//MAGIC" (the without widths stay as dashed outlines, so the gain shows in a still).
- How it works: the 10 v1 services grouped by the funnel step they move, each with its v1 proof number.
  Desktop: the funnel is pinned on the right. Phone: it turns horizontal and pins under the header.
- Games (Enginefall, HEAT, Black Pyramid, Nightholme capsules; Pathfinder key art next to the #1 Top Seller line),
  clients, Why us (v1 copy), dark CTA "Show us where your funnel leaks.", designed 404 ("Zero players made it to this page").
- Palette: cool white #F4F5F7, ink #0A0B0F, logo blue #075BFF only. Type: Host Grotesk + Spline Sans Mono (self-hosted).
- Vanilla JS, about 4 KB gzipped, one rAF loop that pauses off screen. Reduced motion: static "with" funnel, no loop.

Run: any static server on `concept-g/` (for example `npx serve concept-g`).

## Jury (blind critic from screenshots and measurements; estimate, not affiliated with Awwwards)

Every critic was first shown only the hero (desktop and phone) and asked what the company does and for whom.
All three answered correctly with high confidence ("Steam marketing and publishing for PC and console studios").

| Pass | Design | Usability | Creativity | Content | Critic overall |
|---|---|---|---|---|---|
| 1 | 7 | 7 | 7 | 7 | 7.0 |
| 2 | 7 | 7 | 7 | 7 | 7.0 |
| 3 | 7 | 7 | 7.5 | 7 | **7.1** |

Jury estimate for pass 3: about 8.2 (critic + 1.1). Developer areas: Semantics 7, Animations 7, Accessibility 8,
WPO 9, Responsive 7, Markup 7. Measured: throttled mobile LCP 0.6 s, CLS 0, 60 fps, 0 axe violations, 0 audit FAIL/WARN.

## New copy that needs approval

Headline, step titles and ledes, "Show us where your funnel leaks." and the 404 lines are new. Service bodies,
stats, Why us and legal text come from v1 (lightly trimmed; "$1–1.5" written as "$1 to $1.5").

## Open items (need real material)

- Per-game result lines (which step we moved, and by how much) for the four games; one short case study.
- Proof points for Why us (launch count, tool names, team size).
- The funnel widths are illustrative and labeled so; real funnel data from one client would make it a true chart.
