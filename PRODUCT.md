# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Curious listeners who want to explore how music sounded in different places and eras, without needing prior expertise. The site also has to stand out as a portfolio piece. Either way, every screen should surface interesting, useful details (genres, artists, decade context, coordinates, sources), not just atmosphere.

## Product Purpose

Chronotune is a browser-based atlas of music history: rotate a textured Earth, pick a country, choose a decade, read short editorial context, and listen. Success is a first-time visitor understanding within seconds that they can travel by place and time, and leaving with something specific they learned.

## Positioning

Music discovery organised by geography and decade on an interactive globe, with editorial context that refuses to fill gaps with guesses: unverified places are shown as "being traced", not invented.

## Operating Context

Desktop and laptop browsers first, also tablets and phones. Static site served over HTTP; no backend.

## Capabilities and Constraints

- Plain HTML, CSS and JavaScript ES modules; no framework and no build step. Three.js r186 is vendored locally; topojson-client, d3-geo, world-atlas and Google Fonts load from CDNs.
- Interactive globe with lat/lon picking mapped to world-atlas country polygons; any country can be selected.
- 10 countries have editorial notes (UK, US, Brazil, Japan, India, France, Nigeria, South Africa, Mexico, Jamaica); others show an honest "being traced" state.
- 13 decades, 1900s to 2020s, each with one line of context.
- Search (countries, artists, genres, decades), saved discoveries in localStorage, about dialog.
- Audio: native audio controller with loading, buffering, error, seek, volume and auto-advance. Current tracks are three SoundHelix technical previews, not a historical catalogue, and must be labelled as such.
- Planned later stages, not to be faked now: real song catalogue, comparison mode, globe-anchored connector panels, custom cursor.

## Brand Commitments

- Name: Chronotune (formerly Periodify); use this exact spelling in all UI.
- Binding visual direction from the owner: cinematic, dark, editorial; near-black/charcoal and muted midnight-blue ground, warm ivory type, restrained muted gold accent, occasional muted amber or red highlight. No neon, no excessive gradients or glow.

## Evidence on Hand

- Earth textures, icon sprite and SVG/PNG icons in `assets/` and `radiooo-assets/`.
- No real album artwork, songs, testimonials or usage data exist. Do not fabricate them.

## Product Principles

1. Place and time are the navigation; every control serves choosing one or the other.
2. Truthful archive: label previews as previews and unresearched places as pending.
3. Detail rewards curiosity: show the specific fact, not a mood.
4. The globe stays responsive on ordinary laptops.

## Accessibility & Inclusion

Keyboard and touch access to every control, visible focus, reduced-motion support, and a non-drag path (search, decade list) to everything the globe can reach.
