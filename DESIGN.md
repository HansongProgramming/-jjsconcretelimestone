---
name: JJ's Concrete & Limestone
description: One Perth Hills crew for the whole yard, shown as a rendered backyard built from bare sand to a path that glows.
colors:
  ink: "#0e1116"
  ink-2: "#151a21"
  ink-3: "#222a35"
  bone: "#f3efe6"
  limestone: "#d8c394"
  string: "#e0412e"
  glow: "#7ff5d2"
  on-ink-muted: "#b9b3a7"
  on-bone-muted: "#4f4a42"
  field-fill: "#fbf9f4"
  field-stroke: "#b7ae9c"
  error: "#9c2219"
typography:
  display:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "clamp(3.5rem, 7.2vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "0.005em"
  phone:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "clamp(3rem, 6vw, 5.5rem)"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "0.01em"
    fontFeature: "'tnum'"
  headline:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "clamp(2.5rem, 4.4vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "0.005em"
  title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "clamp(1.75rem, 2.8vw, 2.5rem)"
    fontWeight: 800
    lineHeight: 1
  lede:
    fontFamily: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "clamp(1.125rem, 1.4vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.4
  small:
    fontFamily: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  base: "2px"
spacing:
  s1: "4px"
  s2: "8px"
  s3: "12px"
  s4: "16px"
  s5: "24px"
  s6: "32px"
  s7: "48px"
  s8: "72px"
  s9: "112px"
  s10: "160px"
  gutter: "clamp(20px, 5.5vw, 88px)"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    padding: "14px 20px"
    height: "52px"
  button-ink-hover:
    backgroundColor: "{colors.ink-3}"
    textColor: "{colors.bone}"
  button-bone:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.base}"
    padding: "14px 20px"
    height: "52px"
  header-call:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "10px 16px"
    height: "44px"
  quote-panel:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "clamp(28px, 5vw, 80px)"
  quote-card:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "{spacing.s6}"
    width: "min(380px, 30vw)"
  input-field:
    backgroundColor: "{colors.field-fill}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.base}"
    padding: "12px 14px"
    height: "50px"
  service-row:
    textColor: "{colors.bone}"
    typography: "{typography.title}"
    padding: "{spacing.s5} 0"
  service-row-hover:
    textColor: "{colors.glow}"
---

# Design System: JJ's Concrete & Limestone

## Overview

**Creative North Star: "The Glow Line"**

The site is a working backyard seen through a night-ink frame. A photoreal Three.js yard (scanned sand, Perth limestone block, liquid limestone, Colorbond) fills the stage behind the interface under a real sky that moves from sunrise to night with the scroll. The interface never competes with that render: type sits directly on the scene behind dark scrims, and the only flat light surface is the bone quote panel. Everything else is ink, bone text and one travelling line.

That line is the system's signature. By day it is the builder's string line, red, run from the hero down the left margin, bending under each stage's exit. At the last stage it tints continuously to the aqua of glow-in-the-dark concrete and picks up a soft bloom. The same value, `--line`, drives the nav underline, the active stage number, the measurement rule and the button hover ring, so every accent on the page changes state with the yard. Red and aqua are never two accents on screen at once; they are one accent at two times of day.

The voice is a tradesman's: heavy condensed capitals for what was built, a plain grotesk for how it was done, real measurements in tabular figures, near-square corners. It is dense where it explains a job and empty where the render needs room.

**Key Characteristics:**
- Night ink (#0e1116) ground with bone (#f3efe6) text; the 3D yard is the imagery, not stock photography.
- One accent line, `--line`, that is string red by day and glow aqua by night, driven by scroll.
- Big Shoulders Display in uppercase for headings and the phone number; Hanken Grotesk for everything read.
- One flat bone panel per view, carrying the phone number and the quote form.
- 2px corners throughout; hairline bone dividers at 14% for lists.

## Colors

A near-black and warm-paper pair carries the whole interface; colour arrives only through the line and the glow.

### Primary
- **String Line Red** (#e0412e): the day state of `--line`. The stage numbers, the travelling string-line SVG, the 2px nav underline, the measurement rule, the service-fact rule, the phone underline on inner pages, text caret, form accent and the input focus halo (28% alpha). Never a fill for buttons or panels.

### Secondary
- **Glow Aqua** (#7ff5d2): the night state of `--line`, and the colour of glow concrete. Used for the hero's single "glows." word (with its own glow text-shadow), service-row hover, the night-stage heading halo, text selection and the dark-surface focus ring. It is the only colour allowed to emit light.

### Tertiary
- **Perth Limestone** (#d8c394): the "Concrete & Limestone" half of the wordmark and bold terms inside service prose. A material colour, not an action colour.

### Neutral
- **Night Ink** (#0e1116): page ground, header fill when solid, mobile menu, primary button fill, text on bone. All scrims are this colour at varying alpha.
- **Ink Shade** (#151a21): placeholder fill behind photos while they load.
- **Ink Lift** (#222a35): ink button hover fill and scrollbar thumb.
- **Bone** (#f3efe6): body text on ink, the quote panel and quote card, the header call button, the bone button.
- **Ink Muted** (#b9b3a7): secondary text on ink in page flow: section intros, service descriptions, captions, footer. Over the moving yard, secondary text steps up to Bone at 86% (the measurement keys) so it holds against bright skies.
- **Bone Muted** (#4f4a42): secondary text on bone: quote lede, address values, optional-field marker, form status.
- **Field Fill** (#fbf9f4) and **Field Stroke** (#b7ae9c): input surface and 1px border inside the bone panel; the stroke darkens to #8a8270 on hover.
- **Error Red** (#9c2219): field error text; the invalid border uses #b3261e. Distinct from String Line Red so an error never reads as an accent.
- Hairlines are Bone at 14% (lists), 10% (footer, call bar) and 8% (solid header), or Ink at 14% inside the bone panel.

### Named Rules
**The One Line Rule.** There is one accent at a time, and it is `--line`. Anything that marks progress, activity or emphasis reads `var(--line)`, never a hard-coded red or aqua, so it turns with the night.

**The Light Emits Only In Aqua Rule.** Glow (text-shadow halo, drop-shadow bloom, the white core on the line) belongs to aqua and the night state only. Red never glows; bone never glows. The one exception is edge definition, not light: where the line crosses the bone panel it is deepened 38% toward Night Ink and carries a 2.5px drop-shadow of itself so it holds on a light ground.

## Typography

**Display Font:** Big Shoulders Display 700/800/900 (with Arial Narrow, sans-serif)
**Body Font:** Hanken Grotesk 400–700 (with system-ui, Segoe UI, sans-serif)

**Character:** A condensed, signwritten capital that looks stencilled on a ute door, against a quiet, open grotesk that reads well on a phone in the evening. The display face is always uppercase and tight; the grotesk is always sentence case.

### Hierarchy
- **Display** (800, clamp(3.5rem, 7.2vw, 6rem), 0.92): page H1s on the home story, service heroes (clamp 3.25–6rem) and plain pages (clamp 3.5rem, 8vw, 6rem). Section heads on ink use the same weight at clamp(3rem, 6vw, 6rem).
- **Phone** (900, clamp(3rem, 6vw, 5.5rem), 0.9, tabular figures): John's number in the quote panel; at clamp(2.5rem, 3.4vw, 3.25rem) in the floating quote card. The number is set at display size wherever it is the primary action.
- **Headline** (800, clamp(2.5rem, 4.4vw, 4.25rem), 0.92): story stage headings; prose H2s on service pages at clamp(2.5rem, 4.6vw, 4rem).
- **Title** (800, clamp(1.75rem, 2.8vw, 2.5rem), 1): service names in the services list; the stage rail at 1.25rem with 0.02em tracking; the mobile menu at 2rem.
- **Lede** (400, clamp(1.125rem, 1.4vw, 1.3125rem), 1.5, 40–44ch): the paragraph under an H1.
- **Body** (400, 1.0625rem, 1.6): default. Story paragraphs run 1.125rem/1.55 at 44ch; service prose 1.1875rem/1.65 at 66ch.
- **Label** (700, 0.9375rem): form labels, footer headings, nav links (500, 0.9375rem), button text (700, 1rem).
- **Small** (400–600, 0.8125rem): stage numbers in the rail, the render disclosure note, legal line. Captions at 0.875rem.

### Named Rules
**The Caps Are Built Rule.** Uppercase belongs to Big Shoulders Display alone. Body copy, labels, buttons and footer headings stay in sentence case in Hanken Grotesk.

**The Tabular Measure Rule.** Phone numbers, stage numbers and job measurements use tabular figures so they read as specification, not marketing.

## Layout

Edges are set by one fluid gutter (clamp(20px, 5.5vw, 88px)). Content that sits beside the string line is indented by one extra step (gutter + 48px on desktop, gutter + 24px under 820px) so the line has its own lane down the left margin. Spacing follows a 4-based scale stepping 4, 8, 12, 16, 24, 32, 48, 72, 112, 160px; section padding uses the top three steps.

The home page is a sticky full-viewport stage with the story beats scrolling over it (each beat 76svh, the hero 100svh, the night beat 108svh), text held to a 560px column on the left. Section heads are a 7:5 grid with the heading left and a 38ch intro bottom-aligned right. The services list is a 5:6:28px grid per row. Service pages split 7:4 with a sticky facts column; the quote panel splits 6:5. Photo grids run four columns (two spans of two) on the home page and three columns on Projects, collapsing to two at 1100/900px and one at 600px. Job photos are never shown above their native source width: single figures cap at 683px, wide figures at 965px.

Breakpoints are 1100px (rail hides, card narrows), 900px (two-column splits stack), 820px (mobile header, menu, call bar, quote card hides) and 600px. On mobile a fixed two-button call bar (Call, Quote) sits at the bottom with safe-area padding and slides away when the quote section is on screen.

## Elevation & Depth

Depth comes from the render, not from the interface. UI surfaces are flat; legibility over the yard comes from ink scrims (top 55%, left 78% fading by 58% width, bottom rising toward full ink as night falls) and soft ink text-shadows (0 2px 30–40px at 35–40%) under display type. A 7% fractal-noise grain in overlay blend sits over the stage to settle the render into the page. Inside the render, depth is atmospheric. The photographic sky supplies only sky and far ranges, never its own ground: below its horizon the skybox mixes to that sky's measured horizon colour, and the terrain runs on to the horizon under distance fog solved to land on the same colour once lit and tone-mapped, so ground and backdrop meet without a seam.

Light follows one day. Sun colours are set explicitly (sunrise #ffbe86, morning #fff3e4, sunset #ff7c38, night #9db6ff) rather than sampled. The sunrise sun sits at frame right of the hero shot, the golden hour arrives while the fence beat is read, and the sunset lighting HDR carries its own harder amber grade than its backdrop. In the build, the final bank cut sits just behind the wall's back face, so the wall rises from yard level and holds a backfilled bank; blocks drop 0.1 m into place. The glow path runs 11.24 m from the back-door step, past the outdoor table, to the big pot in the left garden corner, and the night camera rises to frame the whole path centre-right.

### Shadow Vocabulary
- **Floating panel** (`box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.45)`): only on the quote card, which is a true layer above the 3D stage.
- **Line ring** (`box-shadow: 0 0 0 2px var(--line), 0 6px 22px -6px var(--line)`): the ink button's hover state, so the action borrows the current line colour.
- **Header seam** (`box-shadow: 0 1px 0 rgb(243 239 230 / 0.08)`): a hairline, not a shadow, once the header turns solid.
- **Glow halo** (`text-shadow: 0 0 2px rgb(127 245 210 / 0.6), 0 0 22px rgb(127 245 210 / 0.5), 0 0 60px rgb(127 245 210 / 0.25)`): the hero "glows." word only; the night heading and line bloom scale theirs by `--night`.

### Named Rules
**The Layer Earns Its Shadow Rule.** A shadow appears only where a surface truly floats over the moving scene. Panels inside page flow (the large quote panel, lists, photo tiles) stay flat.

**The Horizon Is One Colour Rule.** Below the horizon the skybox, the distance fog and the far terrain all resolve to each sky's measured horizon colour. The photo's own projected ground is never shown.

## Shapes

Corners are near-square at 2px on every filled surface: buttons, the header call, inputs, the quote panel and card. Photos are hard-edged. Lines are the recurring form: 1px hairline dividers, 2px rules (28px for measurements, 24px for service facts), the 2–2.75px round-capped string-line path with filleted bends, round nodes (4px radius) at each stage exit and square terminals at both ends (10px, 1.5px corners, like peg tops seen from above), and a 3px underline under the phone number. Icons are a single 24-unit stroked set at 1.75 stroke width with round caps and joins, sized 1.1em beside text.

## Components

### Buttons
Square-shouldered and blunt: label left, arrow right, space between.
- **Shape:** near-square (2px), 52px minimum height, 14px 20px padding, full width inside the quote card.
- **Ink:** Night Ink fill, Bone label, 700 1rem. The primary action on bone surfaces ("Get a free quote", "Send for a free quote").
- **Bone:** Bone fill, Ink label; the primary action on ink surfaces (service hero). Hover goes to white.
- **Hover / Focus:** ink lifts to Ink Lift with the Line ring; the arrow slides 4px right over 0.3s on the out-expo ease. Press scales to 0.96. Busy state drops to 60% opacity.
- **Exit link:** text plus arrow with a 1px currentColor underline, 44px tall. On story beats the underline is removed because the string line passes beneath it; hover turns it the line colour.

### Header
- Fixed 72px (60px under 820px), transparent over a top-down ink gradient, turning to 94% ink with a bone hairline once scrolled.
- Wordmark: "JJ's" in display 900 at 1.75rem in Bone, "Concrete & Limestone" in display 700 at 1.125rem, 0.04em tracking, in Perth Limestone.
- Nav links 500 0.9375rem with a 2px `--line` underline that draws in from the left on hover and stays for the current page.
- The phone number is a Bone button with a phone icon, tabular figures. Under 820px it moves to the call bar and the nav becomes a full-width ink sheet that unrolls by clip-path with display-size links.

### Quote Panel (signature)
The one calm bone surface. Two columns: headline, lede, John's number at Phone size with a String Line Red underline, email, and an address list with ink hairlines; then the form. On the home page a smaller floating quote card rides the opening of the story bottom-right with the number and an Ink button, and tucks away (fade and 24px drop) once the story starts.

### Inputs / Fields
- **Style:** Field Fill surface, 1px Field Stroke, 2px corners, 50px minimum height, 12px 14px padding, body type. Labels sit above in Label weight; "Optional" is set in Bone Muted at 400.
- **Focus:** border goes to Ink with a 3px String Line Red halo at 28% alpha.
- **Error:** border #b3261e, message below in Error Red at 0.875rem 600.

### Services List
Full-width rows between bone hairlines: service name in Title caps, one-line description in Ink Muted, and an arrow. On hover the row indents 12px and the name and arrow turn Glow Aqua. Inner pages reuse it without the description column.

### Story Beat and Stage Rail
Each beat is a numbered stage: the tabular number in `--line` set inline on the heading's baseline (16px gap; 12px on mobile, where it stays inline rather than stacking), a headline, a paragraph, one measurement line (a 28px `--line` rule, a key such as "Example yard" in Bone at 86%, then the figure), and an exit link to the service page. The rail along the bottom left lists stages 01–05 in display caps at 55% bone, the active one full bone with its number in `--line`.

### String Line
One continuous stroke drawn from the hero heading down the left lane, bending under each exit and ending as the underline of the phone number. It is drawn as two runs that meet at the top edge of the quote panel. Over the scene and ink: a faint bone track (13%), a 2.5px lit stroke in `--line`, and at night a drop-shadow bloom and thin white core, both scaled by `--night`. Across the bone panel: an ink track (12%), a 2.75px lit stroke in `--line` mixed 38% toward Night Ink with a tight 2.5px drop-shadow, and a fainter white core at night. The lit stroke runs out with the scroll; nodes and terminals switch from bone 25% to `--line` as it reaches them. Both ends are pegged with square terminals edged in ink at 55%.

## Do's and Don'ts

### Do:
- **Do** read every accent from `var(--line)` so it turns from #e0412e to #7ff5d2 with the night.
- **Do** keep one flat bone surface per view: the quote panel or the quote card, never both on screen.
- **Do** set headings in Big Shoulders Display 800 uppercase at line-height 0.92, and the phone number in 900 with tabular figures.
- **Do** put text over the 3D yard behind ink scrims and soft ink text-shadow, never inside boxes or cards.
- **Do** keep corners at 2px and dividers at 1px bone 14% on ink.
- **Do** give every story stage one real measurement and one exit to its service page.
- **Do** keep focus visible: a 2px Glow Aqua outline at 3px offset on ink, String Line Red on bone.

### Don't:
- **Don't** let red glow, or add a second accent colour beside the line.
- **Don't** add bone or tinted cards over the yard; the quote card is the single floating layer.
- **Don't** set body, labels or buttons in uppercase or in the display face.
- **Don't** round corners beyond 2px or add pill shapes.
- **Don't** add shadows to surfaces that sit in page flow.
- **Don't** replace the rendered yard with stock driveway photography; real job photos belong in the job files grid, never shown above their native width.
