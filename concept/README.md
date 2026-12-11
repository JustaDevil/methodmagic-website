# Concept: "The Split"

A prototype of a different design direction for methodmagic.is. **Not shipped**: it lives only on this branch, in `concept/`, and does not touch the live site (`index.html`, `styles.css`, `script.js` are unchanged).

Open locally: from the repo root run `python3 -m http.server` and visit `/concept/`.

## The idea

The brand name is the concept. The page itself is the **method**: warm paper, ink, hairline rules, a blueprint grid, mono annotations, numbers set as a ledger. The **magic** is what the work reveals: a cursor lens in the hero opens a window onto night (the v1 site) and fills the type with game key art. Serif italics carry the "magic" voice everywhere else; one electric blue (logo blue `#075BFF`) carries action.

- Type: Archivo (variable width, wide for METHOD, condensed for numbers), Instrument Serif italic (magic), JetBrains Mono (method annotations).
- Color: paper `#EDEBE4`, ink `#0D0D11`, logo blue `#075BFF`; service hues from v1 (Plan blue, Steam teal, Reach amber, China coral).
- Logo: the real mark. `logo-ink.svg` is the same file with the white METHOD gradient set to ink for the paper background; the `//` and `magic` gradients are untouched.
- No libraries (v1 loads three.js, GSAP, ScrollTrigger and Lenis). About 4 KB of vanilla JS.

## Structure

1. Hero: "Method is the magic." with the lens; CTA and client proof above the fold.
2. The numbers: 2% to 22% as the feature with a bar chart, then a 5-row ledger (rows invert to ink on hover, art turns from grayscale to color).
3. What we do: the 10 services as an index on night, grouped Plan/Steam/Reach/China; each line opens (native `<details>`) to the v1 copy and its v1 diagram.
4. China market entrance: a spotlight, since it is a core offer.
5. Why us: five claims on full-bleed blue.
6. Trusted by, Let's talk, footer with the legal entity.

## Jury

The real jury runs (Ilya's `jury` skill, blind critic) are in `jury/scorecard.md` (run 2) and `jury/scorecard-1.md` (run 1). Fonts are now self-hosted (`fonts/`, woff2, Latin subset), there is a designed `404.html`, OG/Twitter/JSON-LD meta and an `og.jpg`.

## Earlier self-score (superseded)

Weights: Design 40%, Usability 30%, Creativity 20%, Content 10%.

| Round | Design | Usability | Creativity | Content | Weighted |
|---|---|---|---|---|---|
| 1 (first build) | 7.5 | 7.5 | 7.0 | 7.5 | 7.4 |
| 2 (after critique) | 8.2 | 8.0 | 7.8 | 7.6 | 8.0 |

Round 1 critique and what changed:
- The lens revealed only letters over empty paper, so it read as a mask demo. Now the lens opens onto night plus dimmed key art, so it reads as a window into "magic" (and into the v1 site).
- The lens could swallow the CTA row; it is now clamped to the title band and hides when the pointer moves to the buttons.
- The outlined 中国 glyphs rendered as busy overlapping contours. Now a quiet fill.
- The opened service repeated the 2% to 22% chart right after the feature; the default open line is now 01.
- Open service titles wrapped at 118% width; now 112% with balanced wrapping.
- Mobile: METHOD was too small, the lens ran off screen, the chart was too tall. Fixed.
- Tightened the dead space between hero and numbers and between services and China.

What a jury would still mark down (next steps if this direction is picked):
- No case study or work showcase; Content stays capped until there is one real story with images.
- Motion is restrained (no page intro, no transitions between sections). Fine for usability, light for SOTD.
- Fonts load from Google, which is blocked in mainland China. Self-host before launch (the v1 critique flagged the same).
- The 中国 glyphs depend on the visitor's system CJK font; ship an SVG for consistency.
- No OG image, no Lighthouse run yet.

## New copy to approve

Everything else is v1 copy. These lines are new:
- Hero headline: "Method is the magic."
- Hero line: "We look at your game, your Steam page and your timeline, then tell you what we would do first." (moved up from the contact section)
- "China market entrance" renamed "China market entry"; "almost consistently" changed to "usually"; "We do the work ourselves initially" changed to "We start by doing the work ourselves" (edits to v1 copy)
- 404: "Lost the magic." / "This page isn't here. The method still is."
- Section notes: "Six results from real campaigns. No scroll-jacking required." and "Ten services, one team accountable for the commercial outcome. Open any line."
- Contact: "We look at your game, your Steam page and your timeline, then tell you what we would do first."
- Hero annotations (decorative): "fig.01 / visit → wishlist", "N 38.68° / W 9.33°" (Carcavelos), "cpw $1.00–1.50", "beat 04 / next fest".
