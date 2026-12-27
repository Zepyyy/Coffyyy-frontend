# Design brief

## Product character

Coffyyy is a personal brew journal used in everyday brewing. Keep information
clear, controls precise, and the surrounding world alive without demanding attention.
Established UI: sharp surfaces, hairlines, restrained color, expressive serif
headings and quiet body/data typography. Background exploration preserves the
existing tokens and component behavior.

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
- Ink: oxblood espresso, indigo pour-over, verdigris moka (`--method-*`,
  `.method-<method>` sets `--method`). Ink colours lines, glyphs and key
  numbers (a brew's ratio), never fills or strips, so it can't read as a
  bean's note colour (fills, top stripes).
- A stamp over a card's top-right corner gets a slight tilt. Owner loved the
  tilt; keep it for objects that belong to a method (recipes, brewers).
- Rejected: pastel tints (salmon/sky), solid-vs-hairline, edge strips of any
  texture, monogram letters ("Es"/"Po"), captions like "9 bar" on the mark.

## Stitch marks (approved 2026-11-29)

The small reward for looking closely: a tiny satin-stitch embroidery, drawn
thread by thread (`packaging/embroidery.ts`). The margins' stitched coffee
branch is the same craft at page scale.

- Engraving says what a thing is (its method, its instrument). A stitch mark
  only adds care; it never carries meaning a person needs.
- One per object, at printer's-mark size, placed like a maker's mark
  (a bag's lower corner). Never the subject, never a pattern or border.
- Directional satin stitches with a shadow pass and highlight threads, in
  muted thread colours; lightened on dark grounds.
- Candidates, one at a time and only when asked: empty states, a "Love it"
  verdict, the best brew of a set.

## The espresso shot, in the order it happens

Ask for a number only once it exists. Before: one instruction, grind, dose.
During: a clock and a Stop button. After: the weight in the cup, the time and
what the pour looked like. Then the taste.

- Never carry an old shot's time, yield or flow into a new one. Blank is honest.
- One voice for "what next": `lib/espresso.ts`. Home, the plan, the saved shot
  and the bean page all show its sentence.
- Answers are words a beginner can match to the cup, never a bare scale.
- Phones brew; larger screens are where broader stats will go.

## Library counter (approved 2026-11-29)

Bags and brewers stand on the journal paper on one hairline counter line,
no backdrop panels. Brewers are engravings in their method ink at one shared
millimetre scale (an espresso machine is taller than a bag, a moka pot about
half), captioned with their tilted method stamp. A bag is printed in its
bean's colour family, the same hue as the bean's square on Home and History.
Turning a bag never moves the page: the space for its actions under each
counter is always reserved. The bean page shows the same bag on the same line.

## One colour per meaning

- Bean: its note colour (square on cards, the bag's print).
- Method: its ink (engravings, stamps, the ratio).
- Taste and rating: crema (stars, the taste compass, rating by grind).

Settings read as one aligned table, columns named once (Last / Best for
espresso and Last / Aim for otherwise on Home; Last / Average / Best on the bean page). Taste is always the compass,
from the ledger's tiny mark to the stats and the feedback card. Pages open
with `PageTitle`: the page name in italic Fraunces, no tagline.

## Backgrounds

Use the current request to set the visual direction. Keep new studies outside
the picker until the owner chooses to keep them.

Check the scene on a populated journal in light and dark. Review it at the
scale it will be used, with motion running and with motion off. Keep text
readable and controls easy to use, including on a phone. Use the shared grain
engine, quiet zones, glass treatment, and saved motion and print preferences.

Coffee branch is the default when there is no valid saved choice.
