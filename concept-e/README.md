# Concept E: "Boxed right"

Prototype only. Not linked from the live site, not deployed.

**Idea:** the site is a collector's-edition game box, because that is the job: the cover sells
the click, the back of the box closes it, which is what a Steam store page does today.

- Hero: a 3D box with a collage cover cut from four games' art, sticker "22% visit to wishlist".
  Scrolling turns the box over (one scroll-driven clock) and the copy swaps to "The back of the box"
  with the real numbers; the 2% counts up to 22% as the box turns.
- Services: "What's in the box", ten items in a collector's-edition tray, game art in three slots.
- Why us: "System requirements" spec table. Clients: "Trusted by" strip. CTA: yellow price-sticker band.
- 404: "Please insert disc 2" with a spinning disc that morphs into the home box (cross-document view transition).
- Palette: logo blue #075BFF, ink #0D0E13, card stock #F3F4F7, sticker yellow #FFD43B.
- Type: Bowlby One (display), Schibsted Grotesk (body), DM Mono (labels). Self-hosted. Vanilla JS, ~2 KB gzipped.

Run: `npx serve concept-e` (or any static server) and open `/`.

## Art
Official store art from the Steam pages of Enginefall (Red Rover Interactive), World of Tanks: HEAT
(Wargaming), Conan: The Black Pyramid (Games Farm, Grindstone) and Nightholme (Studio Ellipsis), credited
in the footer and on each art slot. Before shipping, confirm usage rights with each publisher and swap in
press-kit masters (the Conan cover slab is upscaled from a 616 px capsule).

## Jury (blind critic from screenshots and measurements; estimate, not affiliated with Awwwards)

| Pass | Design | Usability | Creativity | Content | Critic overall |
|---|---|---|---|---|---|
| 1 | 7.5 | 7.5 | 7.5 | 7.5 | 7.5 |
| 2 | 7.5 | 7.5 | 8 | 7.5 | **7.6** |
| 3 | 7.5 | 7.5 | 7.5 | 7 | 7.45 |

Jury estimate: about 8.6 to 8.7 (critic + 1.1 calibration offset). Every critic read the idea correctly.
Developer areas in pass 3: Semantics 8, Animations 8, Accessibility 8, WPO 9, Responsive 8, Markup 8.
Measured: throttled mobile LCP 1.0 s, CLS 0, 60 fps, 0 axe violations, 0 audit FAIL/WARN.

## Open items
- Needs real material: a short case study behind 2% to 22% (game, problem, what changed), and a proof point
  for each Why us row. Some v1 service sentences read flat to critics ("Media buying is still very much strategy-driven").
- New copy needing approval: "Your game, boxed right", "The back of the box", "The cover sells the click. The
  back closes it. These are ours.", "What's in the box", "Ten things, one team", "System requirements", the
  spec row names, the 404 lines, and the short service labels (taken from v1's micro captions).
- Design leftovers from pass 3: empty band under the hero on tall screens, header tint over the yellow CTA, logo strip balance.
