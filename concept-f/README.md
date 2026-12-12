# Concept F: "The launch plan"

Prototype only. Not linked from the live site, not deployed.

**Idea:** say what METHOD//MAGIC does in the first second, then show how. The hero headline is the
job ("We get games wishlisted, launched and sold") next to a wishlist curve from build to launch
with four real results pinned where they happen. The signature section is the operating plan
itself: a pinned Gantt chart of the ten v1 services across seven campaign phases, swept by a
playhead as you scroll, with a caption for what happens in each phase.

- Ground: white graph paper; ink #0a0b14; logo blue #075bff as the full-bleed plan field and the
  curve; logo magenta #f000ff only for the live point (curve end, playhead).
- Type: Funnel Display (headlines, figures), Funnel Sans (text), IBM Plex Mono (chart labels).
- Motion verb: plot like a pen. The hero curve draws itself and the results appear as the line
  reaches them; a magenta pulse keeps running along the curve at rest. The plan playhead fills
  each service bar as it passes. Buttons flood with blue from the left like a line being drawn.
- Vanilla JS, one requestAnimationFrame clock, no libraries. Reduced motion: no pin, every phase
  caption listed, bars full.
- All copy, services, numbers and clients come from the v1 site. The hero curve is labeled as
  illustrative; nothing was invented. Game capsules are from each game's Steam page.

Build: `python3 concept-f/build.py` (writes index.html from template.html and the data in build.py).
Run: any static server in `concept-f/`, open `/`.

Jury passes and open items: [JURY.md](JURY.md).
