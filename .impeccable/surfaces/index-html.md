---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["services","projects.html","contact.html"]
---

# Surface: JJ's Concrete & Limestone website (story homepage + service, projects, contact pages)

Mode: Persuade. Code-led (no image generation). Chosen sketch: `.impeccable/questions/sketch-glowline.html`. Quality bar: `.impeccable/reference/neon-board.png`, `.impeccable/reference/neon-hero.png`.

Audience: Perth Hills / metro homeowners on a phone in the evening, plus builders. Job: see that one crew does the whole yard, trust them, call John or request a free quote.
Constraints: photoreal 3D, user-pinned ("has to look realistic... not cartoonish... not a simulation"): scanned CC0 PBR textures, real HDRI light, soft sun shadows, filmic tone mapping. Story is short (5 beats, finished in under a minute on a phone). No invented testimonials, years, job counts or customers. The example yard is labelled as a rendered example.

## Direction contract

THESIS: One continuous line runs through the whole job. A red builder's string line sets out a bare Hills block at dawn, carries every stage (dig, wall, pour, fence) and ends as JJ's glow-in-the-dark path at night. This replaces the category default of a driveway photo hero over six service cards.

OWN-WORLD: A photoreal 3D backyard (scanned sand, Perth limestone block, liquid limestone, Colorbond) under a real sky that moves from dawn to night across the scroll. The UI sits in night ink #0E1116 and bone #F3EFE6. The string line is red #E0412E by day and the glow is aqua #7FF5D2 by night, and that line is the only stroke that travels through the layout. One calm bone quote panel is the only flat surface. Display: Big Shoulders Display, heavy condensed caps. Body: Hanken Grotesk.

STORY: The visitor watches one example yard built in five numbered stages. Each stage carries one real measurement and a numbered exit to its service page. They come away believing one crew handles the whole yard, and they call 0400 247 838 or send a quote request.

FIRST VIEWPORT: A full-bleed 3D Hills block at dawn, with the string line and pegs across the sand. The headline "From bare sand to a yard that glows." sits top-left at about 120px in heavy condensed caps, "glows" in aqua. The bone quote panel sits bottom-right with John's number at display size and a Get a free quote button. The stage rail 01–05 runs bottom-left. The nav carries the wordmark and the tap-to-call number.

FORM: Hand-bent neon circuit (dealt challenger, bolder re-roll lead) fused with the string line and glow concrete. Raises: one calm panel (festival hoarding); numbered exits (ANSI BBS); one measurement per stage (oscilloscope). seed:92e06cd09cfd0d4e

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature interaction: scroll scrubs the job; the sun physically moves and sets, and at the last stage the glow path ignites under bloom while the page's guide line turns from string red to glow aqua.
Motion grammar: camera dollies on eased scroll scrub, materials change state in place (sand sinks level, blocks set course by course, slab pours along a moving front and dries from wet sheen to matte, fence panels rise), no decorative hover motion.

## Unresolved
- Quote form endpoint (no backend given). The form composes an email to john@ until an endpoint exists.
