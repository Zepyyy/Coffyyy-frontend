# Design brief

## Product character

Coffyyy is a personal brew journal used in everyday brewing. Keep information
clear, controls precise, and the surrounding world alive without demanding attention.

## Themes

Settings → Theme. A theme (`look` in code) is a whole world: colours, typefaces,
one ornament, and its own way of drawing a line. Each has a light and a dark
side. Copy and behaviour are the same in all of them; Home's cover is composed
differently in each.

| Theme | Colours | Ornament | Lines |
| --- | --- | --- | --- |
| Whitework (default) | lavender, silver, one emerald | white embroidery, coffee branch | four hairlines crossing at the corners |
| Original | near-black ink, paper, caramel | the painted backgrounds | ruler ticks, blueprint grid |

**A new theme needs a new idea of the page, not new colours on the same one.**
The idea is the layout, and it is driven by what is in the journal. Sketch it
outside the app first.

- A theme comes from a combination of colours, a pattern and an ornament with a
  craft behind it. Never one that exists because it is known (terminal, hacker).
- Ornament is drawn by code and makes itself as each page opens. Owner loves
  this; keep it. Motion off shows it finished. It stays in the margins and on
  Home's cover, never behind text; phones keep the cover only.
- One accent (`berry`), used as one tiny thing: the next pour, "Dialed in", one
  spot in the ornament. Never a fill, text, a button, or a marker in the nav.
- `cloth` is the theme's material: Home's cover, main keys, the running V60.
  It can be dark by day, so text on it goes inside `.on-cloth`.
- Every edge, frame and underline is one fine solid line, drawn rather than
  switched on. Everything is square.
- Painted backgrounds belong to Original; its picker shows only there.
- Text reads at 4.5:1 or better in every theme and side.

Adding one: an entry in `src/looks/looks.ts`, tokens and gestures in
`src/styles/looks/<id>.css`, faces in `src/styles/fonts.css`, an ornament in
`src/components/ornament`, its cover in `pages/Home.tsx`, and
its bags in `library/packaging/dress.ts`. `/buttons` shows the current theme (dev builds);
`scripts/verify-looks.mjs` walks through all of them.

### Whitework

Brief: "Lavender and silver, surrounded by pure white embroidery in light gray.
Tiny, strategic emerald accent." Embroidery without sewing: fine patterns,
elegant shapes. Type: Cormorant Upright and Ysabeau Office. Sentence case, no
tracked labels.

Rejected: lace and scalloped borders ("out of place, old"), dashed running
stitches on buttons and frames ("too much like sewing"), an emerald dot under
the current page.

Its secret (`components/emerald`): press the one emerald cherry and its thread
unwinds into an emerald, the hummingbird. It drinks from the white flowers on
the page, and each one dyes its own leaves. It follows you from page to page,
keeps away from brewing, and lasts until you press the cherry again or reload.
Nothing in the interface mentions it, and none of it loads before that press.
Motion off shows the dyed garden at once. `scripts/verify-emerald.mjs` walks it.

## Interaction clarity

Make the next action apparent through control order, grouping, sensible defaults,
and visible state. When a flow needs a sentence explaining how to use it,
redesign the interaction and remove the sentence. Keep labels, units, accessible
names, and actionable errors precise. Review on a phone: can someone identify
their current selection and take the next action without scrolling back for context?

## Brew method identity (approved 2026-11-21)

A method is told apart by its instrument and its ink, everywhere it appears.

- Mark: an engraved drawing of the instrument (portafilter, V60, moka pot),
  `MethodEngraving`. At text size use `MethodIcon`; for selectors, headers and
  cards use `MethodStamp` (the engraving inside an ink frame).
- Ink: one per method in every theme, reds for espresso, blues for pour-over,
  greens or grays for moka (`--method-*`,
  `.method-<method>` sets `--method`). Ink colours lines, glyphs and key
  numbers (a brew's ratio), never fills or strips, so it can't read as a
  bean's note colour (fills, top stripes).
- A stamp over a card's top-right corner gets a slight tilt. Owner loved the
  tilt; keep it for objects that belong to a method (recipes, brewers).
- Rejected: pastel tints (salmon/sky), solid-vs-hairline, edge strips of any
  texture, monogram letters ("Es"/"Po"), captions like "9 bar" on the mark.

## Crests: finding a bean at a glance (2026-12-29)

With 21 beans, the owner could not tell them apart: colour by dominant note gave
four hues for twenty beans, and the sprig on a bag was random. A bean now wears a
crest: a drawing and a cloth (`lib/crests.ts`, `lib/cloths.ts`,
`components/crest/drawings.ts`). The strawberry one, the pear one, on its card,
its bag and in History.

- White thread on dyed cloth is for bags only. On a page the drawing is sewn
  small, straight onto the paper, in the bean's own dyed thread. Blocks of colour
  with a large fruit on Home's cards were tried and rejected (2026-12-29).
- The flavours choose first. Fruit and flowers come before chocolate, caramel and
  nuts, which most coffees taste of. Older beans choose first, so a new bean
  never changes one you know. No flavours: a plain branch in the dominant note's
  colour.
- The owner can change either half under "Its bag" on the bean's form, from a
  closed set of cloths made to stand beside the lavender. No free colour picker.
- Names of cloths and drawings are stored with the bean and synced. Add to them,
  never rename one.
- Each drawing is told apart by its outline.
- On cards the name is set in the text face; the display face is slower to scan.

## Home offers, the Library keeps

Home shows only open bags, best verdict first, with their grind and a way to
brew. "Meh" and "Not for me" are one quiet line under them; empty bags are in the
Library, after the open ones. A bean's notes open right under its row, never at
the foot of the page.

## Stitch marks (approved 2026-11-29)

The small reward for looking closely: a tiny satin-stitch embroidery, drawn
thread by thread. Crests, above, are the one kind that carries meaning.

- Engraving says what a thing is (its method, its instrument). A stitch mark
  only adds care; it never carries meaning a person needs.
- One per object, placed like a maker's mark (a bag's lower corner). Never the subject, never a pattern or border.
- Directional satin stitches with a shadow pass and highlight threads, in
  muted thread colours; lightened on dark grounds.
- In use: bags, empty states, the accent on a bag marked "Love it" (Whitework).

## The espresso shot, in the order it happens

Ask for a number only once it exists. Before: one instruction, grind, dose.
During: a clock and a Stop button. After: the weight in the cup, the time and
what the pour looked like. Then the taste.

- Never carry an old shot's time, yield or flow into a new one. Blank is honest.
- One voice for "what next": `lib/espresso.ts`. Home, the plan, the saved shot
  and the bean page all show its sentence.
- Answers are words a beginner can match to the cup, never a bare scale.
- Phones brew; larger screens are where broader stats will go.

## A bean and its bags

A bean is one coffee; buying it again starts another bag on the same page, so
its brews, recipes and verdict stay together. A bag has a roast date (optional,
asked once) and an end. `origin` holds countries, `region` the places in them.

## Year in coffee

`/recap/<year>`, offered on Home in December and January, always from History.
Every cup is one square, in one ink that gets stronger with each star. It counts
what was logged and says nothing it can't back: a favourite needs two rated
cups, a weekday three cups in ten.

## Stats

`/stats`, in the header; on phones from Home and History. Each section opens
with the finding as a sentence, and the drawing below is its evidence. No
filters, no totals for their own sake. Numbers live in `lib/journalStats.ts`,
which stays silent when it can't back a sentence: a country needs two coffees, a
shot-time range three good shots, "usually" three coffees. Taste calls itself a
hint until about 15 coffees. The next step for a shot is `lib/espresso.ts`'s.

A square is a cup or a coffee, in one ink that gets stronger with each star,
here and in the recap (`lib/ratingInk.ts`).

## Library counter (approved 2026-11-29)

Bags and brewers stand on the journal paper on one hairline counter line,
no backdrop panels. Brewers are engravings in their method ink at one shared
millimetre scale (an espresso machine is taller than a bag, a moka pot about
half), captioned with their tilted method stamp. A bag is printed in its
bean's crest: that cloth, that drawing.
Turning a bag never moves the page: the space for its actions under each
counter is always reserved. The bean page shows the same bag on the same line.

## One colour per meaning

- Bean: its crest's cloth (cards, swatches, the bag's print).
- Method: its ink (engravings, stamps, the ratio).
- Taste and rating: the theme's `dye` (stars, the taste compass, rating by grind).

Settings read as one aligned table, columns named once (Last / Best for
espresso and Last / Aim for otherwise on Home; Last / Average / Best on the bean page). Taste is always the compass,
from the ledger's tiny mark to the stats and the feedback card. Pages open
with `PageTitle`: the page name in the display face, no tagline.

## Backgrounds

Use the current request to set the visual direction. Keep new studies outside
the picker until the owner chooses to keep them.

Check the scene on a populated journal in light and dark. Review it at the
scale it will be used, with motion running and with motion off. Keep text
readable and controls easy to use, including on a phone. Use the shared grain
engine, quiet zones, glass treatment, and saved motion and print preferences.

They belong to the Original theme. Cloud forest is the default when there is
no valid saved choice.
