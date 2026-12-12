# Concept D: "The Capsule"

Prototype only. Not linked from the live site, not deployed.

**Idea:** a player gives a Steam capsule about a second. The hero shows a real store capsule;
scrolling opens it into the game's world, with the 2% to 22% visit-to-wishlist result on top.
Below, each of the four games the team worked on opens out of its own capsule the same way:
Enginefall, World of Tanks: HEAT, Nightholme and Conan: The Black Pyramid.

- Art-led: all imagery is official key art, capsules and screenshots from each game's Steam page,
  credited in the footer. Each world sets the page accent (amber, ice blue, toxic green, blood red);
  buttons are cream and flood with the current world's color on hover.
- Type: Mona Sans (variable width 75 to 125, self-hosted), one family for everything.
- Motion verb: open like an aperture. One requestAnimationFrame clock drives the hero aperture
  (clip-path inset from the capsule rect to full bleed) and each world's pinned capsule door.
  Hero capsule tabs let the reader pick the world; a light glint crosses the capsule at rest.
  Cross-document View Transition opens the next page out of a capsule-sized window.
- No libraries, about 3 KB of JS gzipped. Reduced motion: no pins, everything visible.

Run: `npx serve concept-d` (or any static server) and open `/`.

## Jury (blind critics from screenshots and measurements; estimate, not affiliated with Awwwards)

Two fresh critics per pass (Ilya's `jury` and `awwwards` rubrics), never shown earlier scores.

| Pass | What changed | Jury critic | Awwwards critic |
|---|---|---|---|
| 1 | First build | 7.0 | 7.0 |
| 2 | 22% shown at rest, page transition, hovers, phone hero order | 7.0 | 7.0 |
| 3 | Cream CTAs flood in world tint, no auto-advance, stats grid closed | 7.0 | 7.0 |
| 4 | Every world opens from its own capsule | 7.0 | 7.0 |
| 5 | Capsule door labels, caption contrast, 404 nav | 7.0 | not run |

Every category landed at 7 on every pass (Design, Usability, Creativity, Content); developer
areas 7 to 8. Jury estimate: about 8.1 (critic + 1.1 calibration offset).
Measured on pass 5: throttled mobile LCP 1.1 s, CLS 0.002, 60 fps, 0 axe violations,
0 audit FAIL/WARN, no overflow, hero settles in 2.3 s.

## Open items (what the critics kept asking for)

- Real case material per game: what the team did and one result number each. The critics read the
  worlds as game blurbs, which caps Content and Creativity at 7. Nothing was invented here.
- Which game the 2% to 22% page rebuild was for.
- Higher-resolution key art from the press kits: Steam library heroes are 1920 x 620, so they
  upscale on big and portrait screens. Conan: The Black Pyramid has no library hero on Steam yet,
  so its world uses gameplay screenshots.
- Pinned capsule stages read as empty black in mid-scroll stills; shorten pins on phones further.
- Copy rule kept from v1: "$1–1.5" and "$5–7" became "$1 to $1.5" and "$5 to $7" (no dashes).
