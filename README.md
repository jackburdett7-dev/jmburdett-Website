# JMBurdett Systems · website

Single-page credibility site for **JMBurdett Systems** at **jmburdett.com** (the main domain for
now: site and client email). Static HTML/CSS/JS, no build step. Pushes to `main` auto-deploy on
Vercel.

## Pages are generated (29 Nov 2026)
`index.html`, `salons/`, `groomers/`, `trades/`, `clubs/` and `creative/` (Alexander) are all built by `py _src/build.py` from
`_src/layout.html` (shared: bar, hero, How it works, About, FAQ, Book a call) and one showcase per client
in `_src/stages/`. **Edit those, then rebuild; never hand-edit the generated pages.** The homepage shows
five featured sites (GBSC, The Hair Club, Beauty at the Barn, Mollys' Mops, JMD; JMD added 4 Dec while still "Going live soon") plus the
**Portfolio** section (4 Dec): industry rows beside a browser frame that shows a site from the row hovered or focused,
stepping through each once on arrival (v2.js section 6). The industry pages reuse it as "Other businesses I work with".
Clients signed but not live (JMD) show "Going live soon" with no link: swap in the live
link in their stage file at go-live. `_src/` and this README are kept off the live site by `.vercelignore`.
The scrollcraft working copy (below) is stale since mid-November; this repo is the source.

**Prices (29 Nov, Jack; monthly raised from £18 on 12 Dec):** the FAQ shows a "from" price (£250 + £20 a month, twelfth month free when
paid yearly). This replaces the old "no prices on the page" rule.

## Where it is built
First built with the **scroll-craft** skill. The working copy, brief, build report and verification
screenshots live outside this repo, in `C:/Users/jackb/scrollcraft/builds/jmburdett/`
(`BRIEF.md` holds Jack's feedback verbatim; `BUILD-REPORT.md` what was verified). Edit and verify
there, then copy the package below into this folder and push.

**Since 22 Sep 2026 motion is deliberate and small.** Jack's standing rules: no over-the-top scroll
animation, no cursor animation, no em dashes, no emoji icons, no fake reviews, metrics or
counters, no vague hero text, no AI-sounding copy. So: no smooth-scroll, no pointer tilt, magnet
or parallax, and the background light is painted once.

**15 Oct 2026: websites only.** The business is now website design, build and upkeep for small
local organisations, with no AI services and no AI copy anywhere on the site. Don't add the Lead
Assistant, chatbots, automation or "AI" back. **The hero is type only:** "Your website, done for
you." sized from the page width (9.6cqi). Michael's quote and the Lead Assistant panel, demos and
how-it-works section are gone (all about the chatbot). In their place, **Recent work**: GBSC,
Littlefield and Alexander, each beside a screenshot of the live homepage (`assets/work-*.jpg`,
1440x900, captured 15 Oct with the GBSC chat widget hidden). The "What I do" rail still pans
sideways as the page scrolls (the one pinned act, span 3.4).
Plus a short one-time fade as a section arrives (engine `data-sc-in`).

**13 Dec 2026: photo wall hero and glass mouse** (Jack asked for both, after premotio.com). Home only:
25 pictures of client sites turn slowly in a ring beside the headline while the page sits at the top; about
one screen of scrolling lays them out as a tilted wall, and scrolling up reverses it (14 Dec, Jack; it first
played once by itself). `wall.js`, `wall.css`, pictures in `assets/wall/`. Every built page has the glass mouse (`warp.js`, `warp.css`): a soft lens bends the page
under a moving mouse, and buttons and cards lean slightly. The bending needs Chrome or Edge; other
browsers get the leaning only; touch screens and reduced motion get neither. This replaces the 22 Sep
"no cursor animation" and 15 Oct "type only" rules. The pictures are made by `build.py` in
`Smart Website builder trial/mockups/jmburdett-photo-wall/` (WALL is the order): when a client leaves,
swap their tiles there and copy `tiles/` over. Since 29 Dec each tile is a link: on hover it lifts out of the wall and a click opens
that live site in a new tab, so a swapped tile also needs its URL changed in `WALL_SITES` (`_src/build.py`).
Later on 29 Dec (Jack): only the turning ring pops. The picture under the mouse comes out towards you like a CD
from its case and turns most of the way round to face you (wall.js works out the turn; Safari gets a plain
pop, since the WebKit test build drew the turn wrongly). The ring turns at half speed and nearly stops under
the mouse. Laid out as the wall, pictures only lift a touch. Tiles 00, 23 and 24 were swapped for clearer
shots (Alexander's light "Cinematographer" page, Hair Club's team, Molly's prices). The photo wall `build.py`
still makes `tiles/` but then stops at its old step that rewrote the homepage; copy the tiles over by hand.
Sharpness (29 Dec, Jack: "blurry"): the tiles come from 2x screenshots (`capture2x.py` in the photo wall
folder, which finds each old shot's page and scroll by matching it), in three sizes (420 / 800 / 1120 wide).
wall.js lays each tile out at twice its size and halves it in its transform (`UP`), because browsers draw a
tile at its laid-out size and the pop enlarged that drawing. Keep `UP` if you touch the tile sizes.
The popped picture is a copy in its own layer (`.wall__pop`) over the ring, made on hover from the tile's own size
and transform; the tile hides while it is up. Inside the ring all 25 tiles are one 3D scene, and Chrome drew
side-on tiles at the front across the pop even though it was nearer. The copy is also the link. The 3 Dec pen intro was removed at the same time.

**14 Dec 2026: pen intro back, shorter, homepage only** (Jack). The pen writes JMBURDETT in about 1.5s, the
cover lifts in 0.7s and the word flies into the bar while the wall starts turning. Once per visit
(`sessionStorage` key `jmb-intro`), skipped with reduced motion or when arriving from another page of the
site; any click, key, scroll or touch ends it. Pieces: `_src/intro.html`, `INTRO_HEAD` in `_src/build.py`,
`intro.js`, `intro.css`. The letters are Sora Bold outlines, and since 15 Dec the bar logo is drawn from the same
outlines (`.brand__mark` in `_src/layout.html`), so it never jumps when the web font loads and the pen word lands
exactly on it. Redo both if the logo's wording changes. Replay it by opening the site in a new tab.

**15 Dec 2026: centred and white** (Jack, after trying teal, charcoal, ink, espresso, light and white in a test).
On laptops the words sit at the top centre and the ring turns below them; the laid wall fills the whole hero, and
the part under the words dims as it forms. Since 16 Dec phones match (Jack): words first, the ring below, and the laid wall fills the screen. The home hero is white with a
one-colour headline and a teal main button; the work section on the home page opens white too, then fades to each
client's colour. The bar is dark glass only over a dark room. Rules in the 15 Dec block of `wall.css`; the
test with the other looks is `Smart Website builder trial/mockups/jmburdett-photo-wall/_centred-test/`.

## Structure
```
jackburdett-site/
├── index.html           # the page
├── site.css             # page styles and tokens
├── site.js              # the still light-field (WebGL, painted once), header glass (the old
│                        #   example and demo code is inert: its elements are gone)
├── scrollcraft.css/js   # engine from the scroll-craft skill (never edit per project): tokens,
│                        #   layout helpers, the services rail (pan act) and the section fade
├── assets/jack.jpg      # headshot
├── assets/work-*.jpg    # live-site screenshots for Recent work
├── og.png               # link-preview image, rendered from the hero at 1200x630
├── favicon.svg/.ico, apple-touch-icon.png   # the "J" mark, drawn as a shape (no font needed)
├── privacy.html         # UK GDPR privacy notice (Article 14), linked from the cold email signature
├── terms.html           # website terms + terms of business (mirrors the contract template,
│                        #   adds UK GDPR Art. 28 processor terms)
├── 404.html             # served by Vercel for missing paths
├── robots.txt, sitemap.xml
└── vercel.json          # www.jmburdett.com → jmburdett.com (308)
```

## Honesty rules the copy follows
- Only real, live sites in Recent work get the "Live" tag. Previews (M.V.M Barbers, 27 Oct) are
  tagged "Preview" and say they aren't live yet.
- Only real, live sites in Recent work otherwise. Alexander's is a friend's site built unpaid: it says "a
  friend's", never "client".
- No claims about what "most clients" do beyond what is true (a club, a riding school, trades).
- No figures and no turnaround promises. Prices: only the "from" price in the FAQ.
- privacy.html and terms.html still describe the Lead Assistant and the AI providers on purpose:
  the GBSC chatbot is still live and those pages must stay accurate. Update them when it comes off.
