"""
Builds jmburdett.com's pages from one template (29 Nov 2026).

    py _src/build.py

Writes index.html (home: five featured sites + "Portfolio") and one page per industry:
salons/, groomers/, trades/, clubs/, creative/. Only the home page has the hero;
the industry pages open straight on the work. Every page shares layout.html, so How it works, About, the
FAQ and Book a call are edited once there. Each client's showcase is one file in stages/.

A client that isn't live yet gets "Going live soon" and no link (its stage file says so). When it
goes live, swap that line for a "Visit the live site" link and rebuild.

Never edit the generated index.html or */index.html by hand: the next build overwrites them.
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_src")

NAMES = {"gbsc": "Guildford Baseball", "phoenix": "Phoenix Lashes", "hairclub": "The Hair Club",
         "barn": "Beauty at the Barn", "mollys": "Mollys' Mops", "littlefield": "Littlefield Manor",
         "jmd": "JMD Property Solutions", "alexander": "Alexander M. Lucas"}

# (slug, name, line, sites, screenshot shown in the portfolio preview, address on its browser bar)
INDUSTRIES = [
    ("salons", "Salons &amp; beauty", "Hair, lashes, nails, brows and aesthetics.", "Phoenix Lashes, The Hair Club", "barn", "beautyatthebarn.uk"),
    ("groomers", "Dog groomers", "Grooming salons and one-to-one groomers.", "Mollys' Mops", "mollys", "mollysmops.co.uk"),
    ("trades", "Trades &amp; builders", "Builders and local trades.", "JMD Property Solutions", "jmd", "JMD Property Solutions · preview"),
    ("clubs", "Clubs &amp; activities", "Sports clubs, riding schools and classes.", "Guildford Baseball, Littlefield Manor", "littlefield", "horseridingguildford.co.uk"),
    ("creative", "Creative portfolios", "Photographers, film-makers and artists.", "Alexander M. Lucas", "alexander", "alexandermlucas.com"),
]

PAGES = {
    "home": dict(
        path="/", out="index.html",
        title="JMBurdett · Websites for local businesses",
        desc="Jack Burdett designs, builds and looks after websites for salons, dog groomers, trades, clubs and small local businesses. Surrey, UK.",
        byline="Jack Burdett · Surrey · I build every site myself",
        h1=("Your website,", "done for you."),
        sub="I design, build and look after websites for salons, dog groomers, trades and clubs. You see it working before it goes live, and I handle the changes after.",
        work_title='Sites I&rsquo;ve built, <span class="soft">live today.</span>',
        work_lede="On Guildford Baseball, drag across to see what the club had before.",
        stages=["gbsc", "hairclub", "barn", "mollys", "jmd"],
    ),
    "salons": dict(
        path="/salons/", out="salons/index.html",
        title="Salon and beauty websites · JMBurdett",
        desc="Websites for hair salons, lash and nail techs, brow artists and aesthetics clinics, designed, built and looked after by Jack Burdett.",
        byline="Hair, lashes, nails, brows and aesthetics",
        h1=("Salon websites,", "done for you."),
        sub="Your treatments, prices and reviews on your own domain, with a Book button that goes straight to Fresha, Timely or Square. You see it working before it goes live.",
        work_title='Salon sites <span class="soft">I&rsquo;ve built.</span>',
        work_lede="Each one uses the salon's own photos, prices and reviews.",
        stages=["phoenix", "hairclub", "barn"],
    ),
    "groomers": dict(
        path="/groomers/", out="groomers/index.html",
        title="Dog groomer websites · JMBurdett",
        desc="Websites for dog groomers: prices by dog size, your photos and reviews, and booking requests straight to your phone. Built and looked after by Jack Burdett.",
        byline="Grooming salons and one-to-one groomers",
        h1=("Dog groomer websites,", "done for you."),
        sub="Your prices by dog size, your photos and your reviews, with booking requests that come straight to your phone or WhatsApp. You see it working before it goes live.",
        work_title='A groomer&rsquo;s site, <span class="soft">live today.</span>',
        work_lede="She had no website before this one.",
        stages=["mollys"],
    ),
    "trades": dict(
        path="/trades/", out="trades/index.html",
        title="Websites for builders and trades · JMBurdett",
        desc="Websites for builders and local trades: your projects, your area and your reviews, with a quote request that comes straight to you. Built by Jack Burdett.",
        byline="Builders and local trades",
        h1=("Trade websites,", "done for you."),
        sub="Your projects, your area and your reviews, with a quote request that comes straight to your phone. You see it working before it goes live.",
        work_title='A builder&rsquo;s site, <span class="soft">on the way.</span>',
        work_lede="Every service gets its own page, with the firm's own projects.",
        stages=["jmd"],
    ),
    "clubs": dict(
        path="/clubs/", out="clubs/index.html",
        title="Websites for clubs and activities · JMBurdett",
        desc="Websites for sports clubs, riding schools and classes: news, photos, prices and sign-ups the club updates itself. Built and looked after by Jack Burdett.",
        byline="Sports clubs, riding schools and classes",
        h1=("Club websites,", "done for you."),
        sub="News, photos, prices and sign-ups that you update yourselves, on your own domain. I handle the hosting and anything else you need changed.",
        work_title='Club sites, <span class="soft">live today.</span>',
        work_lede="On both, drag across to see what they had before.",
        stages=["gbsc", "littlefield"],
    ),
    "creative": dict(
        path="/creative/", out="creative/index.html",
        title="Portfolio websites for creatives · JMBurdett",
        desc="Portfolio websites for photographers, film-makers and artists, where the work fills the screen. Built by Jack Burdett.",
        byline="Photographers, film-makers and artists",
        h1=("Portfolio websites,", "done for you."),
        sub="",
        work_title='Creative <span class="soft">portfolios.</span>',
        work_lede="The work fills the screen and the words stay out of its way.",
        stages=["alexander"],
    ),
}


HERO = """
  <!-- 1 · HERO (13 Dec, Jack): client sites turn slowly in a ring under the promise (centred on
       laptops, 15 Dec); scrolling
       lays them out as a tilted wall, scrolling up reverses it (wall.js). Home only: the industry pages open on the work. -->
  <section class="hero hero--wall hero--centre" id="top"><div class="hero__pin">
    <div class="wall" id="wall" aria-hidden="true"><div class="wall__space">
{tiles}
    </div></div>
    <div class="hero__copy">
      <p class="byline"><img src="/assets/jack.jpg" width="40" height="40" alt="">{byline}</p>
      <h1 class="hero__title"><span class="line"><span>{a}</span></span> <span class="line"><span class="accent">{b}</span></span></h1>
      <p class="hero__sub">{sub}</p>
      <p class="hero__cta">
        <a class="btn" href="https://cal.com/jackburdett/introcall" target="_blank" rel="noopener">Book a call</a>
        <a class="btn btn--ghost" href="#work">See the work</a>
      </p>
    </div>
  </div></section>
"""

# 25 pictures of client sites, 5 by 5, row by row (made in the photo wall test; see README).
# 29 Dec (Jack): each one lifts out of the wall on hover and opens its live site. WALL_SITES follows
# WALL in the photo wall build.py: swap both together when a tile changes.
_GBSC, _BARN, _JMD, _LF, _HC = "https://guildfordbaseball.uk/", "https://beautyatthebarn.uk/", "https://jmdpropertysolutions.co.uk/", "https://horseridingguildford.co.uk/", "https://thehairclub.info/"
_PHX, _MM, _AL = "https://phoenixlashes.co.uk/", "https://mollysmops.co.uk/", "https://alexandermlucas.com/"
WALL_SITES = [_AL, _PHX, _GBSC, _BARN, _JMD,
              _LF, _GBSC, _HC, _MM, _PHX,
              _GBSC, _BARN, _LF, _PHX, _JMD,
              _MM, _JMD, _HC, _GBSC, _BARN,
              _HC, _LF, _MM, _HC, _MM]
TILES = "\n".join(
    f'      <a class="tile" href="{WALL_SITES[i]}" target="_blank" rel="noopener" tabindex="-1" style="--back:url(/assets/wall/{i:02d}-s.webp)"><img src="/assets/wall/{i:02d}.webp" srcset="/assets/wall/{i:02d}-s.webp 420w, /assets/wall/{i:02d}.webp 800w, /assets/wall/{i:02d}-l.webp 1120w" '
    f'sizes="(max-width: 860px) 50vw, 40vw" width="800" height="600" alt="" decoding="async"></a>' for i in range(25))

# Opening intro, home only: once a visit, never with reduced motion or when coming from another page
# of this site. If intro.js hasn't started within 4s the cover goes by itself.
INTRO_HEAD = """
<script>(function(h){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('jmb-intro')||document.referrer.indexOf(location.origin+'/')===0)return;h.classList.add('intro-on','intro-hold');window.__introCap=setTimeout(function(){h.classList.remove('intro-on','intro-hold')},4000)}catch(e){}})(document.documentElement);</script>"""


def read(*p):
    return open(os.path.join(SRC, *p), encoding="utf-8").read()


def work_body(stages):
    links = "\n".join(f'          <li><a href="#{s}" data-for="{s}">{NAMES[s]}</a></li>' for s in stages)
    body = "\n".join(read("stages", f"{s}.html").rstrip("\n") for s in stages)
    return f'''
    <div class="work__grid">
      <nav class="index" aria-label="Projects">
        <ol>
{links}
        </ol>
      </nav>

      <div class="stages">

{body}

      </div>
    </div>'''


def for_section(current=None):
    """Portfolio (4 Dec 2026, Jack): a list of industries beside one browser frame. Hovering or
    focusing a row shows a site from that industry; on arrival it steps through each once, then rests."""
    rows, shots = [], []
    items = [i for i in INDUSTRIES if i[0] != current]
    for n, (slug, name, line, sites, shot, bar) in enumerate(items):
        on = " is-on" if n == 0 else ""
        rows.append(f'''        <li class="pf__item" data-in><a class="pf__row{on}" href="/{slug}/" data-shot="{slug}">
          <img class="pf__thumb" src="/assets/v2/{shot}-800.webp" width="800" height="500" alt="" loading="lazy">
          <span class="pf__name">{name}</span>
          <span class="pf__line">{line}</span>
          <span class="pf__sites">{sites}</span>
          <span class="pf__go" aria-hidden="true">→</span>
        </a></li>''')
        shots.append(f'''        <figure class="pf__shot{on}" data-shot="{slug}">
          <span class="pf__bar"><i></i>{bar}</span>
          <img src="/assets/v2/{shot}-800.webp" srcset="/assets/v2/{shot}-800.webp 800w, /assets/v2/{shot}-1440.webp 1440w" sizes="(max-width: 1200px) 50vw, 640px" width="1440" height="900" alt="" loading="lazy">
        </figure>''')
    title = "Portfolio" if current is None else "Other businesses I work with"
    lede = ("Pick your kind of business to see the sites I&rsquo;ve built for it."
            if current is None else "The same way of working, for other kinds of local business.")
    return f'''
  <!-- PORTFOLIO: one page per kind of business -->
  <section class="for pf" id="for" aria-labelledby="for-title">
    <div class="pf__grid" data-pf>
      <div class="pf__side">
      <h2 class="h2" id="for-title">{title}</h2>
      <p class="body for__lede">{lede}</p>
      <ul class="pf__list">
{chr(10).join(rows)}
      </ul>
      </div>
      <div class="pf__view" aria-hidden="true">
{chr(10).join(shots)}
      </div>
    </div>
  </section>
'''


def build(key, page):
    home = key == "home"
    vals = {
        "TITLE": page["title"], "DESC": page["desc"], "PATH": page["path"],
        "BRAND_HREF": "#top" if home else "/", "BRAND_LABEL": "back to top" if home else "home page",
        "FOR_HREF": "#for",
        "HERO": HERO.format(byline=page["byline"], a=page["h1"][0], b=page["h1"][1], sub=page["sub"], tiles=TILES) if home else "",
        "WALL_CSS": '\n<link rel="stylesheet" href="/wall.css">' if home else "",
        "WALL_JS": '\n<script src="/wall.js"></script>' if home else "",
        "INTRO_CSS": '\n<link rel="stylesheet" href="/intro.css">' if home else "",
        "INTRO_HEAD": INTRO_HEAD if home else "", "INTRO": read("intro.html") if home else "",
        "INTRO_JS": '<script src="/intro.js"></script>\n' if home else "",
        # home: the work section opens white like the hero, then fades to each client's colour (15 Dec)
        "WORK_HEAD": 'data-bg="#FFFFFF" data-accent="#0E7C86" data-ink="#12181A" data-soft="rgba(18,24,26,.64)" data-light' if home
                     else 'data-bg="#0B3D44" data-accent="#7FD6DC"',
        "WORK_CLASS": "work" if home else "work work--top", "WT": "h2" if home else "h1",
        "WORK_TITLE": page["work_title"], "WORK_LEDE": page["work_lede"],
        "WORK_BODY": work_body(page["stages"]),
        "AFTER_WORK": for_section(None if home else key),
    }
    html = read("layout.html")
    for k, v in vals.items():
        html = html.replace("{{" + k + "}}", v)
    left = re.findall(r"\{\{[A-Z_]+\}\}", html)
    assert not left, f"{key}: unfilled {left}"
    out = os.path.join(ROOT, page["out"])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    print(f"wrote {page['out']} ({', '.join(page['stages'])})")


if __name__ == "__main__":
    for k, p in PAGES.items():
        build(k, p)
