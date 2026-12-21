# Clothing photo pass - working notes

Goal: ten whole-garment cut-outs on the rail, right side up, no label filling the frame,
clear space between items, one render check per swap.

## Pipeline (proven)
1. Acquire a cloud browser lease on unsplash.com (config-h), search `/s/photos/<slug>`,
   scrape `images.unsplash.com/photo-...` URLs from the page, curl the CDN with
   `?w=700&q=80&fm=jpg&fit=max` into `/tmp/src*/`.
2. Cut out with rembg u2net into `/tmp/cut*/`. Reject any crop where the hanger,
   a hand, a person or a shelf edge survives, and any tight close-up.
3. Pad each cut-out to at least 0.62 width/height aspect on a transparent canvas
   (PIL, centred) so the quad width is honest.
4. Drop into `assets/products/cNN-*.png`, re-render `?instant&c=clothing`, inspect,
   keep only if the rail reads better.

## Targets (reel order, colour first)
| slot | garment | colour |
|------|---------|--------|
| c01 | hoodie / sweater | white |
| c02 | denim jacket | pale blue |
| c03 | windrunner full-zip | red with black panels |
| c04 | long sleeve | neon lime |
| c05 | fleece | royal blue |
| c06 | quilted windrunner | orange-red |
| c07 | oversized hoodie | pale blue |
| c08 | chore jacket | brown |
| c09 | windrunner | black with neon |
| c10 | half-zip fleece | green |

## Acceptance per slot
- whole garment visible, no part cut off by the frame
- upright (no mirrored or rotated logos)
- no brand label dominating the frame
- garment occupies 55-90% of the canvas height after padding
- reads as a garment at 5 m in the rail render

## Known bad now
- c03 red: close-up of fabric, label fills the frame
- c02/c08: a Bershka label reads upside down
- several overlap their neighbours: widen `gap` if the swap makes items wider

## Generator test results (22 Dec)
Pollinations free tier: 1 image per 45 s per network. 768x1024, `?nologo=true&seed=N`.

- "ghost mannequin ... invisible mannequin, no person, no face" -> REJECTED: renders a mannequin body with a blank face.
- "top down flat lay ... laid flat, plain white background, no person, catalogue" -> usable but returns props (bag, watch) around the piece.
- "product photo of a single {colour} {garment} hanging on a wooden hanger, empty, no person, no body, studio white background, catalogue shot" -> WORKS: clean empty hoodie on a wooden hanger, no person. Use this one for all ten slots.

Then: rembg u2net, crop to bbox, pad to 0.42 aspect, save over c01..c10, widen slot to 0.33 and gap to 0.355, render `?instant&c=clothing` at 1000x1020 and measure: rail 0.317, garment height 0.317.
