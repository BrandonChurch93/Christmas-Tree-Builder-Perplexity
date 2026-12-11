# 04 · The look

Project: Christmas Tree Builder.

## 1. The bar

Brandon, Dec 10, 2026, 9:54 AM MT: "The goal here would be to make something hyper realistic that looks awesome and runs a web browser just like our snow globe." And: "a cinematic film, showing it off all that beautiful hyper realism zoomed in shots on the bristles and the ornaments".

On the reference pictures, Dec 10, 2026, 12:50 PM MT: "everything looks great to me!"

- The approved images (`kit/06-ASSETS.md`) are the bar made concrete. When words and an approved image disagree, the approved image wins except on settled differences.
- See `kit/shared/HOUSE-RULES.md`, Seeing the work (rules 3 to 3c): aim is 9, minimum is 7; a 7 matches at least the weakest picture from work Brandon has called done, with no open severe fault, and a 9 beats all of it; Brandon's eye beats critic scores.
- Never: a cartoon tree, a painterly tree, a green cone with a noise texture, flat needle cards that read as cards, plastic ornaments, a web 3D demo look, an empty void, evenly lit and flat, haze laid over everything, lights that glow without lighting anything.
- Hook: the first `film.hookSeconds` seconds hold a phone viewer with sound off.

## 2. What sells the subject

Most important first.

- The lights light things. Every bulb throws its colour on the needles round it, on the nearest ornament and on the wire. With the room lamps off the tree lights the floor, the gifts and the wall. This is most of what makes a Christmas tree photograph feel real, and the first thing that gives a fake away.
- Needles are separate. Up close each needle is its own object with a top, an underside, an edge and a tip, and they overlap in depth. From across the room the tree is not a solid: you see into it, the trunk shows between tiers, and the outline is made of twig tips, not a clean cone.
- Glass is glass. A mirror ball holds the room, the fire, the window and the tree, curved correctly, with a darker rim. The cap is crimped metal with a loop, the hook is bent wire, and it hangs plumb under a twig that bends a little.
- Depth of light. Warm fire and lamps against the cold blue window. Deep shadow under and inside the tree, never grey. The floor has a sheen that picks up the tree.
- Imperfection. Needles vary in length and colour; a few are missing; the strand is uneven; ornaments are not on a grid; the skirt has folds; gift ribbons are not symmetrical; old glass is mottled.
- Lens. Shallow focus up close with the lights as soft discs; a slight softness at the frame edge; fine grain. No heavy bloom veil.
- What gives it away: needle shimmer in motion; identical twigs you can count; ornaments that cut into branches; reflections that do not match the room; glow with no falloff; a floor with no contact shadow under the tree.

Study the approved close-ups first: T1c, T2c, T3c, T4c (needles), M1 (the hook, the cap, the discs of light), M2 (the room in the ball), M3 (the bubble light), M4 (foil), M5 (snow).

## 3. The light

- Mood and rig, living room: night. Key is the fire, low at the left, orange and flickering. Fill is two warm lamps. A cold blue rim comes from the window at the back. The tree is its own light and the brightest thing in the frame after the fire. Shadows are deep and warm.
- Cabin: blue hour. The key is the big window, cold and soft; the stove and candles answer warm.
- Studio: black. The colour wheel is the key, hard and saturated, with two narrow spots from above; the floor mirrors it.
- Practical lights: every bulb, the star, the fire, the stove, the candles and the lamps are real lights that illuminate nearby surfaces.
- Lights out: lamps to zero. The fire and the tree carry the picture; the window gives just enough blue to read the room's shape.
- Shadows stay deep without crushing; the tree, the fire and the window read clearly on a phone.

## 4. The lens and camera

- Lens and focus: wides at about a 35 mm look (full-frame terms), the hero at 40 to 50 mm, macros at a 90 to 100 mm look with a very shallow focus. Focus is always on something chosen: a needle tip, the cap, the filament, the reflection.
- In the app the lens is fixed at the hero look; moving closer shortens the focus distance and blurs the room behind.
- Movement feel: slider, crane, dolly, orbit; eased; parallax in every move. Forbidden: flying through branches, spinning faster than a person could turn, handheld shake, zooms that pop.
- Motion blur: shutter `film.shutterDegrees` degrees across frame samples.

## 5. Exposure, tone and colour

- Work in linear light with a filmic tone curve that rolls highlights off softly, and a single grade across the project, locked on the look sample unit: warm in the lights, cool and slightly green-blue in the shadows, reds rich and not orange, greens deep and not neon.
- Blacks are never crushed and whites never clip except bulb cores, the filament, the fire's hottest point, the star and the photo flash.
- Avoid flat dark bands and fine noise that break into blocks under social-media compression. The dark walls need a gradient, not a flat tone.

## 6. Glow

- Bloom only on truly bright sources: bulbs, the star, the fire, candles, the colour wheel, glints. It follows brightness, with a tight core and a soft wide skirt. Never veil the tree or lift the blacks.
- Streaks and rays are for the film's cues and for the fire and the star, small and motivated.

## 7. Grain and banding

- Add fine, even grain after the tone curve and dither before final output so dark gradients never band. Never copy compression artefacts from reference images.

## 8. Samples

- Each computed frame averages its tier's samples in `tiers`, jittered across pixel, lens and shutter. Never lower `tiers.final` for speed; fix the technique instead.

## 9. Diagnostic views

| View | Shows |
| --- | --- |
| `standins` | Every stand-in part in a flat warning colour |
| `ids` | Flat colour per part; for the tree, per level of detail |
| `albedo` | Base colour before lighting |
| `normals` | Surface normals |
| `depth` | Distance from camera |
| `light` | The tree's glow volume and the room's light layers, each alone |
| `hang` | Hang points and their clear radius |
| `cost` | Triangles, draw calls and overdraw as a heat map |
| `focus` | Where the lens is focused and how blurred each pixel is |

## 10. The ladder

After 2 rounds in a row with no gain on a scene (no higher score and no fewer open severe faults), stop tuning and change how it is made [quality-bar.md, rule 16]. After 2 more rounds with no gain following that change, flag it on line 1 of the next status beside the approved picture, ask the quality check question for that scene alone, and move to the next lowest scene [quality-bar.md, rule 17]. Log every rung.

1. Fix camera and framing fit, light rig, or grade against the approved image.
2. Change the technique for the failing part (`kit/03-METHOD.md`).
3. Restage within the approved composition so the weakness is not where the eye lands.
4. Enter the fallback chain (`kit/03-METHOD.md`, The fallback chain).

Symptoms and first moves:

- The tree reads as a solid cone: more gaps between tiers, darker interior, visible trunk, twig tips breaking the outline.
- Needles shimmer in motion: move the level-of-detail switch closer to the camera, thicken far needles and fade them, add samples only last.
- It looks like a game: the lights are not lighting things. Raise the local glow on needles and ornaments before touching bloom.
- Glass looks like plastic: the reflection is too blurred or too dim, or the rim is not darker.
- The room looks empty: light it less evenly; let the corners fall off.
