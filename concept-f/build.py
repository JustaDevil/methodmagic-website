#!/usr/bin/env python3
"""Builds concept-f/index.html from the data below (copy taken from the v1 site).
Run: python3 concept-f/build.py"""
import html, pathlib

ROOT = pathlib.Path(__file__).parent
BOOK = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ3-eZpYIkR-X7z-ooDVgRkVobaj-2zDnuNMc5VGC1BmMYOi6sxs30YmFQ1djdeyZneao4YHxhDH"

PHASES = [
    ("Evaluate", "Eval", "We read the docs, play the build and compare it against the games it will actually compete with. Positioning, audience fit and launch strategy start here."),
    ("Plan", "Plan", "One operating plan: positioning, beat calendar, asset needs, budget, owners and KPIs. Every milestone gets a job to do."),
    ("Store page", "Page", "Capsules, tags, copy, screenshots and page flow get rebuilt, then tested against wishlist behavior. Our best page went from 2% to 22% visit to wishlist."),
    ("Announce", "Ann.", "Trailer, cutdowns and the first creator wave land on one beat. Paid UA starts building cohorts at $1 to $1.5 per wishlist in top markets."),
    ("Demos, Next Fest", "Fest", "Every playtest, demo and festival is timed, submitted and backed with creators and paid traffic. The cohorts we built get retargeted, not bought again."),
    ("Launch", "Launch", "Submission timing, escalation paths, creator waves in the West and on Bilibili and Douyin, all aimed at one date."),
    ("Live", "Live", "After launch we keep reading the funnel from visit to wishlist to purchase, and act on what is actually moving it."),
]

# name, first phase, last phase, description (v1 copy, lightly edited: no dashes)
SERVICES = [
    ("Product evaluation", 0, 1, "We do the work ourselves first: read the docs, play the build and compare it against the actual competing titles. That gives us the basis for positioning, audience fit and launch strategy. We know what works for players."),
    ("Go-to-market planning", 1, 6, "We turn the campaign into one operating plan: positioning, beat calendar, asset needs, budget, owners and KPIs. Every major milestone has a job to do. We know which events work best, how to get there, and how to support them with creator campaigns and paid traffic."),
    ("Steam page conversion", 2, 6, "Steam is almost always the first conversion problem. We rebuild the capsule set, tags, copy, screenshots and page flow, then test the changes against wishlist behavior. We've taken pages from the low single digits up to 22% conversion when the product, the traffic and the offer are aligned."),
    ("Performance marketing", 3, 6, "Media buying is still strategy driven. We set the targets, run the logic and measure results daily, with brand-consistent creative. On strong-fit campaigns we get $1 to $1.5 per wishlist in top markets, and build cohorts we retarget through playtests, demos, festivals and launch."),
    ("Asset production", 2, 5, "Trailers, cutdowns, B-roll, shorts and social assets come from a fast internal loop. For hero trailers, 3D key art and specialist work we bring in the right external partners, write the briefs, negotiate the budgets and get production moving."),
    ("Creator strategy", 3, 6, "Creator selection, briefs, outreach, pricing, delivery and reporting. Our campaigns typically run around $5 to $7 CPM, where direct deals often land at $80 to $90."),
    ("Steam ops", 2, 6, "We run the whole Steam operating cycle, from page updates to playtests, demos, Next Fest, themed festivals, submission timing and launch. We know where to escalate when timing is critical and where the risks usually are."),
    ("Steam intelligence", 0, 6, "Our Steam know-how comes from dozens of real campaigns. We know how traffic behaves, where conversion is weak, which store parameters matter and which changes actually move the funnel."),
    ("China market entrance", 3, 6, "Native language execution, cultural adaptation and Bilibili and Douyin creator waves timed to your campaign beats. The plan starts with how players in China discover games."),
    ("The full stack", 1, 6, "Localization, PR, regional strategy, partner coordination and launch support. One team is accountable for the commercial outcome, so decisions are quick and nothing falls between vendors."),
]

WHY = [
    ("Decades of experience", "AAA to indie. Hands-on, practical experience."),
    ("Data driven", "We know what good KPIs look like, and every decision follows the numbers."),
    ("Built for today", "Platforms and trends change. We change faster."),
    ("A technology company", "We build the proprietary tools we work with."),
    ("Always launching", "We launch new games all the time, so we know today's market first hand."),
]

GAMES = [
    ("ef", "Enginefall", "Session-based survival aboard your own train.", "https://store.steampowered.com/app/2437390/Enginefall/"),
    ("heat", "World of Tanks: HEAT", "Hero-driven tank action.", "https://store.steampowered.com/app/2100280/World_of_Tanks_HEAT/"),
    ("nh", "Nightholme", "Twelve-player extraction horror.", "https://store.steampowered.com/app/4108680/Nightholme/"),
    ("cbp", "Conan: The Black Pyramid", "Roguelite action RPG, solo or co-op.", "https://store.steampowered.com/app/5367670/Conan_The_Black_Pyramid/"),
]

e = html.escape
N = len(PHASES)


def span_style(a, b):
    return f"--a:{a};--b:{b + 1}"


phase_heads = "".join(
    f'<li class="ph" data-i="{i}"><span class="ph-long">{e(p[0])}</span><span class="ph-short" aria-hidden="true">{e(p[1])}</span></li>'
    for i, p in enumerate(PHASES))

gantt_rows = "".join(
    f'<li class="row" data-a="{a}" data-b="{b}"><a class="row-name" href="#svc-{i}">{e(n)}</a>'
    f'<span class="track"><span class="bar" style="{span_style(a, b)}"></span></span>'
    f'<span class="sr">{e(PHASES[a][0])} to {e(PHASES[b][0])}</span></li>'
    for i, (n, a, b, _) in enumerate(SERVICES))

captions = "".join(
    f'<li class="cap" data-i="{i}"><p class="cap-k">Phase {i + 1} of {N}: {e(p[0])}</p><p class="cap-t">{e(p[2])}</p></li>'
    for i, p in enumerate(PHASES))


def mini(a, b):
    return f'<span class="mini" aria-hidden="true"><i style="{span_style(a, b)}"></i></span><span class="mini-l">{e(PHASES[a][0])} to {e(PHASES[b][0])}</span>'


PROOF = {"Steam page conversion": ("2% to 22%", "visit to wishlist, best rebuild"), "Performance marketing": ("$1 to $1.5", "per wishlist in top markets"), "Creator strategy": ("$5 to $7", "CPM, against $80 to $90 direct"), "Steam intelligence": ("6", "games in the Top 100 Most Wishlisted")}
def proof(n):
    if n not in PROOF: return ""
    v, l = PROOF[n]
    return f'<p class="svc-proof"><b>{e(v)}</b><span>{e(l)}</span></p>'

services = "".join(
    f'<li class="svc" id="svc-{i}"><h3>{e(n)}</h3><p class="svc-when">{mini(a, b)}</p>{proof(n)}<p>{e(d)}</p></li>'
    for i, (n, a, b, d) in enumerate(SERVICES))

why = "".join(f'<li><h3>{e(t)}</h3><p>{e(d)}</p></li>' for t, d in WHY)

games = "".join(
    f'<li class="game"><a href="{u}" target="_blank" rel="noopener"><img src="assets/{k}-capsule.webp" width="460" height="215" alt="{e(n)} Steam capsule art" decoding="async">'
    f'<span class="game-n">{e(n)}</span><span class="game-d">{e(d)}</span><span class="sr"> on Steam (opens in a new tab)</span></a></li>'
    for k, n, d, u in GAMES)


import math
STEPS = [(.27, .16, .035), (.45, .22, .03), (.66, .26, .03), (.90, .36, .025)]
def f(x):
    v = .04 * x + sum(h / (1 + math.exp(-(x - c) / w)) for c, h, w in STEPS)
    return v
TOP = f(1.0)
def yy(x):
    return .95 - .85 * f(x) / TOP
pts = [(i / 200, yy(i / 200)) for i in range(201)]
CURVE = "M" + " L".join(f"{x*1000:.1f} {y*1000:.1f}" for x, y in pts)
AREA = CURVE + " L1000 1000 L0 1000 Z"
PINS_D = [(.30, "2% to 22%", "visit to wishlist after a store page rebuild"),
          (.47, "$1 to $1.5", "per wishlist from paid UA"),
          (.68, "$5 to $7", "CPM on our creator waves"),
          (.93, "#1", "Steam Top Seller, Pathfinder: Wrath of the Righteous")]
MARKS = "".join(f'<span class="mark-pt" aria-hidden="true" style="--x:{x};--y:{yy(x):.3f}">{i+1}</span>' for i, (x, _, _) in enumerate(PINS_D))
PINS = "".join(f'<li class="pin{" pin-l" if x > .8 else (" pin-br" if .6 < x < .8 else (" pin-tl" if x < .35 else ""))}" style="--x:{x};--y:{yy(x):.3f}"><span class="pin-i" aria-hidden="true">{i+1}</span><b>{e(v)}</b> {e(l)}</li>' for i, (x, v, l) in enumerate(PINS_D))
AXIS = "".join(f'<li style="--x:{x}">{e(n)}</li>' for x, n in [(.04, "Build"), (.24, "Store page"), (.45, "Announce"), (.66, "Next Fest"), (.9, "Launch")])
PAD = .04
TALK = "M0 1000 L" + " L".join(f"{x*1000*(1-PAD):.1f} {(yy(x)-.10)/.85*1000:.1f}" for x, y in pts[::2])
DOT = f"--x:1;--y:{yy(1):.3f}"

PLAYED = "".join(f'<li><a href="{u}" target="_blank" rel="noopener" aria-label="{e(n)} on Steam"><img src="assets/{k}-capsule.webp" width="460" height="215" alt=""></a></li>' for k, n, d, u in GAMES)

tpl = (ROOT / "template.html").read_text()
out = (tpl.replace("{{PHASE_HEADS}}", phase_heads)
          .replace("{{GANTT_ROWS}}", gantt_rows)
          .replace("{{CAPTIONS}}", captions)
          .replace("{{SERVICES}}", services)
          .replace("{{WHY}}", why)
          .replace("{{GAMES}}", games)
          .replace("{{BOOK}}", BOOK)
          .replace("{{N}}", str(N))
          .replace("{{CURVE}}", CURVE).replace("{{AREA}}", AREA).replace("{{MARKS}}", MARKS)
          .replace("{{PINS}}", PINS).replace("{{AXIS}}", AXIS).replace("{{DOT}}", DOT).replace("{{PLAYED}}", PLAYED).replace("{{TALK}}", TALK))
assert "{{" not in out
(ROOT / "index.html").write_text(out)
print("wrote", ROOT / "index.html", len(out), "bytes")
