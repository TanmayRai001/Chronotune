---
name: Chronotune
description: A listening instrument tuned by place and time.
colors:
  ground: "#08090c"
  ground-raised: "#0c0f14"
  surface: "#0b0e13"
  surface-hi: "#121820"
  midnight: "#13223a"
  midnight-pool: "#20385e"
  ivory: "#ece4d3"
  ivory-dim: "#bdb5a5"
  mute: "#8c8679"
  faint: "#5c584f"
  line: "rgba(236, 228, 211, 0.11)"
  line-strong: "rgba(236, 228, 211, 0.22)"
  gold: "#c8a96e"
  gold-hi: "#dcc08a"
  gold-lo: "#9e8452"
  amber: "#d68a4b"
  red: "#c4685a"
typography:
  display:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(40px, 4.3vw, 74px)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  display-context:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(44px, 5.2vw, 84px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  numeral:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "46px"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(28px, 2.5vw, 40px)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(22px, 2vw, 28px)"
    fontWeight: 400
    lineHeight: 1.32
  body-lede:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1
  label:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
rounded:
  dialog: "6px"
  pill: "999px"
  circle: "50%"
spacing:
  gutter: "clamp(18px, 3.6vw, 56px)"
  topbar: "72px"
  band: "108px"
  player: "80px"
  stage-gap: "clamp(24px, 3vw, 56px)"
  section: "clamp(72px, 9vw, 128px)"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ground}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "0 20px 0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.gold-hi}"
  button-primary-active:
    backgroundColor: "{colors.gold-lo}"
  button-text:
    textColor: "{colors.ivory}"
    typography: "{typography.ui}"
    padding: "6px 0"
  button-outline:
    textColor: "{colors.ivory-dim}"
    rounded: "{rounded.pill}"
    padding: "0 16px 0 13px"
    height: "38px"
  icon-button:
    textColor: "{colors.ivory-dim}"
    rounded: "{rounded.circle}"
    size: "38px"
  nav-item:
    textColor: "{colors.ivory-dim}"
    rounded: "{rounded.pill}"
    padding: "0 15px"
    height: "34px"
  nav-item-active:
    textColor: "{colors.ivory}"
  play-button:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ground}"
    rounded: "{rounded.circle}"
    size: "48px"
  track-play:
    textColor: "{colors.ivory}"
    rounded: "{rounded.circle}"
    size: "38px"
  player-bar:
    backgroundColor: "{colors.surface}"
    height: "{spacing.player}"
    padding: "0 {spacing.gutter}"
  about-dialog:
    backgroundColor: "{colors.ground-raised}"
    textColor: "{colors.ivory}"
    rounded: "{rounded.dialog}"
    padding: "44px 44px 40px"
  toast:
    backgroundColor: "{colors.surface-hi}"
    textColor: "{colors.ivory}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
---

# Design System: Chronotune

## Overview

**Creative North Star: "The Tuning Dial"**

Chronotune is a listening instrument tuned by place and time. The Earth sits dead centre as the dial, held by faint hairline rings inside a single pool of midnight blue; the question stands on its left flank, the tuned station's facts on its right, and time runs beneath it as a ruled horizontal timeline with a large didone numeral for the selected decade. A flat player bar closes the frame. Everything else stays near-black, thin and quiet so the globe and the type carry the room.

The register is cinematic and editorial: record-sleeve didone display over a plain, precise grotesk, warm ivory on near-black, 1px ivory hairlines in place of boxes, and one muted gold mark per cluster that tells the eye what to touch. Surfaces are flat. Depth comes from the midnight pool, a sparse static star dust masked around the globe, and the textured Earth itself (smooth polar ice band, no sun glint, no atmosphere rim by default). Density is moderate: every viewport surfaces specific facts (country, coordinates, genres, artists, decade note, sources), never mood alone.

Confirmed rejections from the owner's direction: no split hero (copy left, globe right), no card grid, no neon, no excessive gradients or glow, no monospace.

**Key Characteristics:**
- Centred globe dial, flanked by copy and station columns, timeline ruled beneath.
- Near-black ground, one midnight pool, warm ivory type in four steps.
- Muted gold as the single actionable element per cluster; amber for live playback only; muted red for errors only.
- Bodoni Moda for display and decade numerals; Schibsted Grotesk for UI and reading; tabular figures where numbers tick or compare.
- 1px ivory hairlines and pill or circular controls; flat surfaces; drawn SVG icons on a 24px grid at 1.5 stroke.

## Colors

A nocturnal palette: near-black grounds, one deep midnight blue, warm ivory type, and three rationed accents each with exactly one job.

### Primary
- **Muted Record Gold** (`gold`): the one actionable thing per cluster: the selected-decade indicator and dot on the ruler, the play disc, the primary button, the focus ring, the text-button arrow, the active nav icon, range fills, text selection, the wordmark dot. Lifts to **Pale Gold** (`gold-hi`) on hover and settles to **Burnished Gold** (`gold-lo`) on press and for underline and saved-state borders.

### Secondary
- **Lamp Amber** (`amber`): live playback only: the player status text while playing and the equalizer bars beside a playing track.

### Tertiary
- **Muted Brick Red** (`red`): errors only: player status on error and the status dot when the Earth fails to load.

### Neutral
- **Night Ground** (`ground`): page background, text on gold.
- **Raised Night** (`ground-raised`): saved sheet and about dialog.
- **Player Night** (`surface`): the fixed player bar.
- **Lifted Night** (`surface-hi`): toast.
- **Midnight** (`midnight`) and **Midnight Pool** (`midnight-pool`): the single radial field pooled behind the globe, sized to it (centre at 60% of the pool tone, fading through midnight to transparent).
- **Warm Ivory** (`ivory`): primary text, headings, active labels.
- **Dim Ivory** (`ivory-dim`): ledes, secondary text, resting controls.
- **Mute** (`mute`): labels, dt terms, captions, times, year labels.
- **Faint** (`faint`): idle status dot, scrollbar.
- **Hairline** (`line`) and **Strong Hairline** (`line-strong`): every divider, border and ruler; strong for control borders, the station rule and the ruler baseline.

### Named Rules
**The One Gold Rule.** Each cluster (station panel, timeline, player, track row) carries exactly one gold element at rest. Gold means "act here"; it never decorates.

**The Live Amber Rule.** Amber appears only while audio is actually playing. If nothing is playing, there is no amber on screen.

**The Red Means Broken Rule.** Red is reserved for failure states. Pending or unresearched places are shown in mute, never red.

## Typography

**Display Font:** Bodoni Moda (with Didot, Bodoni 72, Georgia)
**Body Font:** Schibsted Grotesk (with Helvetica Neue, Arial)

**Character:** A high-contrast didone, the face of record sleeves and concert bills, set large and tight against a sober, slightly condensed grotesk that handles every control and fact. Both load from Google Fonts; there is no monospace.

### Hierarchy
- **Display** (400, clamp(40px, 4.3vw, 74px), 1.02, -0.02em): the hero question; balanced wrap.
- **Display Context** (400, clamp(44px, 5.2vw, 84px), 1.0, -0.025em): the context spread title.
- **Numeral** (400, 46px, 1.08, -0.02em): the selected decade readout; rolls vertically on change.
- **Headline** (400, clamp(28px, 2.5vw, 40px), 1.06): station country; also tracks heading, footer line, saved and dialog headings in the same register at 26 to 40px.
- **Title** (400, clamp(22px, 2vw, 28px), 1.32): the decade note pull-quote, led by a 40px gold hairline; search results and saved items at 20 to 22px.
- **Body Lede** (400, 16px, 1.55): hero lede (30ch) and context subhead; context deck at clamp(17px, 1.45vw, 20px), 1.6, 38em.
- **Body** (400, 15px, 1.5): station note (36ch), facts, track titles at 500.
- **UI** (500 to 600, 13.5 to 14px): buttons, nav, now-playing title.
- **Label** (400, 12 to 13px, sentence case): dt terms, meta, captions, times, decade labels; tabular figures for times, ranges, decade labels, track indices and stats.

### Named Rules
**The Didone For Record Rule.** Bodoni Moda is for things you would print on a sleeve: the question, places, decades, quotes, headings. Every control and fact is Schibsted Grotesk.

**The Sentence Case Rule.** Labels are small, sentence case and mute. No uppercase tracking, no mono caps, no kickers above headings.

## Layout

A centred-dial stage inside a full-viewport hero: grid rows of top bar (72px), stage (flexible), timeline band (about 108px), with the fixed 80px player beneath. Side padding is the gutter, clamp(18px, 3.6vw, 56px). The stage is three columns, copy / globe / station, with the globe column sized to the space left after top bar, band and player (clamp 300px to 680px, capped at 46vw). The copy column caps at 25rem, the station at 22rem. The timeline is an 11rem readout beside a 13-segment ruler with yearly minor ticks and decade major ticks.

Below the hero, the context spread is a 7fr / 5fr two-column editorial grid (max 1320px) with generous section padding, clamp(72px, 9vw, 128px), then a hairline-topped footer.

Responsive tiers:
- **1101px and wider:** three-column stage as above.
- **Short laptops (1101px+ and 800px tall or less):** top bar 64px, band 96px, player 74px; tighter hero type and station spacing; numeral 40px.
- **721 to 1100px landscape:** three columns kept, narrow copy flank (0.72fr) and wider station flank (1.28fr), globe up to 420px; hero stats and footnote hidden; facts stack term over value.
- **1100px and narrower, portrait:** globe on top spanning both columns, then copy and station side by side; context becomes one column; ruler scrolls horizontally with snap and an edge fade.
- **720px and narrower (phone):** stacked copy, globe, station; icon-only nav pill; scrolling ruler (66px per decade) with both edges faded; numeral 38px beside its range; two-row player (track and controls, then full-width progress), volume hidden.

## Elevation & Depth

Flat by default. Depth is atmospheric, not structural: the midnight pool behind the globe, static star dust masked around it, and three concentric hairline rings (one dotted at 0.2 opacity, two solid at 0.07 and 0.04) give the dial its space. Shadows appear only on floating layers and on the primary button's hover.

### Shadow Vocabulary
- **Hover settle** (`0 8px 20px -10px rgba(0, 0, 0, 0.9)`): primary button hover only.
- **Sheet edge** (`-24px 0 60px -30px rgba(0, 0, 0, 0.8)`): saved sheet.
- **Dialog float** (`0 30px 80px -20px rgba(0, 0, 0, 0.85)`): about dialog.
- **Toast float** (`0 10px 30px -12px rgba(0, 0, 0, 0.9)`): toast.
- **Ground knockout** (`0 0 0 3px` ground): separates the gold indicator dot from the ruler line.

### Named Rules
**The No-Glow Rule.** Shadows are soft black falloffs beneath floating layers. Nothing glows: no coloured shadows, no bloom, no atmosphere rim on the Earth by default.

## Shapes

Round controls on straight rules. Every interactive control is a pill (999px) or a circle (50%): primary button, outline button, nav pill and items, icon buttons, transport, play disc, track play, toast. Panels and sections are not boxed at all; they are separated by 1px hairlines. The about dialog is the only rectangle with a corner (gently curved, 6px). The ruler segments are square. The record cover is a flat drawn disc: dark vinyl, one groove hairline, a label in the place's palette colour, a spindle hole and a small ivory marker that makes the turn readable.

## Components

### Buttons
- **Shape:** pill (999px).
- **Primary:** gold fill, ground text, 14px/600, 44px tall, a filled 15px icon leading. Hover lifts to pale gold with the hover settle shadow; press scales to 0.97 and settles to burnished gold. One per cluster.
- **Text button:** ivory 14px/500 with a gold 16px arrow trailing; hover turns the label pale gold and nudges the arrow 3px right. Used for secondary actions (Read the context, Close, Collapse).
- **Outline (save):** 38px pill, strong hairline border, dim ivory; hover border goes gold; pressed state turns text and filled heart gold with a burnished border.
- **Icon button:** 38px circle, strong hairline border; hover border goes gold; press scales to 0.94.

### Navigation
- **Style:** a hairline-bordered pill of text items (Globe, Context, Search, Saved), each a 34px pill with a 16px mute icon. Hover adds a 5% ivory wash; active adds a 9% wash, ivory text and a gold icon. Phones collapse to icon-only 38px items with visually hidden labels.

### Timeline Ruler (signature)
- A strong hairline baseline across 13 equal decade segments, each with ten minor year ticks and a taller major tick at its start, decade label below in mute (selected in ivory 600). A 3px gold bar with a 9px gold dot marks the selection. On decade change the indicator slides along the ruler (640ms, expo-out), the large numeral rolls in from the direction of travel (420ms), and the station body cross-fades up (380ms). Motion was specified but not verified from stills in the finish review.

### Station Panel
- Topped by a strong hairline: country in headline didone, coordinates and decade in label grotesk split by a short vertical hairline, a note, then a term/value fact list (7.5rem terms in mute). Pending places drop values to mute. Ends with the primary button and a text button.

### Player Bar
- Fixed, flat Player Night surface under a hairline. Drawn record cover (spins at 5.4s per turn only while playing), title, artist and status (mute, amber while playing, red on error), transport circles around a 48px gold play disc with a gold spinner arc while loading, a progress range and a volume range. Ranges are 3px tracks with gold fill and a 13px ivory thumb that grows on hover.

### Track Rows
- 72px rows divided by hairlines: tabular index, title and artist, year, and a 38px circular play button. Hover washes the row and turns the play ring gold; the playing row fills the ring gold and tints its title pale gold, with three amber equalizer bars.

### Inputs / Fields
- **Search:** a borderless field over a strong hairline that turns gold on focus, with didone input text at clamp(28px, 4.6vw, 50px) and a gold caret.

### Sheets, Dialog, Toast
- Saved sheet slides in from the right on Raised Night with a hairline left edge. The about dialog is Raised Night with a strong hairline and 6px corners over a 72% dark backdrop. The toast is a lifted pill above the player.

## Do's and Don'ts

### Do:
- **Do** keep the globe centred as the dial with the question and the station flanking it; time runs as a horizontal ruler beneath.
- **Do** give each cluster exactly one gold element, and use gold-hi on hover and gold-lo on press.
- **Do** reserve amber for audio that is playing and red for failures.
- **Do** set places, decades, quotes and headings in Bodoni Moda, and every control and fact in Schibsted Grotesk with tabular figures where numbers tick.
- **Do** separate content with 1px ivory hairlines (0.11, or 0.22 for control borders and key rules) instead of boxes.
- **Do** draw icons as SVG on the 24px, 1.5-stroke sprite grid.
- **Do** label previews as previews and pending places as being traced, in mute.

### Don't:
- **Don't** split the hero into copy left and globe right, or lay content out as a card grid.
- **Don't** use neon, coloured glows, bloom or extra gradients; the midnight pool is the only field.
- **Don't** introduce a monospace face, uppercase tracked labels or kickers above headings.
- **Don't** use gold for decoration, or put two gold elements in one cluster.
- **Don't** add drop shadows to flat surfaces; shadows belong to floating layers only.
