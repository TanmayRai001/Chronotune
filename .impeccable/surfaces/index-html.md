---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface: Chronotune home + explore (index.html)

Scope: the single-page app shell (hero globe, decade timeline, station details, player, context and tracks, search, saved, about). Mode: Experience (the globe instrument leads), with a clear first action (pick a place, a decade, press play).

Audience/job: curious listeners and portfolio visitors; they should learn something specific within one viewport. Constraints: plain HTML/CSS/JS, keep every feature and the honest preview labelling, 13 decades, existing country data only.

## Direction contract

THESIS: Chronotune is a listening instrument tuned by place and time. The globe sits dead centre as the dial, flanked by the question on the left and the tuned station's facts on the right, with time running as a ruled horizontal timeline beneath it. It refuses the split hero (copy left, globe right) and any card grid.

OWN-WORLD: Near-black ground with one midnight-blue field pooled behind the globe; warm ivory type; muted gold for the single actionable thing per cluster (selected decade, play disc, focus); amber only for live playback; muted red only for errors. Bodoni Moda (didone, the face of record sleeves and concert bills) for display and decade numerals; Schibsted Grotesk for UI and reading, tabular numerals for times and coordinates; no monospace. 1px ivory hairlines, two static hairline rings around the globe, flat surfaces, drawn SVG icons only.

STORY: The visitor sees the Earth and the question, reads what the current station holds (country, coordinates, genres, artists, decade note), drags or clicks to change place, scrubs the timeline to change time, presses play, and scrolls into the context spread and preview list.

FIRST VIEWPORT: Top bar: Chronotune wordmark left, text nav centre-right (explore, search, saved), status and about right. Middle: globe centred at about 62vh with rings; question + lede in a narrow left column; station panel in a right column with Listen and Read context actions. Bottom: full-width decade timeline with year ticks and a large Bodoni numeral for the selected decade, then the player bar.

FORM: Pinned direction from the owner's brief and references (QQ centred globe, Henge editorial serif, Magnum horizontal timeline, Sound House player). seed: none (pinned) "near-black/charcoal and midnight-blue ground, warm ivory type, muted gold accent, rare amber/red highlights; a centred globe hero (the QQ reference), editorial serif display type (Henge), a horizontal timeline with a large selected decade (Magnum), and a premium player bar (Sound House)" (confirmed by the owner: "Build that direction"). Signature interaction: decade change slides the gold indicator along the ruled timeline while the large numeral rolls to the new decade and the station facts cross-fade; playback turns the cover disc and lights the amber state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
