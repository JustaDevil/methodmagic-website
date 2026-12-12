# Concept C: "Level up"

Prototype only. Not linked from the live site, not deployed.

**Idea:** every number on the page is a stat that levels up. The site reads like a game
scoreboard: a hero HUD card whose segmented meter climbs from 2% to 22% (one segment per
percentage point, the number widening on Anybody's width axis as it rises), a "High scores"
table, services as patch-note rows, China as creator waves timed to campaign beats, and a 404
that converts at 0%.

- Palette: white, ink #0B0B0F, logo blue #075BFF, logo-slash magenta #F000FF (black text only).
- Type: Anybody (variable width 50 to 150, self-hosted) for display and body, Martian Mono for data.
- Motion verb: snap like an arcade button. Stepped reveals, buttons press into their hard shadow,
  the meter keeps a slow scanner running at rest, scroll progress is a segmented XP bar.
- No libraries. ~2 KB of JS gzipped. Cross-document View Transition morphs the 404's 0% into the hero's 22%.

Run: `npx serve concept-c` (or any static server) and open `/`.

## Jury (blind critic from screenshots and measurements; estimate, not affiliated with Awwwards)

| Pass | Design | Usability | Creativity | Content | Critic overall |
|---|---|---|---|---|---|
| 1 | 7.5 | 7 | 7 | 7 | 7.2 |
| 2 | 7 | 8 | 7 | 7 | 7.3 |
| 3 | 7.5 | 8 | 7.5 | 7 | **7.6** |

Jury estimate for pass 3: about 8.7 (critic + 1.1 calibration offset). Developer areas in pass 3:
Semantics 8, Animations 8, Accessibility 8, WPO 7, Responsive 8, Markup 8.
Measured: throttled mobile LCP 2.0 s, CLS 0, 60 fps, 0 axe violations, 0 audit FAIL/WARN.

## Open items (need real material from the team)

- Name the game and timeframe behind the 2% to 22% result, and add one real case study.
- Give each "Why us" card a real proof point (launch count, tool name, titles shipped).
- Label the China chart's units (the wave shape is illustrative, not data).
- Phone intro still settles at about 4.3 s on a throttled phone; shorten it.
