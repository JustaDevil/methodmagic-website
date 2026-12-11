# Concept B: "The Trailer"

A design variation for the METHOD//MAGIC site, not shipped. Plain HTML, CSS and JS, no libraries.

**Idea.** The agency that cuts launch trailers presents itself as one: a letterbox opens on the key art,
a timecode in the nav runs with scroll as a playhead, results play as full-screen title cards, services
are a shot list, China is a hard cut to paper, the end card asks for the meeting, the 404 is "cut from
the final edit".

- Display: Big Shoulders Display 700/900. Body: Geist. Timecode and captions: Geist Mono.
- Palette: ground #0a0908, ink #efe9df, cut red #ff3d2e, curtain #000 (letterbox only), paper #efe9df for China.
- Motion verb: cut. Clip-path wipes, never fades. Idle: slow push-in on the key art and film grain.
- Reduced motion: no grain, no scrub, title cards become a stacked list.

Copy is the live site's, lightly edited. New lines needing approval: "What we do" subline ("Every service a
publisher runs, done by one team that answers for the result."), "Why studios hire us", the four China beats
(Announce, Playtest, Demo, Launch), and the 404 copy.

## Jury (blind critic, evidence only, three passes)

| Pass | Design | Usability | Creativity | Content | Overall |
|---|---|---|---|---|---|
| 1 | 7 | 7 | 7 | 7 | 7.0 |
| 2 | 7 | 7 | 7 | 7 | 7.0 |
| 3 | 7 | 7 | 7 | 7 | 7.0 |

Developer areas, pass 3: Semantics 7, Animations 7, Accessibility 8, WPO 7, Responsive 7, Markup 7.
Measured: 0 audit FAILs, 0 axe violations, mobile LCP 1.9 s, mobile CLS 0, no overflow, skip link first,
every focus stop visible, no primary target without a hover change. Hallmark sloplint: 0 FAIL.

Jury estimate: about 8.1 (critic + 1.1, per the jury skill's calibration on two recent Sites of the Day).
Not affiliated with Awwwards.

Top remaining fixes: carry the trailer idea into the services rows (shot numbers, in and out timecodes);
a short case note under 2% to 22% and #1 Pathfinder (needs real details from the team); self-hosted woff2 fonts.
