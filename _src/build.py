"""
Builds jmburdett.com's pages from one template (29 Nov 2026).

    py _src/build.py

Writes index.html (home: three featured sites + "Who I work with") and one page per industry:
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

INDUSTRIES = [
    ("salons", "Salons &amp; beauty", "Hair, lashes, nails, brows and aesthetics.", "Phoenix Lashes, The Hair Club"),
    ("groomers", "Dog groomers", "Grooming salons and one-to-one groomers.", "Mollys' Mops"),
    ("trades", "Trades &amp; builders", "Builders and local trades.", "JMD Property Solutions"),
    ("clubs", "Clubs &amp; activities", "Sports clubs, riding schools and classes.", "Guildford Baseball, Littlefield Manor"),
    ("creative", "Creative portfolios", "Photographers, film-makers and artists.", "Alexander M. Lucas"),
]

PAGES = {
    "home": dict(
        path="/", out="index.html",
        title="JMBurdett Systems · Websites for local businesses",
        desc="Jack Burdett designs, builds and looks after websites for salons, dog groomers, trades, clubs and small local businesses. Surrey, UK.",
        byline="Jack Burdett · Surrey · I build every site myself",
        h1=("Your website,", "done for you."),
        sub="I design, build and look after websites for salons, dog groomers, trades and clubs. You see it working before it goes live, and I handle the changes after.",
        work_title='Sites I&rsquo;ve built, <span class="soft">live today.</span>',
        work_lede="On Guildford Baseball, drag across to see what the club had before.",
        stages=["gbsc", "phoenix", "mollys"],
    ),
    "salons": dict(
        path="/salons/", out="salons/index.html",
        title="Salon and beauty websites · JMBurdett Systems",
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
        title="Dog groomer websites · JMBurdett Systems",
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
        title="Websites for builders and trades · JMBurdett Systems",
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
        title="Websites for clubs and activities · JMBurdett Systems",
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
        title="Portfolio websites for creatives · JMBurdett Systems",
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
  <!-- 1 · HERO (13 Nov, Jack): type only, the promise, then straight into the work. Home only:
       the industry pages open straight on the work (29 Nov, Jack). -->
  <section class="hero" id="top">
    <div class="hero__copy">
      <p class="byline"><img src="/assets/jack.jpg" width="40" height="40" alt="">{byline}</p>
      <h1 class="hero__title"><span class="line"><span>{a}</span></span> <span class="line"><span class="accent">{b}</span></span></h1>
      <p class="hero__sub">{sub}</p>
      <p class="hero__cta">
        <a class="btn" href="https://cal.com/jackburdett/introcall" target="_blank" rel="noopener">Book a call</a>
        <a class="btn btn--ghost" href="#work">See the work</a>
      </p>
    </div>
  </section>
"""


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
    cards = []
    for slug, name, line, sites in INDUSTRIES:
        if slug == current:
            continue
        cards.append(f'''      <a class="for__card" href="/{slug}/" data-in>
        <span class="for__name">{name}</span>
        <span class="for__line">{line}</span>
        <span class="for__sites">{sites}</span>
        <span class="for__go" aria-hidden="true">→</span>
      </a>''')
    title = "Who I work with" if current is None else "Other businesses I work with"
    lede = ("Pick yours to see the sites I&rsquo;ve built for businesses like it."
            if current is None else "The same way of working, for other kinds of local business.")
    return f'''
  <!-- WHO I WORK WITH: one page per kind of business -->
  <section class="for" id="for" aria-labelledby="for-title">
    <h2 class="h2" id="for-title">{title}</h2>
    <p class="body for__lede">{lede}</p>
    <div class="for__grid">
{chr(10).join(cards)}
    </div>
  </section>
'''


def build(key, page):
    home = key == "home"
    vals = {
        "TITLE": page["title"], "DESC": page["desc"], "PATH": page["path"],
        "BRAND_HREF": "#top" if home else "/", "BRAND_LABEL": "back to top" if home else "home page",
        "FOR_HREF": "#for",
        "HERO": HERO.format(byline=page["byline"], a=page["h1"][0], b=page["h1"][1], sub=page["sub"]) if home else "",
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
