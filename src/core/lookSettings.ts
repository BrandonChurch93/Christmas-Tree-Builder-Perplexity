// The look settings (quality side). Every tuning value of the look lives here, in one place, so a round of
// tuning changes this file and nothing else. Numbers the kit sets (levels, tiers, sizes of the catalogue)
// stay in config/showcase.json and are read from there.
// Lengths are in metres, colours are linear light (not screen values), angles are in degrees.

import * as exact from './exact';

export type Rgb = readonly [number, number, number];

export interface TwigLevelRule {
  /** Needles for each metre of shoot. */
  density: number;
  /** A needle is drawn this many times its real width, so far needles hold a pixel. */
  widen: number;
}

/**
 * The real parts that can be switched on while the page draws stand-ins by default, and after them the trials: a
 * trial is a variant of a real part that is shown, and answers to its own name (?look=fraser,lights,boughs).
 * Two lists say which trials are kept. LOOK_KEPT is on from the start, without being named (decision (95): the
 * seat, the face and the spot). LOOK_WITH_ALL is the kept list of decision (129): the word `all` switches it on
 * with the three real parts, so the page's Real units switch shows it. `all` switches no other trial on. A kept
 * word still answers to its own name, and a word with a minus before it is switched off.
 */
export type LookPart = 'fraser' | 'room' | 'lights' | 'boughs' | 'size' | 'lap' | 'whorl' | 'pools' | 'lowseat' | 'shoot' | 'midrib' | 'farlight' | 'tuft' | 'needle' | 'topwood' | 'onestem' | 'carry' | 'seen' | 'face' | 'glow' | 'finebulb' | 'spark' | 'gleam' | 'poolgreen' | 'blade' | 'bowroll' | 'bandpaint' | 'comb' | 'keen' | 'lamp' | 'warm' | 'grain' | 'glint' | 'facet' | 'fuller' | 'dot' | 'phone' | 'twiglet' | 'slim' | 'bold' | 'tight' | 'spread' | 'tips' | 'nearlamp' | 'finecard' | 'thinfrom' | 'finewood' | 'thinall' | 'thinfront' | 'lit' | 'greencomb' | 'mildsmooth' | 'keenall' | 'finecut' | 'farfresh' | 'needlesfar' | 'needlespair' | 'needlesease' | 'realbulb' | 'showmotion' | 'microglass' | 'nearneedle' | 'quietbud' | 'twigbrown' | 'nearblade' | 'nearfill' | 'farpaint' | 'restneedle' | 'roundblade' | 'bladegreen' | 'finestready' | 'toplay' | 'paleline' | 'glowlast' | 'lampbody' | 'stipple' | 'bladetip' | 'lampwash' | 'bladebody' | 'bladeslim' | 'lamphue' | 'twigbark' | 'limbbark' | 'limbout' | 'restlift' | 'liftunguarded' | 'liftlow' | 'liftsmall' | 'needlelow' | 'nearclothe' | 'nearunder' | 'neartwig' | 'twigslim' | 'highclothe' | 'hightwig' | 'farpass' | 'restlimb' | 'sparkletwo' | 'farscale' | 'farslice' | 'farshare' | 'lowlimb' | 'lowmove' | 'restdash';
const LOOK_PARTS: readonly LookPart[] = ['fraser', 'room', 'lights'];
export const LOOK_TRIALS: readonly LookPart[] = ['boughs', 'size', 'lap', 'whorl', 'pools', 'lowseat', 'shoot', 'midrib', 'farlight', 'tuft', 'needle', 'topwood', 'onestem', 'carry', 'seen', 'face', 'glow', 'finebulb', 'spark', 'gleam', 'poolgreen', 'blade', 'bowroll', 'bandpaint', 'comb', 'keen', 'lamp', 'warm', 'grain', 'glint', 'facet', 'fuller', 'dot', 'phone', 'twiglet', 'slim', 'bold', 'tight', 'spread', 'tips', 'nearlamp', 'finecard', 'thinfrom', 'finewood', 'thinall', 'thinfront', 'lit', 'greencomb', 'mildsmooth', 'keenall', 'finecut', 'farfresh', 'needlesfar', 'needlespair', 'needlesease', 'realbulb', 'showmotion', 'microglass', 'nearneedle', 'quietbud', 'twigbrown', 'nearblade', 'nearfill', 'farpaint', 'restneedle', 'roundblade', 'bladegreen', 'finestready', 'toplay', 'paleline', 'glowlast', 'lampbody', 'stipple', 'bladetip', 'lampwash', 'bladebody', 'bladeslim', 'lamphue', 'twigbark', 'limbbark', 'limbout', 'restlift', 'liftunguarded', 'liftlow', 'liftsmall', 'needlelow', 'nearclothe', 'nearunder', 'neartwig', 'twigslim', 'highclothe', 'hightwig', 'farpass', 'restlimb', 'sparkletwo', 'farscale', 'farslice', 'farshare', 'lowlimb', 'lowmove', 'restdash'];
/**
 * The trials that are kept and on from the start (decision (95): H8's three, the seat, the face and the spot, as
 * one lay). Each stays a word, so a tool, a test or a page address can switch one off for a comparison.
 */
export const LOOK_KEPT: readonly LookPart[] = ['seen', 'face', 'glow'];
/**
 * The kept list (decision (129)): the trials the word `all` switches on with the real parts. Off with no word.
 * Its eighth word is poolgreen (decision (230), point 2): the hue of the needles beside a bulb, closed at two drawings.
 * Its ninth is bandpaint (decision (261), point 2): the pale line of the needle's under side stands inside its
 * gate only with it.
 * Its tenth and eleventh are comb and keen (decision (288), points 1 and 2): the fir's sharpness, taken together at
 * their first try (the far shoot's picture of strokes, and the light sharpening of the finish pass at 0.4).
 * Its twelfth is spark (decision (306), point 4 (b)): the bulb's form, its third drawing the standing one. At the
 * first view with 600 bulbs at 16 samples it moves each of the bulbs' five numbers toward the approved picture's
 * (lit points 260 to 273 against 344, width at half height 8.0 to 7.0 px against 6.2, burnt core 2.8 to 2.6 px
 * against 1.6, share over 200 6.8% to 5.6% against 4.6%, brightness between 55 to 58 against 63) for 1,200
 * triangles and one draw call.
 * Its thirteenth and fourteenth are lamp and warm (decision (361), point 3, the first and the third thing, taken
 * together): the far glass a small round, pointed at every amount and dimmed by its depth, and a lamp's own light
 * on the needles beside it strong, short and warm with the wide light lowered. At the first view, beads off, at
 * pixel ratio 2 and 4 samples beside the approved picture at its own pixels, at 600 and at 800 bulbs: the burnt
 * core 2.5 and 3.0 px to 1.1 and 1.1 (the approved's 1.1), burnt in 100 31 and 32 to 8 and 8 (15), lit points
 * 129 and 177 to 212 and 241 (773), light and dark in the shoot 0.281 and 0.283 to 0.361 and 0.361 (0.383), the
 * brightest needles 122 and 115 to 138 and 133 (143), the plain green share 57 and 60 in 100 to 45 and 49 (32),
 * the fir between the lamps 64 and 63 to 62 and 61 (60). No triangle, no draw call and no fragment row is added.
 * The fifteenth, by decision (361), point 3, the second thing, with the bar of decision (373), point 3: `grain`,
 * the inside of the shoot (lookSettings.fraser.grainTrial): the far shoot's tone deepened, the stems greened, the
 * black hollows lifted. Its lines stand with its numbers there. No triangle, no draw call and no uniform is added.
 * The sixteenth, by decision (397), point 4, the first cure of its ranking: `glint`, the specks of a lamp's
 * mirror on the needles beside it (lookSettings.fraser.glintTrial). Its lines stand with its numbers there. No
 * triangle, no draw call and no uniform is added.
 * The seventeenth, by decision (397), point 4, the third cure, on by decision (419), point 4: `facet`, the share
 * of a lamp's near light a place of the fir takes (lookSettings.fraser.facetTrial). Its lines stand with its
 * numbers there. No light, no triangle, no draw call and no uniform is added.
 * The eighteenth, by decision (467): `fuller`, the far lamp's own size past 600 bulbs
 * (lookSettings.lights.fullerTrial). Its lines stand with its number there. Nothing at 600 bulbs or under moves;
 * no triangle, no draw call and no uniform is added.
 * The nineteenth, by decision (486), point 3 (b): `dot`, the hold in the smoothing of a one-sample frame (row 139;
 * lookSettings.smooth.dot). Only a frame of one sample moves: a still of more samples never takes its text. No
 * triangle, no draw call and no pass is added; the finish has a second text and one uniform with the word.
 * The twentieth, by decision (506), point 3: `phone`, the lamp on a small picture at the level whose places read
 * no lamp of their own (lookSettings.lights.phoneTrial). Its lines stand with its numbers there. High and Medium
 * do not move by a pixel; no triangle, no draw call, no texture and no shader text is added.
 * The twenty-first, by decisions (539), point 6, (541), point 5 and (542): `slim`, the third make against the
 * fans of the lower boughs (lookSettings.fraser.slim): a long shoot's needles shorter, and small shoots of the
 * drawing's own between the shoots. Its lines stand with its numbers there. Low does not move by a pixel; at
 * Medium and High the fir carries 12,721 far cards more, and no draw call is added.
 * The twenty-second and the twenty-third, by decision (593), point 3: `spread` and `tips`, the pair that makes a
 * lamp's near light on the fir tighter (lookSettings.fraser.spreadTrial and tipsTrial). Their lines stand with
 * their numbers there. Low does not move by a pixel: the near light is not drawn there. At Medium and High no
 * triangle, no draw call, no uniform and no texture read is added. `tight` stays a trial by its own name.
 * The twenty-fourth and the twenty-fifth, by decision (635), points 6 and 7: `finecard` and `thinfrom`, the far
 * shoot's picture from near and the first view's patch (lookSettings.fraser.fineCard and thinFrom). Their lines
 * stand with their numbers there. `finecard` changes no shoot's make: no triangle and no draw call is added, and
 * the fir's two pictures hold 5.0 megabytes more at every level. `thinfrom` takes thin needles from the first
 * view's nearest shoots and gives them far cards: triangles and draw calls go down there, none is added anywhere.
 * The twenty-sixth, by decisions (670), point 2, and (675): `lit`, the tree's light (lookSettings.lights.litTrial):
 * the far light's share on a needle 1.15 and a lamp's near light on the tips beside it at gain 4, the lamp's own
 * dimming as it stands. Its lines stand with its numbers there. Low does not move by a pixel: no place reads a
 * lamp of its own there. At Medium and High no triangle, no draw call, no uniform and no texture read is added.
 * The twenty-seventh, by decisions (667), point 4, and (670), point 3: `finewood`, the wood from near
 * (lookSettings.fraser.fineWood), a standing scar rounded over 0.4 of its cell. Its lines stand with its numbers
 * there. It draws only where a cell is 2 screen dots wide or more: the first view and the view half way in are
 * the same files with it, at 1440x900 ratio 2 and at 3840x2160. No triangle and no draw call is added.
 * The twenty-eighth, by decision (682), point 3: `greencomb`, a room's greens combed
 * (lookSettings.fraser.greenComb). Its lines stand with its numbers there. The fir is not touched by it: only
 * the mantel's greens move, and no triangle and no draw call is added.
 * The twenty-ninth, by decision (723), point 2: `finecut`, a finer cut of a room's greens
 * (lookSettings.fraser.fineCut), at every place and level. The fir is not touched by it, and no triangle and no
 * draw call is added. A page is asked without it by ?look=all,-finecut.
 * The thirtieth, by decision (723), point 2: `mildsmooth`, a milder smoothing of the one-sample frame
 * (lookSettings.smooth.mild), AT HIGH ALONE: under the word all it acts only where the level's detail is at least
 * lookSettings.smooth.mildOffBelow, so Medium and Low are smoothed as they were until they are measured. Asked by
 * its own name (?look=all,mildsmooth) it acts at every level. A page is asked without it by ?look=all,-mildsmooth.
 * The thirty-first and the thirty-second, by decision (769), point 3: `needlespair` and `needlesease`, real needles
 * with the near lamp's paint where far cards stand, and the stop eased (lookSettings.fraser.needlesFar and
 * needlesEase), AT HIGH ALONE, IN A PICTURE OF 1,800 ROWS OR MORE, AT REST: a moving frame, Medium, Low and a
 * phone draw the fir as it rides, to the byte. A kept frame (a film frame, a visitor's kept picture) of that size
 * takes the needles whole at once, its cap by hand. A page is asked without them by ?look=all,-needlespair,-needlesease. * The thirty-third, by decision (792), point 2: `showmotion`, the motions that read (lookSettings.lights.motionTrial):
 * a twinkle, a chase and a fade go near to dark, so they are seen on a strand that burns past white. A steady strand
 * is the same with and without it. A page is asked without it by ?look=all,-showmotion.
 * The thirty-fourth, by decision (811), point 6: `microglass`, the near Micro as a glass lamp
 * (lookSettings.lights.microGlassTrial): the bulbs the pick finds near the lens are drawn round, a clear glass
 * with a small hot core in a round socket. The first view picks none and keeps its bytes; Low picks none.
 * A page is asked without it by ?look=all,-microglass.
 * The thirty-fifth and the thirty-sixth, by decision (831), point 4: `quietbud`, a bud that is a small dark matt
 * knot where an orange bead stood (lookSettings.fraser.quietBud), and `twigbrown`, the stem of a shoot in the red
 * brown of M1's twigs (lookSettings.fraser.twigBrown). Both change the first view's picture. A page is asked
 * without them by ?look=all,-quietbud,-twigbrown; an address that names them beside all draws the same.
 * The thirty-seventh, by decision (849), point 3: `nearblade`, a real needle near the lens painted as its upper
 * face, deep green with a gleam, where two broad pale stripes stood (lookSettings.fraser.nearBlade). The first
 * view keeps its picture (4 of 5,184,000 pixels by one step); from 2 m in the tree is a fuller green. A page is
 * asked without it by ?look=all,-nearblade.
 * The thirty-eighth, by decision (861): `nearfill`, a fill at the lens: the room's light on a real needle near the
 * lens times a number, where the bare fir stood dark green on black an arm's length away
 * (lookSettings.fraser.nearFill). The first view keeps its picture. A page is asked without it by
 * ?look=all,-nearfill.
 * The thirty-ninth, by decision (909), point 4: `restneedle`, the fir's lighter make at the full make's number of
 * needles, and more shoots in it in a frame at rest at High (lookSettings.fraser.restNeedle). A frame at rest stays
 * under 3,200,000 triangles; a move keeps its bound. A page is asked without it by ?look=all,-restneedle.
 * The fortieth and the forty-first, by decision (910), point 2: `roundblade` and `bladegreen`, the near blade round
 * across its breadth and in a deep green with some blue (lookSettings.fraser.roundBlade, bladeGreen). Both act with
 * nearblade alone, within its distance. The first view keeps its picture to the last pixel. A page is asked
 * without them by ?look=all,-roundblade,-bladegreen.
 * The forty-second, by decision (931), point 1: `toplay`, a share of the upper needles of the two near makes laid
 * over the twig, shorter and leaning forward (lookSettings.fraser.topLay). Not one triangle more; the first view
 * keeps its picture to the last pixel. A page is asked without it by ?look=all,-toplay.
 * The forty-third, by decision (940), point 3: `glowlast`, the glow about a near lamp drawn after the strand's wire
 * (lookSettings.lights.glowLast), at every level. The first view keeps its picture to the last pixel; a near view
 * with a lit lamp moves. A page is asked without it by ?look=all,-glowlast.
 * The forty-fourth, by decision (946), point 3: `paleline`, the near blade's two under lines paler and broken into
 * dots as on M1 (lookSettings.fraser.paleLine), wherever the word nearblade paints. The first view keeps its
 * picture to the last pixel; a view from close with the lens looking up moves. A page is asked without it by
 * ?look=all,-paleline.
 * The forty-fifth, by decision (961), point 3: `stipple`, the needle's mend (lookSettings.fraser.stipple): on a near
 * blade whose face is 12 pixels broad or more the two under lines are two fine bands of dots beside a green rib,
 * silver grey, in place of the pale line's dashes. The first view keeps its picture to the last pixel; a near
 * view moves. A page is asked without it by ?look=all,-stipple.
 * The forty-sixth, by decision (969), point 3: `lampbody`, the lamp's own body as its third drawing
 * (lookSettings.lights.lampBody): the lamps the pick finds near the lens are clear glass that is seen through, with
 * a filament, a lit rim and a moulded socket. The lamps of the middle and the far makes are not touched, and Low
 * draws no near glass lamp. A page is asked without it by ?look=all,-lampbody.
 * The forty-seventh, by decision (981), point 4: `lampwash`, the glow's wash in a burning glass
 * (lookSettings.lights.lampWash): the lamp's own light laid over the clear middle of its glass, under the edge's,
 * by paint alone, with no triangle and no draw more. A page is asked without it by ?look=all,-lampwash.
 * The forty-eighth, by decision (974), point 4: `bladetip`, the blade's end (lookSettings.fraser.bladeTip): a near
 * blade 4 pixels broad or more narrows over its last tenth to a blunt rounded tip, by paint alone, with no triangle
 * and no draw more. A page is asked without it by ?look=all,-bladetip.
 * The forty-ninth, by decision (1017), point 2: `bladebody`, the near blade as a body
 * (lookSettings.fraser.bladeBody): a ridge, darker edges and a shaded side in the green of a near blade 4 pixels
 * broad or more, and a lamp's gloss line in the blade's own green, by paint alone, with no triangle and no draw
 * more. A page is asked without it by ?look=all,-bladebody.
 * The fiftieth, by decisions (989), point 6, and (1017), point 3: `lamphue`, the glow's wash in the lamp's own
 * colour (src/world/lights/microglass.ts): the wash of the word lampwash was the lamp's colour paled by 0.3 toward
 * white, and a red or an orange glass read pale inside; with the word it is the lamp's colour itself. It stands on
 * the word lampwash and is nothing without it. A page is asked without it by ?look=all,-lamphue.
 * The fifty-first, by decisions (1020), points 2 and 3, and (1041), point 4: `twigbark`, the twig's bark from near
 * (lookSettings.fraser.twigBark): round specks, dark and light, laid on the wood of a twig 3 pixels broad or more
 * and within 2 m of the lens, its under side darker and its tint a red brown, by paint alone, with no triangle and
 * no draw more. A page is asked without it by ?look=all,-twigbark.
 * The fifty-second, by decisions (1041), point 7, and (1047), point 5: `limbbark`, the limb's bark from near
 * (lookSettings.fraser.limbBark): the twig's specks on a near limb, its own tint and round, by paint alone, with no
 * triangle and no draw more. A page is asked without it by ?look=all,-limbbark.
 * The fifty-third, by decisions (1179), point 2, and (1182), point A: `restlift`, the nearer needles lifted at rest
 * (lookSettings.fraser.restLift): in a resting frame of the live page where no study of real needles stands (a
 * level under High, or a picture of fewer rows than the study asks), the thin make's cap is lifted as far as the
 * page's own count leaves room under the bound of High, the same at every level (decision (1187), point A 1), and
 * comes in by the eased stop. A moving frame and a kept frame (a film's, a capture's) are drawn as without it, to
 * the dot. A page is asked without it by ?look=all,-restlift. A guard by time stands over it (decision (1187),
 * point A 2): the trial word `liftunguarded`, off and outside the word all, holds that guard off, for a proof on a
 * card where every frame is slow.
 * THE THIN MAKE AT HIGH ALONE (decisions (1228), point B 2, (1239), point C 5, and (1240), points C 1 and C 2; the
 * fault of decision (1227)). Drawn Dec 18 at the nearest view of a picture 390 by 844 at Low, turned a quarter to
 * the side: the 144 shoots nearest the lens rode in the thin make and stood as bare brown stems in the middle of
 * the view, since a picture of one sample a dot cuts away needles under a dot wide; the 8,849 far cards round them
 * showed their needles. In the first picture at rest the lift's 1,681 shoots with their body stood as a flat green
 * over the upper third. With every shoot a far card the view is whole, moving and at rest, for 7,632 triangles
 * fewer. So at a level that asks less detail than fraser.thinFromDetail (Medium and Low, the levels of one sample
 * a dot) no shoot rides in the thin make and none is lifted at rest; High keeps both. The trial word `liftlow`, off
 * and outside the word all, gives both back to Medium and Low as they were: ?look=all,liftlow.
 * NO NEEDLE MAKE AT LOW (decisions (1265), point 5, and (1267), point 3). Drawn Dec 18 at the same view at Low
 * in the pictures a phone draws (ratio 1.25 and 2; the pictures above were at ratio 1, where no shoot is near
 * enough in dots for the lighter make): 4 to 10 shoots at 1.25 and 38 at 2 rode in the lighter make and stood as
 * bright stems over a flat dark patch, each with its needles, a fine dark herringbone at their true breadth, among
 * far cards that paint broad pale needles over their stems. With those shoots far cards too the view is whole at
 * 1, 1.25 and 2, moving and at rest, for 1,556 to 14,828 triangles fewer. So at a level that asks less detail than
 * fraser.needleFromDetail (Low, the level of a touch page on a phone; decision (1274), point 4) no shoot
 * rides in the full or the lighter make either: at Low every shoot is a far card. The
 * trial word `needlelow`, off and outside the word all, gives those two makes back: ?look=all,needlelow.
 * AND NONE AT MEDIUM (decisions (1355) and (1367), point 2). Drawn Dec 18 at Medium at the nearest view, moving,
 * in a tablet's picture (834 by 1194 at ratio 2) and a laptop's (1366 by 768 at ratio 1), at two turns each: some
 * 90 shoots rode in the full or the lighter make and stood as bare red-brown stems before the cards. With those shoots far
 * cards the stems are clothed, for 35,088 to 48,848 triangles fewer; the near shoots stand broader, paler and
 * softer. At the first view nothing changes (every shoot is a card there already: 0 of 3,983,184 dots differ).
 * So every Medium is under the setting, by any pointer; High keeps the makes, and with it every kept frame.
 * KNOWN AND NOT CURED: a far card seen on its edge draws as a hairline one row of dots high; it stood before this.
 * THE NEAR SHOOT CLOTHED (decision (1446), points 4 and 5; a TRIAL, the word `nearclothe`, off and outside the
 * word all). The cards cured the bare stems at Medium and left the nearest shoots broad, pale and soft: at own dots
 * a card reads as no needle. With the word, at Medium alone and on the fir alone (never a room's greens), the
 * nearest shoots ride in the full and the lighter make again by the caps that stand, and their stem is clothed by
 * paint: its wood colours are turned toward the needle's deep green (fraser.nearClothe), as a stem that stands in
 * its needles' shade. No triangle more than the makes had before the cards, and no row of a shader: the paint is
 * three colours given to the make. High, Low and every kept frame are under none of it: ?look=all,nearclothe.
 * THE CARD UNDER AND THE TWIG PAINTED (decision (1465), points 4 to 7; two TRIALS more, off and outside the word
 * all). Drawn Dec 18: with nearclothe a painted stem stood dark in its needles, but the limb's own tube under a
 * shoot (one year's wood, grow.ts: a shoot lies along it) stood bare and red-brown, thicker than the stem, where
 * c67's card had covered it. `nearunder` (with nearclothe alone): a shoot that rides in the full or the lighter
 * make is drawn as its far card too, under its needles, so the card covers stem and tube as it does in c67; a
 * card's triangles a shoot more. `neartwig` (a word of its own, Medium alone, the fir alone): the limb tubes a
 * shoot lies along are drawn with the bark's own program and their two bark colours turned toward the needle's
 * green (fraser.nearTwig); no triangle more, no row of a shader. ?look=all,nearclothe,nearunder,neartwig.
 * `twigslim` (the fourth step, decision (1479); with neartwig alone): a painted tube is drawn thinner than a
 * needle is wide (fraser.twigSlim). ?look=all,nearclothe,neartwig,twigslim.
 * ON WITH THE WORD ALL (decision (1536), points 4 to 6): nearclothe, neartwig and twigslim are words of the word
 * all from here, so a visitor at Medium with no address word gets the make on the fir. nearunder stays a trial, off
 * and outside all. Low and High are under none of it, as before; a film frame and a kept frame are drawn at High's
 * ask, so none takes it. ONE WORD TURNS THE MAKE OFF: ?look=all,-nearclothe. The painted twig and its thinner tube
 * act only where nearclothe is on (fraser.ts, nearTwigged), so without it Medium is every shoot a far card and the
 * limbs' one mesh again, as before the make.
 * THE STEM CLOTHED AT HIGH ON A LIVE PAGE (decision (1590), point 1; a TRIAL, the word `highclothe`, off and
 * outside the word all). Drawn Dec 18 at High at the nearest view of a picture 1440 by 900: 720 near shoots stood
 * with their red-brown stems bare among the needles, 13 to 14 dots in 100 red-brown in two boxes of fir, since the
 * paint above is shut to Medium for the film's sake. With the word, at a level's own ask of
 * fraser.needleFromDetail or over (High; a lower level's rest that is sorted by High's ask is left as it is, see
 * fraser.highClothe.lowerRest), on the fir alone, a frame that the page's live loop has marked (a move or a rest)
 * paints the stem as nearclothe does, by numbers of its own (fraser.highClothe), and the stem takes no
 * near light of a lamp. A KEPT frame (a film frame, a pin, a capture's still) and a frame no loop marked are drawn
 * as without the word, to the dot: the capture page marks none. No triangle, no draw and no row of a shader more.
 * ?look=all,highclothe.
 * THE TWIG PAINTED AT HIGH ON A LIVE PAGE (decision (1590), point 1; a second TRIAL, the word `hightwig`, off and
 * outside the word all; with highclothe alone). Drawn Dec 18 in the same picture: with the stems clothed the
 * limb's tube under a shoot still stood bare and red-brown, 3 to 7 dots in 100. With the word, in the frames
 * highclothe paints and in no other, the limbs are drawn as neartwig draws them at Medium: the tubes a shoot lies
 * along in their paint (fraser.nearTwig) and, with twigslim, thinner than a needle is wide. Which of the two
 * drawings a picture takes is said anew before each picture is begun (build.ts), so a kept frame and a frame no
 * loop marked draw the limbs' one mesh as without the word, to the dot. Not one triangle more; one draw more in a
 * painted frame, none in a kept one. ?look=all,highclothe,hightwig.
 * THE TWO ON WITH THE WORD ALL (decision (1632), point 4). highclothe and hightwig stand in the kept list from
 * here, with fraser.highClothe.lowerRest at 1, so a visitor at High with no address word gets the stems clothed and
 * the twigs painted in every live frame. A film frame, a pin and a capture's still take neither, as above. ONE WORD
 * TURNS BOTH OFF: ?look=all,-highclothe (hightwig and lowerRest act only where highclothe is on), which draws the
 * fir as it stood before, to the dot.
 * THE LIMBS AT A LOWER LEVEL'S FINEST REST (decisions (1636), point 2, and (1654), points 1 and 3; the word `restlimb`, a word
 * of the word all). DRAWN Dec 18: a desk page at Low rests in High's make (the mark `finest`) with its thin
 * stems painted (fraser.highClothe.lowerRest 1), but the limb's tubes under the shoots stand red-brown there:
 * the limbs' two drawings (build.ts) are chosen by the level's own ask, and Low's is under neartwig's and under
 * High's. With the word, where lowerRest is over 0, the limbs of the frame's own picture at the finest rest are
 * chosen by High's ask, as that picture's needles are sorted: the two meshes in their paint where hightwig and
 * highclothe act. A move, a mirror's picture, a kept frame and every frame without the word are as they are.
 * No triangle more than the two meshes hold today at Medium and High. ONE WORD TURNS IT OFF:
 * ?look=all,-restlimb, the limbs as they stood before, to the dot.
 *
 * THE FAR LIGHT OF TWO PASSING STRANDS (decisions (1632), point 6, and (1650), point 1; the word `farpass`, a word of
 * the word all). MEASURED by the rooms builder on the 73rd: for the whole of a colour change on the page, 17 to
 * 750 ms, the fir's lit dots stood about three times as many as before and after it. READ: while a new colour
 * climbs past the old one the pool holds both strands, and the lamps' far light on the fir (src/world/lights/
 * pool.ts) is made from every bulb of both, shown or not, and cut to no part of the wire; so it is two strands'
 * far light where the lamps, their near light and the tree's glow (treeGlow: two passing strands are one) are one
 * strand's. With the word, on a frame of the live page alone, the far light of more than one strand held is
 * multiplied by the bulbs of the fullest strand over all the bulbs held: a half for two alike. One strand held:
 * the factor is 1, to the bit. A film frame and a still (the pool's `whole`) never take it: the film holds two
 * strands at once in S05 and in the light show, and no kept frame moves. No triangle, no pass and no shader text
 * more. ONE WORD TURNS IT OFF: ?look=all,-farpass, the far light as it stood before, to the bit.
 * THE FAR LIGHT RESCALED AT A COLOUR CHANGE (decision (1721); the word `farscale`, a word of
 * the word all). MEASURED Dec 19 in node, 800
 * lamps on a 7.5 ft fir: at a colour press the page made the far light whole for both strands in one frame of 229
 * to 263 ms, and again as the change ended in one of 112 to 122 ms; the far light (pool.ts, farLight) is 113 ms
 * a strand of 800. It is a plain sum over the lamps, so where the lamps stand at the same places and every
 * place's light is its light at the last whole making times one ratio (red, green, blue), the far light now is
 * that picture times the ratio. With the word, on a frame of the live page alone, the pool rescales the picture
 * made whole last in place of making it (pool.ts, farScaled, farRatio): always from that one picture, so nothing
 * gathers over many changes. It is so for one colour a strand at one level for all its lamps (Steady, Fade); a
 * strand of several colours, lamps at other levels than at the making (Sparkle, Twinkle, Chase), another count,
 * height, rule or level's kind: made whole as ever. A film frame and a still (the pool's `whole`) are made whole
 * as ever, to the bit, and a kept frame that finds a rescaled picture standing makes it whole first. No shader
 * text, no pass, no triangle. ONE WORD TURNS IT OFF: ?look=all,-farscale, the far light made whole as before.
 * THE FAR LIGHT MADE IN SLICES (decision (1725); the word `farslice`, a trial that is OFF and outside the word
 * all). What farscale leaves, MEASURED Dec 19 in node: a colour press on Sparkle, Twinkle or Chase, a strand of
 * several colours and another count still make the far light whole in one frame of 0.1 to 0.26 s. With the word,
 * on a frame of the live page alone, a far light that is due is made over several frames, `lights.farSlice`
 * lamps a frame, while the picture that stood stands at its own level, its own rule and its own share of two
 * passing strands (farpass), and is put in place in a frame of its own when the last lamp is in. A strand that
 * comes lamp on lamp with the picture that stands is sliced alone and added to that picture, cell by cell; as
 * the strand before it goes, its own picture is in hand and stands at once. Everything else is sliced from
 * nothing. So the far light answers LATER than without the word, by the slices: that is for an eye in a
 * browser, and the word stays off until it is ruled. The first strand on a tree, a film frame and a still (the
 * pool's `whole`) are made whole in one frame as ever, to the bit; a kept frame drops what is half made and
 * makes a sliced picture whole first. Where farscale can rescale, nothing is sliced. No shader text, no pass.
 * THE FAR LIGHT'S SHARE WHILE IT WAITS (decision (1729), point 3; the word `farshare`, a word of the word all).
 * Start over is played as a theme: on the one tree of the release page the strand that hangs stays while the
 * opening's strand climbs past it for 0.16 s. If the two are of one lamp colour and of other counts (600 lamps
 * set, then Start over), the far light that stands waits (`lights.farRest`), and it was cut to the two strands'
 * share (farpass: 800 of 1,400, 0.57) though its picture holds one strand: a dip of 9 frames, MEASURED Dec 19
 * in node. With the word, on a frame of the live page, a picture that waits is shown at the share of the strands
 * IT holds until the new one lands. No lamp is added and no picture made: no frame's time moves. A film frame
 * and a still never wait and are as ever, to the bit. ONE WORD TURNS IT OFF: ?look=all,-farshare.
 * THE LIMBS AND STEMS AT LOW'S REST (decision (1744), point 6; the word `lowlimb`, a word of the word all).
 * MEASURED Dec 19 in a software browser at a phone's size, Low, nearest view at rest: the stems and the limb's
 * tubes under the shoots stand red-brown (6.24% of the picture's dots), for Low's ask lies under the near band
 * (fraser.nearClothe.fromDetail) and under High's (fraser.needleFromDetail), so neither paint acts. With the
 * word, at a level under the near band, the frame's own picture of a rest the page's loop marked takes High's ask
 * for these two alone: the limbs are drawn as the two meshes (build.ts), where hightwig and highclothe act, and
 * the fir's stems take fraser.highClothe's paint (fraser.ts). The needles are sorted by the level's ask as
 * before: no shoot more, no card less, and the two meshes hold the whole mesh's triangles. A move, a mirror's
 * picture, a kept frame, a frame no loop marked, and Medium and High are as they are, to the bit. ONE WORD TURNS
 * IT OFF: ?look=all,-lowlimb.
 * THE SAME ON A MOVE AT LOW (decision (1748), points 2 and 3; the word `lowmove`, a word of the word all). With
 * lowlimb alone the stems are red-brown on each move and green at each rest, a change of colour at every touch;
 * and a desk page that stands at Low rests as it moves, marked move (src/app/rest.ts, restWay), so the rest alone
 * never reaches it. With the word, where lowlimb acts, a frame the page's loop marked a move takes what the rest
 * takes: the two meshes and High's paint, the same triangles. Without lowlimb it does nothing. A mirror's
 * picture, a kept frame and a frame no loop marked stay as they are. ?look=all,-lowmove: the rest alone;
 * ?look=all,-lowlimb: neither.
 *
 * THE SMOOTHING OF A LEVEL DASH ALONE AT A LOWER LEVEL'S REST (decision (1666); a TRIAL, the word `restdash`, off
 * and outside the word all; propose only; carried to today's base by decision (1763)). DRAWN Dec 18 on a tablet at
 * Medium, nearest view: the far cards' edges stand as short dashes at rest (window A: 83 at 2 samples, 72 at 4)
 * where the move shows 29, because the finish pass smooths a frame of one sample alone (src/core/renderer.ts) and
 * two or four samples do not smooth a card's cut edge away. Smoothing the whole resting frame as the move's is
 * (the trial word restsmooth, never joined) took the dashes down to the move's (72 to 28) and the rest's sharpness
 * with them (needles 18.2 to 10.9, under the move's 12.0). This word smooths only where a level dash stands: a dot
 * that is lighter (or darker) than the dot over it and the dot under it by smooth.dash.from as the eye has it,
 * alone or with one dot of its own light over or under it, in a level run of smooth.dash.run such dots or more.
 * Such a dot goes smooth.dash.weight of the way to the dots that bound it. A bright dot (smooth.dash.bright) and a
 * dash with no green at it (smooth.dash.green) are left: DRAWN, without them the bead string's thread faded where
 * it runs level, and one changed dot in ten lay on a bead's rim, a cord or a ball's edge. Every other dot of the
 * picture is its own to the last bit. Bound: High takes nothing (the level's ask of 1), a kept frame takes nothing
 * (a film frame at every tier, a pin, a capture's still: the scene's mark frameKept, read before the first
 * sample), a rest of more than smooth.restMost samples and a frame of one sample take nothing of it, and without
 * the word every frame is as it is. One shader text more, compiled only with the word on. ?look=all,restdash.
 * THE LIFT IN A SMALL PICTURE (decisions (1240), points C 6 and C 7, and (1251), point C). Drawn Dec 18 at High at
 * the nearest view: in a picture 390 by 844 at ratio 1 the lift's 3,286 shoots with their body ran together to a
 * flat green over the upper part, and at ratio 2 its 3,000 stood darker than the fir as it rides, with no less
 * wood. The needle's breadth in dots does not part these from a picture where the lift is a gain (the phone's
 * nearest thin shoots are 2.6 to 3.3 dots wide, 0.45 m from the lens), nor do the picture's rows (1,688 at the
 * phone's ratio 2, 1,600 in a desk window 1440 by 800 at ratio 2 where the needles hold). The fir's own measure
 * of a picture does: its dots to a metre at one metre from the lens (half the rows times the lens's own scale,
 * so it holds rows, ratio and the lens's angle at once): 654 and 1,308 in the phone's two pictures, 1,449 at
 * 1440 by 900 at ratio 1, 1,739 at 1920 by 1080, 2,576 in the desk window at ratio 2. So the lift stands only in
 * a picture of at least fraser.liftFromPx by that measure; under it a resting frame is the moving frame, as
 * before the word restlift. The trial word `liftsmall`, off and outside the word all, holds this off:
 * ?look=all,liftsmall.
 * NO LIFT AT HIGH BY DEFAULT (decision (1287), point 2). At their own dots the lifted rests at 1,449 and at 1,739
 * stood darker in the middle ground, with more fine wood, than their own moves: no still has yet shown the lifted
 * rest the better. So fraser.liftFromPx stands above every picture and a resting frame at High is its moving
 * frame until a still proves a measure; the setting and the word liftsmall stay for that.
 * THE BODY AT REST ALONE (decision (1300), point 3): but for the measures 1,738 to 2,319, where at rest the thin
 * shoots of a move take their body and no card becomes a shoot (lookSettings.fraser.restBody).
 */
export const LOOK_WITH_ALL: readonly LookPart[] = ['boughs', 'size', 'whorl', 'lowseat', 'tuft', 'topwood', 'onestem', 'poolgreen', 'bandpaint', 'comb', 'keen', 'spark', 'lamp', 'warm', 'grain', 'glint', 'facet', 'fuller', 'dot', 'phone', 'slim', 'spread', 'tips', 'finecard', 'thinfrom', 'lit', 'finewood', 'greencomb', 'finecut', 'mildsmooth', 'needlespair', 'needlesease', 'showmotion', 'microglass', 'quietbud', 'twigbrown', 'nearblade', 'nearfill', 'restneedle', 'roundblade', 'bladegreen', 'toplay', 'glowlast', 'paleline', 'stipple', 'lampbody', 'lampwash', 'bladetip', 'bladebody', 'lamphue', 'twigbark', 'limbbark', 'restlift', 'nearclothe', 'neartwig', 'twigslim', 'highclothe', 'hightwig', 'farpass', 'restlimb', 'sparkletwo', 'farscale', 'farshare', 'lowlimb', 'lowmove'];
/**
 * Whether a live page whose address has no look word opens on the real units (decision (256), point 2): the one
 * constant of the flip. No until the lead's word; one line turns it.
 */
export const LOOK_OPENS_REAL: boolean = true;
/**
 * The look word that names the stand-ins whole (?look=plain). It names no part and no trial, so it switches
 * nothing on, and a page that carries it has a look word: nothing is added to its address.
 */
export const LOOK_PLAIN = 'plain';
const switchedOn = new Set<LookPart>(LOOK_KEPT);
/** Whether the word `mildsmooth` was asked by its own name (an address, setLook) and not by the word all alone. */
let mildNamed = false;
/** The detail the quality level that stands asks, 0 to 1 (levelAsk in src/scenes/levels.ts): 1, High, until told. */
let lookDetail = 1;
/** Tells the look the detail the quality level asks: the tree does it as it is told itself (src/world/tree/build.ts). */
export function setLookDetail(detail: number): void {
  lookDetail = detail;
}

/** Switches a real part on or off. The page does it from its address; a test or a tool does it by this call. */
export function setLook(part: LookPart, on: boolean): void {
  if (on) switchedOn.add(part);
  else switchedOn.delete(part);
  if (part === 'mildsmooth') mildNamed = on;
}

/** Whether a real part is switched on. */
export function lookOn(part: LookPart): boolean {
  return switchedOn.has(part);
}

/** The halo's numbers: how the renderer reads them (lookSettings.halo). */
export interface HaloNumbers { readonly rows: number; readonly from: number; readonly cap: number; readonly gain: readonly number[]; readonly most: readonly number[] }
let haloSparked: HaloNumbers | null = null;
let haloSparkedThird: HaloNumbers | null = null;
/**
 * Which drawing of the word `spark` stands: the third (decision (306), point 4 (b)), so the word alone and the word
 * `all` draw it; the first (decision (131)) and the second are asked by spark:1 and spark:2, or by setSparkDrawing.
 */
let sparkDrawing: 1 | 2 | 3 = 3;

/** The caps of the word `nearneedle` a page asked by its address (nearneedle:FULL:MID), or none: the settings' own. */
let nearNeedleAsked: readonly [number, number] | null = null;

/**
 * The caps of the look word `nearneedle`: full, lighter or full, and of the added shoots full, lighter or full
 * and thin. The settings' own (lookSettings.fraser.nearNeedle), or the two a page asked by nearneedle:FULL:MID.
 */
export function nearNeedleCaps(): { full: number; mid: number; added: readonly [number, number, number] } {
  const N = lookSettings.fraser.nearNeedle;
  if (nearNeedleAsked === null) return N;
  return { full: nearNeedleAsked[0], mid: nearNeedleAsked[1], added: [N.added[0], Math.min(N.added[1], nearNeedleAsked[1]), N.added[2]] };
}

/** The caps of the word `nearneedle` from now on (full, lighter or full), or null for the settings' own: for a trial page and the tests. */
export function setNearNeedleCaps(caps: readonly [number, number] | null): void {
  nearNeedleAsked = caps;
}

/** The tint of the word `twigbrown` a page asked by its address (twigbrown:R:G:B), or none: the settings' own. */
let twigTintAsked: Rgb | null = null;

/**
 * The tint of the look word `twigbrown`: what the stem's two colours are multiplied by. The settings' own
 * (lookSettings.fraser.twigBrown.tint), or the three a page asked by twigbrown:R:G:B (decision (844), point 4),
 * so that a card can judge several tints by the lit frame in one job.
 */
export function twigTint(): Rgb {
  return twigTintAsked ?? lookSettings.fraser.twigBrown.tint;
}

/** The tint of the word `twigbrown` from now on, or null for the settings' own: for a trial page and the tests. */
export function setTwigTint(tint: Rgb | null): void {
  twigTintAsked = tint;
}

/**
 * Which words of the look a list of asked names switches on: a real part by its name or by `all`, a trial of the
 * kept list (LOOK_WITH_ALL) by its name or by `all`, every other trial by its own name alone. `names` is the look
 * word of an address, split. The trials on from the start (LOOK_KEPT) are not told here: they are on already.
 */
export function lookAsked(asked: readonly string[]): LookPart[] {
  // A word may name which drawing of it is asked (spark:2): it is the word all the same.
  const names = asked.map((name) => name.replace(/:\d+$/, ''));
  const all = names.includes('all');
  return [...LOOK_PARTS.filter((part) => all || names.includes(part)), ...LOOK_TRIALS.filter((part) => names.includes(part) || (all && LOOK_WITH_ALL.includes(part)))];
}

/** Which words a list of asked names switches off: each named with a minus before it (-glow). */
export function lookLeftOut(names: readonly string[]): LookPart[] {
  return [...LOOK_PARTS, ...LOOK_TRIALS].filter((part) => names.includes(`-${part}`));
}

/**
 * Reads the switches from a page address: ?look=fraser, ?look=lights, a comma list, or ?look=all. A word with a
 * minus before it is switched off (?look=fraser,lights,-glow): so a kept trial can be left out for a comparison.
 */
export function lookFromAddress(search: string): void {
  const asked = new URLSearchParams(search).get('look');
  if (!asked) return;
  const names = asked.split(',').map((n) => n.trim());
  for (const part of lookAsked(names)) switchedOn.add(part);
  for (const part of lookLeftOut(names)) switchedOn.delete(part);
  // The word mildsmooth by its own name acts at every level; under the word all alone, at High alone.
  if (names.includes('mildsmooth')) mildNamed = true;
  if (names.includes('-mildsmooth')) mildNamed = false;
  // ?look=...,spark:2 asks the second drawing of `spark` for this page (lights.sparkTrial.variant), spark:3 the third; spark:1 the first.
  const drawing = names.find((name) => /^spark:[123]$/.test(name));
  if (drawing) setSparkDrawing(drawing === 'spark:3' ? 3 : drawing === 'spark:2' ? 2 : 1);
  // ?look=...,nearneedle:60:1500 switches the word `nearneedle` on with its caps: 60 full, 1,500 lighter or full.
  const capped = names.map((name) => /^nearneedle:(\d+):(\d+)$/.exec(name)).find((found) => found !== null);
  if (capped) {
    switchedOn.add('nearneedle');
    setNearNeedleCaps([Number(capped[1]), Number(capped[2])]);
  }
  // ?look=...,twigbrown:1.2:0.9:0.7 switches the word `twigbrown` on with its tint: red, green, blue, each from 0 to 4.
  const tinted = names.map((name) => /^twigbrown:(\d+(?:\.\d+)?):(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(name)).find((found) => found !== null);
  if (tinted) {
    const tint: Rgb = [Number(tinted[1]), Number(tinted[2]), Number(tinted[3])];
    if (tint.every((share) => share >= 0 && share <= 4)) {
      switchedOn.add('twigbrown');
      setTwigTint(tint);
    }
  }
}

/** Which drawing of the word `spark` stands from now on (lights.sparkTrial.variant): for a trial page and the tests. */
export function setSparkDrawing(drawing: 1 | 2 | 3): void {
  sparkDrawing = drawing;
}

/**
 * The rule of the bulbs' far light: the lights' own, or with the look word `carry` the same with the numbers of
 * lookSettings.lights.carry in place of its own.
 */
export interface FarRule { cell: number; reach: number; core: number; fade: number; needle: number; through: number; wood: number; edge: number; hue: number }
export function farRule(): FarRule {
  return lookOn('carry') ? { ...lookSettings.lights.far, ...lookSettings.lights.carry } : lookSettings.lights.far;
}

/**
 * The lamps a strand counts for in the rule of the amount: the rule was read on the first fir (`amount.first`
 * feet high), and there a strand counts as it is, to the last number. On a fir of another height the same count
 * sits closer or wider on a smaller or larger mantle, and counts for `count` times the ratio of the two heights
 * to the power `amount.close`: by the lamps for each metre of the fir. No bulb is added or taken away by it.
 */
export function amountOn(heightFt: number, count: number): number {
  const A = lookSettings.lights.amount;
  return heightFt === A.first || !(heightFt > 0) ? count : count * exact.pow(A.first / heightFt, A.close);
}

/** How far along the amount's line a strand of `count` bulbs stands: 0 up to `from` bulbs, 1 at `to` and over. */
export function amountShare(count: number): number {
  const A = lookSettings.lights.amount;
  return Math.min(1, Math.max(0, (count - A.from) / (A.to - A.from)));
}

/**
 * How far along its line the far lamp's size past 600 bulbs stands (lookSettings.lights.fullerTrial): 0 up to
 * 600 bulbs of the strand's own and up to 600 as the rule of the amount counts them on a fir of this height
 * (amountOn), 1 where both are 800 and over. So nothing at 600 bulbs or under moves on any fir, and nothing where
 * the rule of the amount does not act.
 */
export function fullerShare(heightFt: number, count: number): number {
  return Math.min(amountShare(count), amountShare(amountOn(heightFt, count)));
}

/** The fir's light for a strand of `count` bulbs: the thrown light's strength, the far light's rule and the far glass's point. */
export interface LightByAmount { share: number; strength: number; far: FarRule; point: readonly [number, number, number] }
/**
 * The rule of the amount (lookSettings.lights.amount). Up to `from` bulbs it gives the pool's own strength, the
 * far rule itself (the very one handed in) and a point of 1, 1, 1, which is no point: nothing moves there.
 */
export function lightByAmount(count: number, far: FarRule = farRule()): LightByAmount {
  const A = lookSettings.lights.amount;
  const share = amountShare(count);
  const strength = lookSettings.lights.pool.strength;
  if (share <= 0) return { share: 0, strength, far, point: [1, 1, 1] };
  const line = (from: number, to: number): number => (share >= 1 ? to : from + (to - from) * share);
  // The level's line alone is bent (decision (351)): straight to `bend[1]` at `bend[0]` bulbs, straight on from there.
  const knee = (A.bend[0] - A.from) / (A.to - A.from);
  // Past `to` (a count the first fir never holds; a lower fir's closer lamps count for more, amountOn): all the
  // lamps together throw what `to` lamps throw, so each one's level falls as the count rises.
  const level = share >= 1 ? (count > A.to ? A.strength * A.to / count : A.strength) : share <= knee ? strength + (A.bend[1] - strength) * (share / knee) : A.bend[1] + (A.strength - A.bend[1]) * ((share - knee) / (1 - knee));
  return {
    share,
    strength: level,
    far: { ...far, fade: line(far.fade, A.fade), reach: line(far.reach, A.reach) },
    point: [line(1, A.point[0]), line(1, A.point[1]), line(1, A.point[2])],
  };
}

/** The share of the leader over the top whorl that the strand's winding goes on for: the lay's, or the lower one of the word `lowseat`. */
export function layTop(): number {
  return lookOn('lowseat') ? lookSettings.lights.lay.topLow : lookSettings.lights.lay.top;
}

/**
 * What of the wire is seen from outside the tree, for the sharing and the turning of the bulbs: the lay's own, or
 * with the look word `seen` the same with the numbers of lookSettings.lights.seenTrial in place of its own.
 */
export interface SeenRule { near: number; from: number; step: number; past: number; sides: number[]; hidden: number; turned: boolean; well: number }
export function laySeen(): SeenRule {
  const own = lookSettings.lights.lay.seen;
  if (lookOn('face')) return { ...own, ...lookSettings.lights.seenTrial, ...lookSettings.lights.faceTrial.seen };
  return lookOn('seen') ? { ...own, ...lookSettings.lights.seenTrial } : own;
}

/**
 * Where the hand sets the wire down near the tips (walkWire): the walk's own share of such places and how far
 * inside the tips they lie, or with the look word `face` the numbers of lookSettings.lights.faceTrial.walk in
 * place of its own. The web of the limbs is made by the walk's own numbers under either.
 */
export interface WalkStops { shallow: number; inset: readonly [number, number] }
export function layStops(): WalkStops {
  const W = lookSettings.lights.walk;
  return lookOn('face') ? lookSettings.lights.faceTrial.walk : W;
}

/**
 * The search a page reads its look from (decision (256), point 2): every reader of the look word asks this call
 * and not the address itself. It is the page's own search; and, while LOOK_OPENS_REAL says so, a live page whose
 * address has no look word gets the same search with look=all added. A capture, autopilot or probe page reads its
 * address as written, and so does every page that carries a look word (?look=plain names the stand-ins whole).
 * With no search given it takes the page's; where there is no page (Node) it is empty.
 */
export function lookSearch(search?: string, opensReal: boolean = LOOK_OPENS_REAL): string {
  const own = search ?? (typeof location !== 'undefined' && typeof location.search === 'string' ? location.search : null);
  if (own === null) return '';
  if (!opensReal) return own;
  const params = new URLSearchParams(own);
  const mode = params.get('mode');
  if (mode === 'capture' || mode === 'autopilot' || mode === 'probe') return own;
  if (params.get('look')) return own;
  // A look word that is there and empty is taken as none: it is set, not said twice.
  if (params.has('look')) {
    params.set('look', 'all');
    return `?${params.toString()}`;
  }
  return own === '' || own === '?' ? '?look=all' : `${own}&look=all`;
}

// In a page the address decides. Node has no address, so there every switch stays off until setLook is called.
if (typeof location !== 'undefined' && typeof location.search === 'string') lookFromAddress(lookSearch());

// Row 90, way A: whether a frame of one sample is smoothed in the finish pass. On; a tool or a test switches it off
// by setSmooth(false), a page by ?smooth=off in its address, for a picture beside the smoothed one.
let smoothOne = !(typeof location !== 'undefined' && typeof location.search === 'string' && new URLSearchParams(location.search).get('smooth') === 'off');
/** Switches the smoothing of a one-sample frame on or off (lookSettings.smooth.one). */
export function setSmooth(on: boolean): void {
  smoothOne = on;
}

/** A spray added beside a grown twig: its turn to the side and its lift (degrees), its share of the twig's length. */
export interface FillSpray {
  turn: number;
  lift: number;
  length: number;
  /** Left out: the spray leaves the grown twig. A number: it leaves the spray of that place in the list, near its end. */
  on?: number;
}

export const lookSettings = {
  lights: {
    /**
     * True: the strand of lights is the real one. False, the default: the stand-in. Set by ?look=lights.
     * The real strand lies on the real Fraser fir alone, so without ?look=fraser the stand-in is drawn all the same.
     */
    get real(): boolean {
      return switchedOn.has('lights');
    },
    /**
     * The wire on the real tree (src/world/lights/lay.ts reads the wood, walk.ts lays the wire along it): what
     * holds it, how it hangs where it crosses air, and how each bulb sits off it.
     */
    lay: {
      /** A twig or limb holds the wire where it passes this near under it, seen from above: a twig's needles hold it too. */
      holds: 0.018,
      /** Where the wire crosses air from one limb to the next it hangs down this far at most. */
      drop: 0.08,
      /** Half the thickness of a twig's stem. */
      stem: 0.002,
      /** Between two rests the wire hangs down this share of the wire between them. */
      dip: 0.16,
      /** One dip is this much deeper or shallower than the rule, by the seed. */
      dipPlay: 0.35,
      /** Half the width of a micro bulb in its socket: the air a bulb's middle keeps from wood. */
      bulb: 0.006,
      /** A bulb's middle sits this far off the wire at most once it has been moved clear of wood. */
      leash: 0.035,
      /**
       * How a bulb hangs off its wire, by the seed: out toward the tips (or in, below 0) and up (or down, below 0),
       * each between its two numbers, and never nearer the tips than `inside`.
       */
      hang: { out: [0.006, 0.03], up: [-0.014, 0.014], inside: 0.004 },
      /**
       * How a bulb stands off the wood where there is room: `off` metres from its point of the wire (about a
       * needle's length), one of `ways` ways round it by the seed, each leaning toward the tips by `out` (0 no way
       * more than another, 1 hardly ever toward the trunk). A way is taken when the bulb's middle keeps the first
       * of `air` from all wood there; with none, the next less.
       */
      stand: { off: [0.021, 0.024], ways: 12, out: 0.6, air: [0.019, 0.014, 0.01] },
      /**
       * How the bulbs are shared along the wire. Wire that lies no deeper than `shell` metres inside the tips
       * counts whole; deeper, it counts less, down to the share `deep` at `fade` metres more. The bulbs stand at
       * even steps of the count: 1 for `deep` is even steps of the wire's length, as a strand is made.
       */
      spread: { shell: 0.05, fade: 0.06, deep: 0.3 },
      /**
       * Where the tips of the tree are for the wire and the bulbs. Not `real`: the smooth outline, as before.
       * `real`: where the wood of that side and height ends (the trunk's round cut in `sectors` ways, the height
       * in bands of `band` metres), `past` metres beyond the stem for its needles, and never short of the outline.
       */
      tips: { real: true, sectors: 72, band: 0.04, past: 0.008 },
      /**
       * What of the wire is seen from outside the tree. A place has level lines of sight: one straight away from
       * the trunk and one to each side of it by each angle of `sides` (radians). A line is clear when no wood
       * stands within `near` metres of it, read from `from` metres on in steps of `step` (a twig's stem carries
       * needles about that long on both sides) as far as `past` metres outside the outline, where the longest
       * shoots end. A place is seen by the share of its lines that are clear. Wire
       * that is not seen at all counts for bulbs by the share `hidden` of what it would: 1 and the bulbs take no
       * heed of it, as before. With `turned` the hand turns each bulb to a side of its wire where it is seen by
       * the share `well` or more, when there is one with room.
       */
      seen: { near: 0.008, from: 0.02, step: 0.006, past: 0.2, sides: [] as number[], hidden: 1, turned: false, well: 1 },
      /** The winding goes on above the highest whorl by this share of the way to the tip of the leader. */
      top: 0.63,
      /**
       * The same share with the look word `lowseat` on (a kept trial: off by itself, on under the word all): the
       * winding ends lower on the leader, so that a topper's seat stands about 0.095 of its own height over the top whorl, as the star's
       * foot does in the approved picture of the dressed tree (0.097 at 6 ft, 0.093 at 7.5 ft). Nothing of the
       * growth moves with it. layTop() hands the share in force.
       */
      topLow: 0.345,
      /**
       * How far over the strand's last turn a topper's sleeve may begin, in metres (src/world/tree/build.ts,
       * topperSeat): a bulb on that turn standing upright reaches 0.028 over its place, glass and socket, and the
       * rest is air between its tip and the sleeve.
       */
      seat: 0.04,
      /**
       * How much closer the hand winds where the tree is narrow. 0: the turns stand evenly apart up the outline,
       * so the bulbs share the surface and most of them hang low. 1: every height carries the same length of
       * wire, so the three thirds of the crown carry the same number of bulbs. The winding stays as long as it was,
       * so it makes more turns. With riseTo below it, 1 lays 400 bulbs on the 7.5 ft fir by thirds of the crown
       * about as its surface is shared; 2 knotted them under the leader.
       */
      rise: 1,
      /** The winding stops getting closer, little by little, where the tree is about this share of its widest. */
      riseTo: 0.4,
      /** The middles of two bulbs are never nearer to each other than this: a micro bulb in its socket is 12 mm wide at the most. */
      apart: 0.016,
      /**
       * How the hand strays from the even winding (strayLine). An even winding with even bulbs is a lattice, and
       * no strand on a real tree is one: the approved pictures show pairs, clusters and bulbs deep between the tiers.
       */
      stray: {
        /** Up or down by this much at most, in metres, and by no more than this share of the room between two turns. */
        up: 0.14,
        upOfGap: 1.3,
        /** A new stray every this many metres of wire, and a finer one on top, this much of it, this many times as often. */
        upEvery: 0.3,
        fine: 0.45,
        fineEvery: 0.31,
        /** The wire runs between these two depths inside the tips, a new depth every `insetEvery` metres of wire. */
        inset: [0.008, 0.035],
        insetEvery: 0.6,
        /** Pushed into the tree by up to this share of the way to the trunk, a new push every this many metres of wire. */
        deep: 0,
        inEvery: 0.36,
        /** The stray comes in over this much wire at each end. */
        ease: 0.3,
        /** The wire comes no nearer the trunk than this. */
        trunk: 0.05,
      },
    },
    /**
     * How the hand lays the wire along the limbs (src/world/lights/walk.ts): the limbs are a web of places the
     * wire can lie, and between two places the hand sets it down the wire takes the cheapest way over the web.
     */
    walk: {
      /** A limb is walked in steps of about this length: its pieces are straight, so a place at each end of a piece is enough. */
      node: 0.09,
      /** A twig carries wire to the end of its stem when that end lies no deeper inside the tips than this. */
      shell: 0.08,
      /** Two limbs this near to each other are joined by a step through the air. */
      jump: 0.06,
      /** From one place at most this many steps through the air are kept, the shortest. */
      steps: 4,
      /** From this share of the crown's height under the highest whorl up, the wire lies as near the trunk as the limbs go, and on the trunk. */
      open: 0.12,
      /** A step through the air costs this many times its length, and this much besides. */
      air: 4,
      toll: 0.02,
      /** Wood that already carries wire costs this much more for each time it does. */
      used: 0.03,
      /** No wire nearer the trunk than this share of the way out to the tips, below the highest whorl. */
      inner: 0.45,
      /** No wire within this of the tips. */
      edge: 0.004,
      /** The hand sets the wire down every this many metres of the winding, more or less by this share, by the seed. */
      step: 0.25,
      stepPlay: 0.4,
      /** This share of those places lie near the tips, between these two depths inside them. */
      shallow: 0.65,
      inset: [0.005, 0.04],
      /** The others lie deeper than this, as far as this share of the way from the tips to the trunk and no deeper than `deepMost` metres. */
      deepFrom: 0.05,
      deepest: 0.5,
      deepMost: 0.25,
      /** Coming to a place costs this much for every metre it lies deeper than `deepFrom`. */
      sink: 2,
      /** Up the leader the wire goes once round every this many metres. */
      leaderTurn: 0.12,
      /** A way between two places is given up after this many places have been tried. */
      most: 6000,
      /** The search leans toward its goal by this much: over 1 it is quicker and its way a little longer. */
      haste: 2,
      /** A bulb hangs no farther than this from wood. */
      reach: 0.045,
    },
    /**
     * The micro bulb as it is drawn (src/world/lights/build.ts): a small clear glass with a rounded tip in a dark
     * green socket with a flat tab (references/approved L1). Lengths in metres. First numbers, open to tuning.
     */
    micro: {
      /**
       * The glass: half its width, its length from the socket's rim to its tip, where its shoulder turns in, and the
       * small sealed point at its tip (half its width, its length), which the fine shapes draw.
       */
      glass: { radius: 0.0028, length: 0.012, shoulder: 0.8, sides: 5, fineSides: 12, point: [0.001, 0.0015] },
      /**
       * The socket, a green husk: half its width, its length, its foot's width as a share of that, the height of the
       * collar round its rim (the fine shapes), its colour (linear light).
       */
      socket: {
        radius: 0.0046, length: 0.016, foot: 0.82, collar: 0.0026, sides: 4, fineSides: 12, colour: [0.024, 0.058, 0.032] as Rgb,
        /**
         * The husk's ribs, drawn in its shading and not in its shape: `count` of them round it, a groove darker by
         * `dark` and a rib's back lighter by `lift`, between the shares `band` of the husk's length under its rim, coming in as the husk grows from
         * `from` to `whole` pixels wide in the picture.
         */
        ribs: { count: 12, dark: 0.8, lift: 0.5, band: [0.3, 0.95], from: 10, whole: 22 },
      },
      /**
       * The socket in its own bulb's light, in times the bulb's brightness on the socket's green: the top of the
       * collar, which looks up at the glass, takes `top` and the husk just under the rim, which the light comes
       * through, takes `through`, both at the rim and less below it, down to nothing over a few times `depth` metres.
       * `sheen` is the share of that light the husk gives back as it came, in the bulb's own colour.
       */
      rim: { top: 2.5, through: 0.05, depth: 0.002, sheen: 0.015 },
      /**
       * The two leads of a bulb: single strands from the wire into the foot of its socket. Each is `width` thick,
       * leaves the wire `reach` metres before or after the bulb's place on it, goes into the foot `apart` to one
       * side of its middle and `inside` deep, and in the fine shapes bends over `bend` metres in `fineSteps` pieces.
       */
      leads: { width: 0.0018, reach: 0.012, apart: 0.0014, inside: 0.001, bend: 0.006, fineSteps: 5 },
      /**
       * The glass from near (references/approved M2). Where the glass is wider in the picture than `from` pixels the
       * far glow gives way, by `whole` pixels altogether, to this: the wall of the glass glows by `wall` times the
       * bulb's brightness, by `middle` more where the lens looks straight through it and by `rim` more where it
       * looks along the wall, in the bulb's colour paled by `pale`: little enough that the glass is not burnt out
       * and its shape is seen. The filament is a place `filament` brighter, `filamentAt` along the glass from its
       * middle (-1 its lower end, 1 its tip), `filamentSize` of half its length in size, and kept to the middle
       * line of the glass by the power `filamentTight`.
       */
      near: { from: 7, whole: 12, wall: 0.06, middle: 0.2, rim: 0.45, pale: 0.25, filament: 14, filamentAt: -0.25, filamentSize: 0.26, filamentTight: 12 },
      /**
       * A glass that is down or out (a motion's dark bulb, a strand switched off), by decision (809), point 2. Far it
       * is not drawn: its cover falls with how far it burns. Seen as from near it is its own dark glass, this
       * colour where the lens looks straight at it and a third of it at its rim.
       */
      down: [0.02, 0.024, 0.02] as [number, number, number],
      /**
       * The lit glass. The whole glass glows by `body` times the bulb's brightness and its middle, where the
       * filament is seen through it, by `core` more. `brightness` is what a bulb's colour is multiplied by in the
       * mesh's instance colours: the figure the stand-in writes there for a micro bulb, since what reads those
       * colours (the glass of the gold ball) reads them from either.
       */
      brightness: 9,
      body: 1.2,
      core: 3.4,
      coreTight: 5,
      /**
       * A far glass is drawn no narrower than this many pixels and dimmer by as much as it is larger, so the light
       * it sends stays what it was and a bulb smaller than a pixel does not flicker as the picture moves.
       */
      leastPixels: 1.6,
      /**
       * The lines of the picture the strand's measures in pixels are counted by (decision (1075)). A far glass is
       * grown to `leastPixels`, drawn swollen while it is a few pixels wide and turned to its near self over a span
       * of pixels; the wire fades by pixels too. All were set by eye on pictures of 900 to 1080 lines. On a picture
       * of 2160 lines a glass is twice as many pixels wide, so the swell and the glow left it at twice the distance:
       * at film frames 1342 and 1425 the strand's lamps all but went out at 3840 by 2160 and stood bright at 1920 by
       * 1080. So a picture of more than `lines` lines is measured as one of `lines`: every measure stands at the
       * same share of the picture's height as there. At `lines` and under nothing changes, to the byte. `app`: whether
       * a frame of the live page takes it too; a film frame and a still always do (the pool is told which: setWhole).
       */
      measure: { lines: 1080, app: true },
      /**
       * Which bulbs take the fine shapes (the look word `finebulb`, a trial that is off): a bulb whose glass is at
       * least `share` of the picture's height wide, and that stands in the picture or no farther outside it than
       * `frame` times its half. The share is of the height and not a count of pixels, so that a lens of the film
       * and the lens of the page pick alike and a picture 1080 high and one 2160 high pick the same bulbs. Every
       * other bulb keeps the shapes made for the whole tree. The leads keep those shapes on every bulb.
       *
       * The fine socket alone has a flat top that looks up at the glass, lit by `rim.top`; the socket for the whole
       * tree has none, so a bulb that is picked would gain a lit ring all at once. Under the word the top's light
       * comes in by the glass's share of the picture's height instead: nothing at the pick's own share, whole at
       * `ringWhole` times it (by share and not by pixels, as the pick goes, so a picture 2160 high swaps as one
       * 1080 high does). `ringTop` is the top's whole strength under the word, in the measure of `rim.top`: by it
       * the ring stands no brighter than the glass's wall beside it. The ring is the socket's own green: its light
       * goes by the bulb's brightness and not by its colour, and it is lit only where the glass stands against it,
       * whole at the glass's wall and nothing `ringReach` metres out from it (the flat top is 1.4 mm wide), so its
       * outer part stays the husk's green (decision (131), the one mend). The level whose places read no bulb of
       * their own (Low) picks none.
       */
      pick: { share: 0.0092, frame: 1.1, ringWhole: 2, ringTop: 1.2, ringReach: 0.0008 },
    },
    /** The tree study with its strand (?study=tree.lights.night): every lamp and the sky give the share `night` of the study's own. */
    study: {
      night: 0.12,
      /**
       * The lens of the study's word `bulb` (src/world/study/bulbLens.ts), which looks at one bulb from near. The
       * bulb it picks points up by at least `up` (1 is straight up), sits between the two shares of the tree's height
       * in `band`, on the side of the crown that `side` (x, z) names by at least `facing`. Glass and socket together
       * take `near` of the picture's height (references/approved M2: about 115 points of 1536), or `close` with the
       * word close (L1). The lens stands straight out from the trunk or turned and lifted from there by the degrees
       * in `turns` and `lifts` (and no steeper up or down than `level`, 1 being straight up), whichever way has the
       * most air round the glass and the line of sight to it: air is looked for as far as `sight[0]` metres off the
       * bulb every `sight[1]`, and more than `clear` is no better. No other bulb is nearer the one picked than
       * `alone`. The lens stands `over` degrees toward the bulb's tip from square to it, so that it looks a little
       * down on the socket's rim as M2's lens does.
       */
      lens: { up: 0.2, band: [0.3, 0.75], side: [-0.6, 0.8], facing: -1, fov: 30, near: 0.075, close: 0.6, turns: [0, -20, 20, -40, 40, -60, 60], lifts: [0, 15, -15, 30], level: 0.4, over: 22, sight: [0.6, 0.012], clear: 0.05, alone: 0.06 },
    },
    /**
     * The light a bulb throws on what is near it (src/world/lights/pool.ts). At the glass a surface takes `strength`
     * of the bulb's colour as its mesh holds it; from there it falls with the square of the distance, half way at
     * `soft` metres, and is gone at `reach` metres. The room round the bulbs is cut into cells `cell` metres wide,
     * each naming the four bulbs nearest it. The light is the bulb's colour drawn `white` of the way to a white as
     * bright: the approved pictures are taken for the strand's warm light, and in them a warm bulb lights green
     * needles green, not amber. A place reads four of them at a quality level whose detail is at least
     * `four`, two at least `two`, and none below that (src/scenes/levels.ts, levelAsk). A needle takes `needle.round`
     * of that light whatever way it faces and the rest by its facing, and lets `needle.through` of its own through
     * light pass from a bulb behind it. Wood takes `wood` whatever way it faces and the rest by its facing; the wire,
     * its leads and a socket's husk take `wire` and `socket` of it on their own green.
     * `needle.band` stands behind the look word `poolgreen`, kept (decisions (209), point 4, and (221), point 3;
     * by (230), point 2, it is in the kept list: off as the page opens, on by its own name or by `all`). With the word a bulb near a needle lights the needle's green, and the silver band of its under
     * side shows in that light as a paler line of the same green: `needle.band` is the share of the band's
     * lightness over the green between that it keeps (0 no line, the hue's first drawing; 1 as pale as the band
     * is, 5.5 times the green). Its colour is not in that light: the band is nearly grey, and with its colour in
     * a warm bulb's light the under sides stood yellow among the green (a plain share of the colour held the
     * hue's bar only to 0.10, a line 1.45 times the green; the approved M1 shows 3 to 8 times).
     */
    pool: {
      strength: 1.4,
      soft: 0.017,
      reach: 0.14,
      cell: 0.05,
      white: 0.5,
      four: 0.9,
      two: 0.3,
      needle: { round: 0.25, through: 1, band: 1 },
      wood: 0.25,
      wire: 0.5,
      socket: 0.5,
    },
    /**
     * The far light (src/world/lights/pool.ts): what arrives at a place from ALL the bulbs, kept in a small picture
     * in depth with cells `cell` metres wide and read at every quality level. Of one bulb it holds the pool's
     * strength falling with the square of the distance from a core of `core` metres (wider than the bulb, since a
     * cell cannot hold less), thinned by the needles on the way to 1 in e every `fade` metres, and gone at `reach`
     * metres: so no place lights that no bulb's light reaches, and the middle of the crown stays dark. That much is
     * taken off the bulb's own near light, so nothing is counted twice. It comes from no one way: a needle takes
     * `needle` of it on its own green (the silver bands, which only a needle turned squarely to a lamp shows pale,
     * are not in it) and passes `through` of its through light, and wood takes `wood`. A strand shown part of the
     * way lights with an edge `edge` of its length wide. At the level where a place reads no bulb of its own the
     * picture holds each bulb's near light too, from half a cell out.
     * The picture is made again when a lit bulb's hue moves by more than `hue` (of a colour of brightness 1).
     * `fade` was 0.15 m and is 0.30 by decision (334), point 1: on the first view with the bead string off the
     * black places of the fir away from its lights (weighted light under 12 of 255) go from 10.7 in 100 to 6.7
     * (the approved S1e has 4.2), the fir's middle brightness from 55 to 62 (63), its brightest needles from 116
     * to 120 (143), with as many lit points and the same core. At 0.40 the green goes towards olive and the
     * bulbs' burnt cores widen. The light and dark inside a shoot is not in this number: 0.214 to 0.227 of the
     * approved's 0.355 at the page's own pixels, 0.264 to 0.260 of 0.383 at twice them.
     * THE FAR LIGHT MADE AGAIN (the look word `farfresh`, a trial, off and outside all: decision (685), point 2).
     * Between two makings the picture is only scaled, by one number: so in twinkle and in chase it holds the
     * pattern of the frame it was made at, and a film frame drawn first in a page differs from the same frame in
     * a run. With the word, on a film frame or a still (the pool is told which: setWhole) the far light is made
     * again whenever the bulbs' light was written again (also where it is written the same: the same picture,
     * to the bit), so it is the frame's own whatever came before. The live page is not touched. A bulb dark at the making is counted at the lit ones' mean, as ever. One making, timed in
     * node on one machine: 20 ms at 7.5 ft and 800 bulbs (453,600 bytes), 29 ms at 9 ft.
     */
    far: { cell: 0.06, reach: 0.42, core: 0.05, fade: 0.3, needle: 0.5, through: 0.3, wood: 0.5, edge: 0.03, hue: 0.02 },
    /**
     * The amount (decision (346)): the fir's light by how many bulbs its strand holds. No look word: it is the
     * fir's light at every amount. Up to `from` bulbs the light is as the pool and the far light say, and nothing
     * moves. From there a straight line to `to` bulbs, where the thrown light's strength is `strength` (the pool's
     * is 1.4), the far light fades in `fade` metres and reaches `reach` metres (0.30 and 0.42 are its own), and a
     * far glass's held light is pointed: `point[0]` of itself at the round's edge, by the power `point[1]` of the
     * round's own facing, and `point[2]` of itself in its middle. Read on the first view with 800 bulbs (the
     * Fraser of 7.5 ft, micro, warm, steady, the beads off, 4 samples): as it stood 800 washed, the brightness
     * between the bulbs 75 where the approved S1e has 63, 47 bulbs in 100 burnt and the fir away from the bulbs
     * black over 6.8% of it; with these 63, 27 in 100 and 3.1% (S1e 16 in 100 and 3.6%). Without the pointed
     * glass the same light gave 68 and 49 in 100. The rule goes by the count alone and was read on that one tree.
     * The level's line alone is bent (decision (351)): straight to `bend[1]` at `bend[0]` bulbs and straight on
     * from there; the fade, the reach and the point go straight from end to end. On the straight line the
     * brightness between read 65, 64 and 68 at 650, 700 and 750 bulbs (600 has 62, 800 has 63); bent, 64, 62
     * and 64, with 36, 28 and 25 bulbs in 100 burnt. A bend of 0.70 gave 62 at 750, one of 0.78 gave 66.
     * The lamps for each metre (decision (351), point 3): the rule was read on the fir of `first` feet, where a
     * strand counts as it is. On a fir of another height the count is taken times the heights' ratio to the
     * power `close` (amountOn), and past `to` the level falls as `to` over that count: the lamps together throw
     * what `to` throw. Read on the 6 ft fir alone, whose lamps sit 1.46 times as close along the wire as the
     * first fir's at the same count and are drawn larger, the fir filling the same view: there a strand of 400
     * counts for 1,021, one of 600 for 1,532. As it stood the 6 ft fir read 73, 99 and 94 between the bulbs at
     * 400, 600 and 800 (the first fir 50, 62 and 63) with 55, 54 and 39 in 100 burnt (46, 51 and 27).
     */
    amount: { from: 600, to: 800, strength: 0.65, bend: [750, 0.74] as readonly [number, number], first: 7.5, close: 4.2, fade: 0.7, reach: 0.8, point: [0.001, 2, 0.6] as readonly [number, number, number] },
    /**
     * The pools (the look word `pools`, a trial that is off): a bulb's near light is thinned by the needles that
     * stand between the bulb and the place it lights, to 1 in e every `fade` metres, as the far light already is
     * by its own length; where a place reads a bulb of its own the far light is held back to `far` of itself, and
     * what it holds of a bulb is taken off that bulb's near light by the same share; the near light's strength is
     * `strength` times the pool's. So each bulb lights a small pool of needles and the crown between two bulbs
     * stays darker. At the level where a place reads no bulb of its own nothing changes.
     */
    pools: { fade: 0.04, far: 0.5, strength: 3 },
    /**
     * The far light at rest (decision (361), point 7). On a frame of the live page that the scene has told the
     * pool is no still (setWhole(false) of the strand's bulbs; untold, nothing waits), a change of the strands
     * leaves the far light of the amount before standing and makes the new one once, when no further change has
     * come for `ms` milliseconds: the hand that drags the amount is not made to wait a tenth of a second at each
     * stop it passes. The lamps and their near light are the new amount's at once. 0: never waits. A clock
     * that stands (a page whose time is held) is known by `stands` askings in a row with one reading, and is
     * waited by no longer.
     */
    farRest: { ms: 250, stands: 2000 },
    /**
     * The far light in slices (the look word `farslice`, a trial that is off; decision (1725), point 6): how many
     * lamps a frame of the live page adds to a far light that is being made. MEASURED in node Dec 19: 0.14 ms a
     * lamp (113 ms for 800). `high`, where a place reads four lamps of its own (High, a desk machine): 40, about
     * 6 ms of a frame's 16.7 in node, a strand of 800 in 20 frames (a third of a second). `low`, every other
     * level (Medium, a tablet; Low, a phone): 20, about 3 ms in node and so room for a machine several times
     * slower, a strand of 800 in 40 frames, inside the 46 a colour change lasts. A phone's own time: UNKNOWN.
     * `ms`: where the page has no frame call (node), a slice is no sooner than this after the one before.
     */
    farSlice: { high: 40, low: 20, ms: 8 },
    /**
     * The carry (the look word `carry`, a trial that is off): the lit tree's tone at the hero. Between its bulbs
     * the lit fir is darker than S1-lights: next to a bulb its needles are as bright (103 of 255 against 107), 6 to
     * 9 cm from the nearest they read 44 against 65, and the lowest third of the crown is 0.62 of S1-lights' where
     * the upper two are 0.71 and 0.72. With the word the far light is made by these numbers in place of its own:
     * the needles on the way thin it to 1 in e every `fade` metres, it is gone at `reach` metres, and a needle
     * takes `needle` of it and passes `through` of its through light. What the far light holds of a bulb is still
     * taken off that bulb's own near light, so no bulb is counted twice; its neighbours' longer carry does add at
     * it. The picture is the one the limbs' wood, the wire and the sockets read too: they take their own shares
     * of the longer carry. The near views take the same light: there the dark between two bulbs goes.
     */
    carry: { fade: 0.6, reach: 0.6, needle: 0.5, through: 0.3 },
    /**
     * The seat (the look word `seen`, kept and on by decision (95); H8's first variant): each bulb seated where it is
     * seen. The count of bulbs stays and so does the wire. These numbers take the place of the lay's own `seen`
     * (laySeen()): with `turned` the hand turns each bulb to a side of its wire where it has a clear level line
     * out of the tree, straight away from the trunk or to a side of that by one of `sides` (radians), when there
     * is such a side with room. With the word off no bulb moves.
     */
    seenTrial: { turned: true, sides: [0.5, 1.0] as number[] },
    /**
     * The face (the look word `face`, kept and on by decision (95); H8's second variant, standing on the seat): more of
     * the bulbs out at the tips where a lens sees them, so that the face of the tree between its middle and its
     * edge is not thinner in bulbs than the edge. The count of bulbs stays. `walk` takes the place of the walk's
     * own numbers of where the hand sets the wire down (layStops()): nine places in ten near the tips, and those
     * no deeper than 12 mm. `seen` stands on top of the seat's (laySeen()): wire that no eye outside the tree
     * sees carries a twentieth of the bulbs it would. With the word off no bulb and no wire moves.
     */
    faceTrial: {
      walk: { shallow: 0.9, inset: [0, 0.012] as readonly [number, number] },
      seen: { hidden: 0.05 },
    },
    /**
     * The spot (the look word `glow`, kept and on by decision (95); H8's third variant): a far bulb's glass is drawn
     * `swell` times as wide and as long as it is, as bright as it was, while it is under `from` pixels wide in the
     * picture; from there it comes back to its own size, which it has at `whole` pixels. So a far bulb sends more
     * light to the lens and to the halo round it, as a small hot source does in a lens, and a near one is the glass
     * it was. No needle, wood or wire takes any light more: the carry, which this is not, lit the crown between
     * the bulbs. With the word off the glass is drawn by the shader it always had.
     * Kept at 1.4 by decision (95), with the seat and the face (on in agent/look-on). What still stands off
     * S1-lights, noted and not opened: the form. Ours is a soft round ball with a wide warm rim where S1's bulb is
     * a small sharp spark (35 px of 235 and over a bulb against S1's 46, yet 183 px of 140 and over against 159);
     * and S1's needles sparkle with lit tips all over where ours are dark fronds. Neither aim of H1 is met with
     * the three on at 400 bulbs: 151 bulbs with body against 257, the low third under 30 at 0.316 (aim 0.25 at
     * most), the share over 140 at 0.078 (aim 0.14 at least).
     */
    glowTrial: { swell: 1.4, from: 3, whole: 12 },
    /**
     * The bulb's form, a trial (the look word `spark`, off). Read on the lone bulbs of S1-lights at its own size
     * (2752 wide), the light by pixels from the peak is 249 249 248 242 216 173 146 128: a pale core three pixels
     * out, sharp at its edge, and a long low tail. Ours with seat, face and spot at 600 is 254 254 250 240 226 211
     * 186 151: the halo's ball, its shoulder bright and orange (230/182/101 at 6 px beside 166/146/96).
     * With the word a far glass is drawn `swell` times its size in place of glowTrial's (between the same widths),
     * and `round` times its length, so that the core is the glass itself and round, not a short bar; and the halo
     * takes the numbers of `haloSpark`, whose finest level gives less. So read: 255 254 254 242 203 174 154 132.
     */
    /**
     * The sparkle (the motion `sparkle`, no look word: decision (792), point 4). The strand glows steady at `low`
     * and a few bulbs at a time flash to full: time is cut in steps of `seconds`, in each step a share `share` of
     * the bulbs flash, a different few each step, by the bulb's number and the step's alone. A flash stands whole
     * for `hold` of its step and falls to the low level over the rest, so it is seen at 30 and at 60 frames a
     * second (three and six frames a step). `low` was 0.08, under white on a strand that burns 9 times its colour;
     * the tree stood dim between the flashes, plainest on a phone at Low. It is 0.2 by decision (1661), point 2,
     * on a strip drawn at 0.08, 0.2, 0.3 and 0.4 beside Steady: a resting bulb burns 1.8 times its colour, a flash
     * is 5 times the rest and still reads as a flash. No kept frame of the film draws this motion
     * (tests/light-sparkle.test.ts), so the film's picture is as it was.
     */
    sparkle: { seconds: 0.1, share: 0.05, hold: 0.6, low: 0.2 },
    /**
     * THE SPARKLE BY ITS OWN NUMBERS (decisions (1661), point 3, (1674), point 4, and (1700); the word
     * `sparkletwo`, a word of the word all). With one number the fir between the flashes is as dim as the resting
     * lamp: at 0.2 the fir box stood at 81% of Steady on a desk at High and 85% on a phone at Low. With the word
     * the sparkle's resting level is two numbers. `lamp`: the lamp itself, its glass near and far, its socket and
     * its glow (bound 0.1 to 0.2). `thrown`: the light it throws on the fir and on what hangs in it, the pool's
     * near and far light (bound 0.35 to 0.7). The lamp's own flash is 1. `flash` (bound 1.5 to 3): the light a
     * flashing lamp throws while it flashes. `knee` and `bend` (decision (1700), point 3): close to a lamp the
     * light of one bulb bends over above `knee` of what a lamp at full gives at its glass, and keeps `bend` of the
     * rest (src/world/lights/pool.ts, bulbKneed), so the needles beside a flashing lamp do not go pale. DRAWN
     * Dec 19, desk at High, phone at Low, first view: the fir at 93 to 94% of Steady on the desk and 92 to 93% on
     * the phone; flashing dots on the desk 0.30% of the fir box (0.39% as it stood, 0.11% at flash 1); at the
     * nearest view the white dots beside a flashing lamp 35 (Steady 37; 162 with no knee). The far glass goes with
     * `lamp`: at the first view a flash is seen as the glass's own dot going bright. The room's light
     * (strandLightAt) stays on `sparkle.low`. A KEPT FRAME (a film frame, a still: the pool's `whole`) takes it
     * as the live page does (decision (1719), point 1): the app's own photo of a visitor's tree is such a frame,
     * and it is to show the fir the visitor was looking at. No film shot draws the sparkle (src/film/looks.ts),
     * so no film frame moves by it: the film's 18 pins stood on the join of the 79th, 18 held and none moved
     * (STATED by the film builder, Dec 19). ONE WORD TURNS IT OFF: ?look=all,-sparkletwo, the sparkle as it
     * stood (0.2 / 0.2 / 1), nothing made or written (src/world/lights/motion.ts, thrownOf).
     */
    sparkleTwo: { lamp: 0.15, thrown: 0.7, flash: 2, knee: 0.4, bend: 0.15 },
    /**
     * The motions that read (the look word `showmotion`, kept under the word all: decisions (785), point 5, and
     * (792), point 2: a motion a visitor picks and cannot see is a fault). Without the word a twinkling bulb dims to 15% for an eighth of its time, a chase is a head 7% of the
     * strand long over bulbs at 25%, and a fade breathes from 30% to 100% in 4 seconds: on a strand that burns
     * past white none of them is seen. With it: `twinkle` each bulb goes out (to `least`) and comes back, at a rate
     * of its own between `rate` [from, to] turns a second, out where its wave is over `from` and whole `over`
     * above that; `chase` a band `wide` of the strand's length runs up it in `seconds`, the rest at `least`;
     * `fade` the whole strand breathes from `least` to 1 in `seconds`.
     */
    motionTrial: {
      twinkle: { rate: [0.5, 1.4], from: 0.3, over: 0.3, least: 0 },
      chase: { seconds: 2, wide: 0.1, least: 0.03 },
      fade: { seconds: 2, least: 0.04 },
    },
    /**
     * The near Micro as a glass lamp (the look word `microglass`, kept under the word all by decision (811),
     * point 6: decisions (799), point 5, and (811), point 2,
     * by approved L1). The bulbs the pick finds near the lens (micro.pick) are drawn round, of `sides` sides: a
     * glass capsule whose dome turns in from `shoulder` of its length and closes round (`point`: a sealed point's
     * half width and length; nought, none, as L1 has none), in the fine socket turned as round. Burning: the
     * glass is clear, its wall holding little of the colour (`wall`, `deep` deeper than the light's own colour)
     * and told by its rim, brighter there by `rim` (a number under nought; over nought the rim is darker); the
     * core is a small hot place `core[0]` along the glass from its middle (-1 its foot, 1 its tip), `core[1]` of
     * half the glass long; round it the colour glows by `glow[0]` over `glow[1]` of the glass's half width, and
     * only in its middle it is white, by `white[0]` over `white[1]`; `clear` is how far that glow pales toward the
     * core, as light seen through clear glass, and how grey the dark glass is (0 the set's colour alone). Dark: the set's colour by `unlit[0]`, and by
     * `unlit[1]` more at the rim, with a glint of `glint[0]`, of which a burning glass keeps the share `glint[1]`.
     * About a burning glass its glow (decision (815), point 5): a round of the light's own colour laid over what
     * stands about the lamp, `halo[0]` strong at the core, `halo[1]` of the glass's half width wide, falling
     * off by `halo[2]`; by how far the bulb burns, so a bulb that is down has none. It stands `halo[3]` of the
     * glass's half width behind the core, so the lamp's own glass and socket cover it. Two triangles a lamp picked.
     */
    microGlassTrial: { sides: 40, shoulder: 0.77, point: [0, 0] as [number, number], wall: 0.16, deep: 0.2, clear: 0.6, rim: -1.6, core: [-0.4, 0.05] as [number, number], glow: [1.3, 0.85] as [number, number], white: [6, 0.2] as [number, number], unlit: [0.03, 0.14] as [number, number], glint: [0.6, 0.25] as [number, number], halo: [0.4, 7, 5, 2.5] as [number, number, number, number] },
    /**
     * THE GLOW DRAWN LAST (the look word `glowlast`, a trial the word all switches on, its forty-third: decisions
     * (931), point 5 and (940), point 3). The glow about a near lamp is a round card, soft to its edge, laid over what stands about the lamp
     * by adding its light. The strand's wire is drawn in the same pass, blended and writing no depth, and it was
     * drawn after the card: so the wire stood over the glow in its own full outline, a straight line through the
     * round, and in a near frame the glow read as a square patch (film frame 1507: the lower edge of the glow was
     * the upper line of the wire). With the word the card is drawn in the place `order` of that pass, after the
     * wire and every other blended shape that keeps the place 0, so its light lies over them as over the fir.
     * Nothing else of the card changes: the same two triangles a lamp picked, the same shaders and numbers.
     */
    glowLast: { order: 1 },
    /**
     * The glow's wash in a burning glass (the look word lampwash, off by itself and on under the word all, its
     * forty-seventh, by decision (981), point 4; first: decision (971), point 3):
     * the share of the edge's own light the inside may reach, the allowance for what stands behind the glass (by
     * the lamp's level and the weight of its colour), and the most the wash adds, all in linear light.
     */
    lampWash: [0.36, 0.19, 0.064] as [number, number, number],
    /**
     * THE LAMP'S OWN BODY (the look word `lampbody`, a trial the word all switches on, its forty-sixth: decisions
     * (924), point 7, (931), point 4, and (969), point 3; by approved L1). It touches only the lamps the pick finds near the lens: the
     * near glass lamp and its round socket. Without the word a burning glass is a milky pill of its colour with a
     * soft white blot, the socket's slots are black bars, and a dark glass is near black. With it, paint alone:
     * THE LIT BULB is clear glass: `wall` of the colour in the wall, and a fine pale line where the glass turns
     * away from the lens (`edge`: from where and whole, as one less the facing, its strength burning and dark).
     * Low in the glass a small hot filament (`glow` and `white`: each its strength and its width in half widths of
     * the glass), in the dome a spot of its light (`dome`: where along the glass, -1 its foot and 1 its tip, how
     * wide, how strong), and under the filament the stem's two pale legs (`stem`: their half width at the foot and
     * at the filament in half widths of the glass, the line's width, its strength).
     * DRAWING TWO (decision (956), point 4), paint alone again. The inside of the lit glass is lit by its filament
     * as the needles beside the lamp are, and is no darker than they: `body` is its strength and how wide it lies
     * about the filament, in half widths of the glass. The edge is the lamp's own light in the glass and never one
     * even line: strongest beside the filament, it fades along the glass toward the dome to the share `fall[0]`
     * over `fall[1]` half widths; inside the line the thick glass glows in a soft band (`thick`: from where and
     * whole, as one less the facing, its strength), which fades with it. One hot filament: the dome is a soft wide
     * glow, less bright than the filament. Under the filament the stem is folded: a fine pale bow between the two
     * legs (`fold`: how far from the filament in half widths, the line's width, its strength).
     * DRAWING THREE (decision (965), points 5 and 6): THE GLASS IS SEEN THROUGH, at the lamps the pick finds near
     * the lens only. The glass is blended over what stands behind it: its own light and the room's on it are laid
     * over that, and `see` is how much of it the glass covers, in its middle, in its thick wall, at its edge line
     * and at the stem; burning, the filament covers what is behind it whole. So dark shows through the middle of
     * a lit glass, its rim burns in the lamp's colour, and the light sits in the filament and in a small spot in
     * the dome (`wall`, `body` and `dome` are the less for it). The glass is drawn in the place `order` of the
     * blended pass: after the wire, before the glow, which keeps its own place (glowLast). The lamps picked are
     * drawn from the back to the front (pick.ts, farthestFirst), so a near lamp behind a near lamp shows through
     * the glass before it. No draw, no triangle and no copy of the picture more; what is behind is not bent.
     * THE SOCKET is a moulded form: a slot darkens its green by `slot` at most, soft at its edges, and a rib's back
     * is lighter by `rib`; one soft light lies down the side turned up and to the lens, `sheen` strong, `gloss`
     * tight, of the socket's own green made paler. The groove the socket's shape has under its collar is shaded
     * (`groove`: from where and to where under the collar's lower edge in metres, the share of the green it takes
     * away at most; never black).
     * THE UNLIT BULB is clear glass that takes the room's light (`room`: its share, and the least it reads, so a
     * bulb that is down or out is never a black disc): a grey body tinted by the set's colour (`unlit`), the pale
     * edge line, the stem's legs seen pale in it (`unlitStem`), a glint and a long soft `streak`.
     * No triangle and no texture more.
     */
    lampBody: {
      wall: 0.06,
      body: [0.03, 2.6] as [number, number],
      edge: [0.55, 0.92, 0.9, 0.14] as [number, number, number, number],
      thick: [0.45, 0.95, 0.45] as [number, number, number],
      fall: [0.12, 1.6] as [number, number],
      glow: [0.9, 0.4] as [number, number],
      white: [6, 0.16] as [number, number],
      dome: [0.8, 0.22, 0.75] as [number, number, number],
      fold: [0.72, 0.08, 0.6] as [number, number, number],
      groove: [0, 0.001, 0.55] as [number, number, number],
      see: [0.12, 0.45, 0.9, 0.7] as [number, number, number, number],
      order: 0.5,
      stem: [0.4, 0.72, 0.16, 0.6] as [number, number, number, number],
      slot: 0.62,
      rib: 0.2,
      sheen: 1,
      gloss: 14,
      room: [1, 1.5] as [number, number],
      unlit: 0.02,
      unlitStem: 0.05,
      streak: 0.05,
    },
    /**
     * The real bulb of the larger kinds (the look word `realbulb`, a trial, off, outside the word all: decision
     * (785), point 4). Without the word a C9, a globe, a bubble, an icicle and a candle bulb are the stand-in's
     * flat ball of 6 sides. With it each is a round glass body on a socket: `sides` round the glass, `shapes` the
     * body's line from its foot to its tip as [share of its length, share of its half width], `length` its length
     * in widths. The light: `wall` the colour's strength in the glass at its edge, `core` what the middle adds and
     * `coreTight` how tightly, `white` the white of the middle and `whiteTight` how tightly, `unlit` the glass with
     * the strand off [its body, its paler rim], `glint` a window's glint on the unlit glass, `socket` the socket's
     * colour, [its length, its width] in the glass's widths and what share of the glass's light it takes, and
     * `far` the glass's width in pixels from which, down to which, the bulb is the stand-in's flat light again.
     */
    realBulbTrial: {
      sides: 24,
      length: { c9: 2.1, globe: 1.08, bubble: 3.4, icicle: 4.6, candle: 2.3 } as Readonly<Record<string, number>>,
      shapes: {
        c9: [[0, 0.5], [0.1, 0.78], [0.24, 0.96], [0.36, 1], [0.52, 0.93], [0.68, 0.78], [0.8, 0.58], [0.9, 0.39], [0.96, 0.23], [0.99, 0.11], [1, 0]],
        globe: [[0, 0.34], [0.05, 0.5], [0.14, 0.74], [0.27, 0.91], [0.42, 0.99], [0.56, 1], [0.7, 0.93], [0.83, 0.77], [0.93, 0.52], [0.985, 0.25], [1, 0]],
        bubble: [[0, 0.55], [0.05, 0.9], [0.12, 1], [0.19, 0.9], [0.25, 0.55], [0.29, 0.34], [0.9, 0.31], [0.97, 0.2], [1, 0]],
        icicle: [[0, 0.7], [0.06, 0.95], [0.14, 1], [0.4, 0.74], [0.7, 0.42], [0.92, 0.16], [1, 0]],
        candle: [[0, 0.5], [0.1, 0.8], [0.26, 1], [0.44, 0.9], [0.64, 0.62], [0.84, 0.3], [1, 0]],
      } as Readonly<Record<string, readonly (readonly [number, number])[]>>,
      wall: 0.5,
      core: 1,
      coreTight: 5,
      white: 2,
      whiteTight: 24,
      unlit: [0.05, 0.16],
      glint: 0.35,
      socket: { colour: [0.02, 0.05, 0.024], size: [0.4, 0.56], lit: 0.5 },
      far: [28, 8],
    },
    sparkTrial: {
      swell: 2.3,
      round: 0.47,
      /**
       * The bulbs' mark (decision (186), way A; (191), by (ii)). With the word the strand's glass writes its place
       * into the picture's alpha: 1 is no bulb, what stands under 1 is a bulb's share of that place (the glass of
       * the first drawing writes 0, the soft glass of the second and third takes its own share off; the light
       * round a bulb leaves the alpha as it is). The halo reads it (haloKept): a place whose share is one in `mark`
       * or more counts as the bulb's whole, since a bulb is far brighter than what stands behind its edge.
       */
      mark: 8,
      /**
       * Which drawing of the word stands: 3, the third (below), by decision (306), point 4 (b); 1 as kept by
       * decision (131) and 2 the second are asked by the word spark:1 or spark:2 in a page's address (setSparkDrawing).
       */
      get variant(): 1 | 2 | 3 {
        return sparkDrawing;
      },
      /**
       * The second drawing (decision (131), a, b and c). `top` is the most light a glass gives that is not seen
       * as from near (linear), and `pale` how far it is paled toward white: its core then tops under the picture's
       * clip, as S1's does at 249 (252/249/239), where the first stood flat at 255. A far glass is a round of
       * light with a soft edge, whatever the sides of its shape: `rim` is where in the glass's round the light is
       * gone, and over how many pixels it falls there. The sizes are spread by what a strand gives. `turn` is the
       * size of a bulb seen end on and of one seen from the side, in times `swell`: the glass shows 25 square mm
       * end on and 54 from its side (its radius and its length), so a bulb end on is the smaller. `deep` is the
       * size of a bulb deep in the needles, and between which two shares of the crown's reach it comes to its
       * whole (a bulb's place over the crown's reach at its height: the tenth of 600 stands at 0.87, the middle
       * one at 1.00, the ninetieth at 1.16): the needles before a small one cover it, half or more. A far bulb is
       * small by its distance, as it was. `swell` is this drawing's own.
       * A glass held so feeds the halo next to nothing (the halo reads the picture at 540 rows, and only what is
       * over 1 there). So the light round a far bulb is drawn with it, one flat piece a bulb laid over the picture
       * before the glass, adding light and hiding nothing: `skirt` is how far it reaches (in times the core's
       * radius), its light at the core's edge (a share of `top`, in the bulb's colour paled half as far), and the
       * power it falls by from there to its own edge, where it is gone with no step. Read on S1's lone bulbs, linear: 0.14 at twice the core's radius,
       * 0.06 at 2.7 times, 0.015 at 3.7 times, of a core near 2.8. The halo's numbers are the first drawing's.
       */
      second: {
        swell: 4.4, top: 1.45, pale: 0.8,
        rim: [0.8, 1.5] as readonly [number, number],
        turn: [0.6, 1.15] as readonly [number, number],
        deep: [0.45, 0.85, 1.1] as readonly [number, number, number],
        skirt: [4.5, 0.2, 6] as readonly [number, number, number],
        /**
         * The glass as from near under this drawing (in place of `micro.near`'s wall, middle and rim): its wall is
         * dimmer, so that it stands under the curve's flat top and the round of the glass shows as a fall of
         * light from its middle to its sides, with the bright line at its rim; the first stood whole between 208
         * and 247 and read as a flat cream face. The filament is as it was.
         */
        near: { wall: 0.02, middle: 0.09, rim: 0.25 },
        /**
         * With `finebulb`: how strongly the socket's flat top takes the glass's light at the glass's foot (in
         * place of `micro.pick.ringTop`): a faint light there, not a mint line (decision (143), point 3).
         */
        ringTop: 0.25,
      },
      /**
       * The third drawing (decision (157), point 3), on the second's base: `swell`, `top`, `rim`, `turn`, `deep`
       * and `ringTop` are the second's words with this drawing's own numbers.
       * THE FORM. A far glass is a short capsule along the bulb's own length, found in the picture by the lens's
       * line and so round at every size, with no sides: its round is `rim[0]` of the drawn glass's (its edge falls over `rim[1]` pixels, and over no more than `rim[2]` of
       * the round of a small one), and its
       * straight part `stretch` of that round to either side of its middle. A bulb seen end on is a disc, one
       * from its side `1 + stretch` times as long as wide. The shape made for the whole tree only bounds it, its
       * points `clear` times as far out as its sides need to clear the round: no triangle more.
       * THE FALL'S COLOUR. The far glass is paled by `pale[0]` at its middle and `pale[1]` at its edge, from
       * `pale[2]` of its round on, and the light round it by `skirtPale` (at the core's edge, at its own):
       * S1's bulbs go from cream (252/249/239) by 252/243/208 at 3 px to gold (166/146/96 at 6, 119/106/58 at 9).
       * THE PEAK. Where the glass's tip is, `peak[2]` of the capsule's half length from its middle, a bulb whose
       * tip turns to the lens is `peak[0]` times brighter over the top, in a place `peak[1]` of the round in
       * size: none where the tip turns to the lens by `peakTurn[0]` or less (1 is straight at it), whole from
       * `peakTurn[1]`. So some bulbs reach the picture's top and not all, as on S1 and S1e (S1's middle bulb
       * peaks at 249; 0.0073 of its tree is at 250 and over, and 0.0056 of S1e's), and by what the strand gives.
       * `halo` is this drawing's own gains and mosts of the halo (in place of haloSpark's): its second and third
       * levels give far more than the halo's own, a wide faint light that gives the crown its light back (the
       * share over 140, the low third's dark, the mean by thirds). ITS COST: the halo cannot tell a bulb from
       * any other bright thing, so a large one gets a rim it had not; the fire in the hearth, in the first view,
       * goes from 42/23/13 to 146/72/23 in the 8 px round it. With haloSpark's numbers here nothing off the
       * bulbs moves, and the crown reads 0.095 over 140, 0.290 dark, 99.3/71.6/63.6 by thirds.
       * NEAR, read on L1's micro bulb (the light along the glass, from the socket's rim to the tip, at 0.1, 0.3,
       * 0.5, 0.7 and 0.9 of its length: 128, 249, 186, 184, 254; the second gave 246, 255, 254, 211, 194):
       * `near.filament` is the filament's place along the glass (-1 the foot, 1 the tip), its size in the glass's
       * round and its strength; it is found by the lens's line to that place, so it is bright from every side.
       * `near.foot` is how far the wall is darkened at the socket's rim and where along the glass it is whole;
       * `near.tip` the round top's light (white), and between which places along the glass it comes (as the filament's);
       * `near.pale` how far the wall pales the bulb's colour (in place of `micro.near.pale`): L1's wall is amber.
       */
      third: {
        swell: 4.4, top: 1.45,
        rim: [0.75, 1.5, 0.6] as readonly [number, number, number],
        stretch: 0.35, clear: 1.03,
        turn: [0.6, 1.15] as readonly [number, number],
        deep: [0.7, 0.85, 1.1] as readonly [number, number, number],
        pale: [0.8, 0.1, 0.15] as readonly [number, number, number],
        peak: [2.5, 0.45, 0.5] as readonly [number, number, number],
        peakTurn: [0.4, 0.8] as readonly [number, number],
        halo: { gain: [0.12, 1, 2.2, 0, 0, 0], most: [5, 0.3, 0.2, 0, 0, 0] },
        skirt: [3.5, 0.1, 3.9] as readonly [number, number, number],
        skirtPale: [0.35, -0.4] as readonly [number, number],
        near: {
          wall: 0.02, middle: 0.055, rim: 0.15, pale: 0.08,
          filament: [-0.25, 0.25, 3.5] as readonly [number, number, number],
          foot: [0.9, -0.2] as readonly [number, number],
          tip: [1.2, 0.72, 0.86] as readonly [number, number, number],
        },
        ringTop: 0.25,
      },
    },
    /**
     * The lamp (the look word `lamp`, decision (361), point 3, the first thing): the far glass of the third
     * drawing of `spark` as a small round star and not a white capsule. With the word the far glass has no
     * straight part (`stretch`: a round from every side), it is drawn `swell` times its size, and it is pointed
     * at every amount by `point` (the amount's own point, which comes in past 600 bulbs, gives way to it): its
     * held light is `point[2]` of itself in its middle and falls to `point[0]` of that at the round's edge by
     * the power `point[1]` of the round's own facing. Each lamp is dimmed by how deep it sits: `dim[0]` of
     * itself where its place over the crown's reach is `dim[1]` or less, whole from `dim[2]` (the same place the
     * third's sizes go by), the light round it with it. `peak` takes the place of the third's: how far over the
     * top a lamp whose tip turns to the lens goes, in how large a place of the round, and where along it.
     * Nothing else of the third moves, and a glass seen from near is as it was. At the level whose places read
     * no lamp of their own (Low) the glass is told the third's own numbers and is drawn as it was: the warm pool
     * does not reach that level, and the small dim lamp without it left the fir darker there (its middle
     * brightness 73 to 67).
     */
    lampTrial: {
      swell: 4.4, stretch: 0,
      point: [0.001, 3, 0.8] as readonly [number, number, number],
      dim: [0.6, 0.85, 1.12] as readonly [number, number, number],
      peak: [1.2, 0.3, 0.5] as readonly [number, number, number],
    },
    /**
     * The far lamp's own size past 600 bulbs (the look word `fuller`; decision (460), point 6, on with the word
     * `all` by decision (467)). Up to 600 bulbs nothing moves: the far glass is drawn lampTrial.swell times its size. From there
     * a straight line to 800 bulbs and over, where it is drawn `swell` times its size: SMALLER, so that a lamp
     * among many is a small point with the fir dark round it and not a pale disc in its own light. The line is
     * fullerShare's. Nothing else of the lamp moves: its strength, its point, its dimming by depth, the deep
     * lamp's share of the size, the light round it (which goes by the glass's size, as it did).
     * READ at the first view with 800 bulbs (the Fraser of 7.5 ft, the bead string off, pixel ratio 2, 4
     * samples, beside the approved S1e at its own pixels), before and with the word, the approved's last: lamps
     * that count (a lit point whose light smoothed over 1.5 px is 200 or more) 105 to 130 (171), lit points 546
     * to 637 (773), a light's width at half height 5.9 to 6.0 px (7.9), the lamp's own core 5.5 to 5.0 px (6.5),
     * the fir's light 86.5 to 84.5 (82.8), the plain green share 38 to 35 in 100 (32), the fir between the lamps
     * 59 to 57 (60), burnt 14 to 13 in 100 (15). WHY smaller: a lamp counts where it rises 70 over the middle
     * light of the 15 px round it; of the burnt places 6 to 10 px wide 43 of 97 held a lit point, of the
     * approved's 80 of 105. Drawn LARGER (5.2) the lamps that count fell to 60 and the lit points to 444. At 3.8
     * they read 127 and 616, at 3.2 129 and 667 with 4 of the 14 widest holding a point.
     * ON THE RECORD WITH THE WORD (decision (467), point 3), three that go the wrong way by a little: burnt 14
     * to 13 in 100 (15), the fir between the lamps 59 to 57 (60), light and dark in the shoot 0.415 to 0.423
     * (0.383); strong edges stand at 67 in 100 (66). With 600 bulbs and the word on no pixel of the first view
     * moves, nor with the strand off, nor at Low, where the word is off as the lamp is. At Medium it is on as at
     * High: lamps that count 109 to 138, lit points 537 to 627. The 6 ft fir with 800 bulbs: 103 to 134 and 430
     * to 507. Frost against Cool over 24 steps at 800 bulbs: 7.22 to 6.66 in 100 of the fir's box.
     * THE FLOORS at this view (decision (460), point 4; decision (539), point 2): the lit points 600 or more and
     * the lamps that count 130 or more. With the look word `slim` on the lit points' floor is 570 (it reads 580,
     * with 135 lamps that count: fraser.slim); the lamps' floor does not move.
     */
    fullerTrial: { swell: 3.5 },
    /**
     * The tree's light (the look word `lit`, a trial of decision (659), point 9: off, and not under the word all).
     * Two numbers, read only with the word (a third, the lamp's dimming, is out of it: see the last lines). `far` multiplies the share of the
     * far light a needle takes (warmTrial.far), the fir's own light between the lamps. `gain` stands in place of
     * tipsTrial.gain, the strength of a lamp's near light on the tips beside it. No lamp is drawn larger: the
     * glass's size, its deep share of it and the light round it are as they were. At the level whose places read
     * no lamp of their own (Low) nothing moves. No triangle, no draw call, no uniform and no texture read is added.
     * READ at the page's own first view, 1440 by 900 at ratio 2, High, the classic design with 800 bulbs, a still
     * of one sample, in the fir's box of the turn run, without and with the word, the approved S1e's last (its own
     * box, its own pixels). The bead string off: lit points 673 to 768 (773), of them lamps (200 or more smoothed
     * over 1.5 px) 169 to 188 (171), a lamp's width at half height 7.2 to 7.2 px and the broad end of them 8.8 to
     * 8.8 (8.9 and 11.7), black 3.1 to 2.3 in 100 (4.2). As the page opens: 641 to 716 and 162 to 180, a lamp's
     * width 7.4 to 7.3 and 11.4 to 10.4, the fir's mean light 74.2 to 77.5 (76.0), black 3.3 to 2.4. WHAT MAKES
     * WHAT: the gain the points (3 to 4: 80 more, most of them lit tips beside a lamp and not lamps), the dim the
     * lamps (17 to 19 more; with no dimming at all no more than with these numbers), the far share the mean (2.4)
     * and the black. A gain of 5 read 817, past the approved's. Medium moves as High does (607 to 669, 160 to 176,
     * the mean 73.5 to 76.8); the phone at Low is the same file with the word. At the 4K window (a box found, not
     * kept): 730 to 794, 165 to 180, a lamp's width 8.2 to 8.2 and its broad end 10.8 to 11.1, the mean 73.8 to
     * 77.1. The live page at 4K, the first view: 126 draw calls of 260 and 388,185 triangles, the same with the word.
     * THE DIM IS OUT OF THE WORD (decisions (662), (663), (667), point 3, and (670), point 2). All the numbers
     * above were read with a third number, `dim` (0.85, 0.7, 1.0, in place of lampTrial.dim): by the same lamps
     * matched it made the lamps' burnt middles broader (the first view +0.21 px in the mean, the 6 ft fir +0.65
     * with 41 lamps of 123 a dot or more broader), and so did a deep share of 0.72 and of 0.6 and the places half
     * way (0.78, 1.06: +0.20 and +0.74): the dim's two places lift the lamps between deep and out. With the
     * lamp's own dim whole and the far share and the gain alone (one sitting, 16 December): the first view lit
     * points 641 to 719, lamps 162 to 168, the mean 74.2 to 77.2, black 3.3 to 2.4, the same lamps' burnt
     * middles +0.02 px and none of 157 a dot broader; the 6 ft fir 493 to 552, 129 to 127, 74.6 to 77.3, 4.9 to
     * 3.8, +0.00 px and none of 125. The four lamps the count lets go at the 6 ft fir have the same light as
     * before: the needles round them are lighter, and the rule of a lit point (70 over its ground) lets them go.
     * KEPT UNDER THE WORD ALL (decision (675)), after the three states at the same numbers (800 bulbs, today to
     * lit): the turn of 0.2 degrees 654 to 714 and 170 to 169, the same lamps +0.02 px, the small points gone at
     * the next frame 3.71 to 3.47 in 100; Cool White 739 to 791, 174 to 182, the mean 85.1 to 89.0, black 1.1 to
     * 0.8, +0.05 px; the room's lights out 648 to 726, 170 to 173, 65.5 to 68.8, 5.3 to 4.1, +0.02 px; draw
     * calls and triangles the same in every pair. The lead's reading of the lamps' count for this word: no
     * matched lamp loses its own light, and the count is not under today's by more than today's own wander over
     * the turn (162, 163, 170).
     */
    litTrial: { far: 1.15, gain: 4 },
    /**
     * The lamp on a small picture at the level whose places read no lamp of their own (Low; the look word `phone`,
     * decision (492); under the word all as its twentieth by decision (506), point 3). A far lamp is sized in pixels: grown to `bulb.leastPixels`
     * and drawn `swell` times that, whatever the picture's size. On a phone the fir stands far fewer pixels high
     * and the lamp the same: 390 by 844 at ratio 1, the bead string off, a lit point's width read 26.0 in 1000 of
     * the fir's height where 1440 by 900 at Medium reads 10.6, and the fir's box 8.76 in 100 near white where the
     * laptop's has 1.00; the lamps fused in chains. With the word, at that level alone, the glass's swell goes by
     * the pixels a metre takes at the fir: whole at `whole` of them or more, less in proportion below, and never
     * under 1 (the glass's own size at its least width). The first view at 1440 by 900 has 293 (a 7.5 ft fir
     * 670 px high) and the phone's at ratio 1 has 124. `whole` stands a little over the laptop's: at 293 the
     * phone's width at Cool White with 800 bulbs read 1.56 times the laptop's, a hair over the bar of one and a
     * half (decision (492), point 5). With `dim` the lamps deep in the crown are dimmed there as the lamp's own
     * drawing dims them at the other levels (lampTrial.dim): at Cool White with 800 bulbs the lit points still
     * joined without it. DRAWN WITH THE WORD at ratio 1 (the swell 1.79): 15.2 and 0.76, with Cool White at 800
     * 18.0 and 0.52 (the laptop 12.0 and 1.80: one and a half times, AT THE EDGE, the read goes in steps of
     * one pixel of a point's area); at ratio 1.25 12.2 and 0.94, 15.9 and 0.74. On a picture where a metre
     * takes 293 px Low draws its lamp 0.96 of its size with the word. ITS COST IN LOOK: the fused lamps lit the fir; its
     * middle light on the phone goes from 103 to 64 (the laptop at Medium has 78). High and Medium are not
     * touched: the word is read only where no place reads a lamp. No triangle, no draw call, no texture and no
     * shader text is added; two numbers are told to the glass before the strand draws.
     * `lift` (decision (506), point 5): with the swell lowered the points stood but little needle was lit, and
     * the fir read hardly lit beside the laptop's. At that level a needle takes only the wide light of all the
     * lamps (no lamp of its own), and its share of it (uBulbWarm.y, the needles' alone, read with the word warm)
     * is multiplied by 1 + the lift times the share of `whole` that the pixels a metre fall short by: nothing
     * at `whole` or more. The lift is `lift[0]` up to 600 bulbs and `lift[1]` at 800, a straight line between,
     * as warmTrial.far goes. DRAWN, lamp alone, the fir's middle light (the laptop at Medium 78, with Cool
     * White at 800 90): ratio 1 from 64 to 85, ratio 1.25 from 64 to 81; Cool White at 800 from 82 to 101 and
     * from 81 to 98. One lift for both amounts did not serve: 1.5 gave Cool White at 800 109 and 105 (over 1.15
     * times the laptop's), 1 gave the release's lamps 78 and 76. The width with it: 14.5 and 12.2 in 1000 of the
     * fir's height, Cool White at 800 17.4 and 14.4 (the laptop 10.6 and 12.0). ITS COST IN LOOK: the wide light
     * is even, so a lamp stands out less from its needles: at ratio 1 with Cool White at 800 the lit points
     * that count fell from 122 to 103. No triangle, no draw call, no texture, no uniform and no shader text is
     * added; one number is told before the needles draw.
     */
    phoneTrial: { whole: 305, dim: true, lift: [1.5, 1] as readonly [number, number] },
    /**
     * The warm pool (the look word `warm`, decision (361), point 3, the third thing): a lamp's own light on the
     * needles beside it strong, short and warm, with the wide light of all the lamps together lowered. On the
     * needles alone (the pool tells it, src/world/lights/pool.ts warmByAmount; the needles' shader reads it,
     * src/world/tree/fraser.ts; the shoot's own twig and buds are drawn with them and take it too): the limbs'
     * wood, the wire, the sockets, the ornaments and the trim read the pool as they did. With the word a lamp's near light on a needle stands at the level `near` up to 600 bulbs (the
     * pool's is 1.4); past them, where the rule of the amount lowers the fir's light, it falls only by the
     * power `ease` of that lowering (at 800 bulbs the rule's level is 0.46 of the pool's, the near light's
     * 0.83 of `near`). Where a strand counts for more than 800 (the 6 ft fir, whose lamps sit closer) it falls
     * from there by the power `past` of the rule's further lowering: with the power `ease` alone the 6 ft fir
     * between its lamps read 71 at 800 bulbs against the first fir's 61. With the word grain's deeper tone a
     * power of 0.75 left it 5.4 over the first fir's at 800 (65.9 against 60.5; the bar is 5), so it is 0.85:
     * the first fir, whose strand never counts for more than 800, is not touched by it. It is the lamp's colour times `tint`, by the
     * lamp's own warmth (decision (388), point 3; tintShare of src/world/lights/pool.ts): the whole tint for a
     * lamp whose light has red over blue by `full` of their sum or more (Warm White's is 0.38 of it), none for one
     * with no more red than blue (Cool White, Frost's blue, a white), by a straight line between. Before, every
     * lamp's pool was warmed alike, and a Cool White lamp threw a pale mint pool. The far light on a needle is `far[0]` of itself
     * up to 600 bulbs and `far[1]` at 800, by a straight line. At the level whose places read no lamp of their
     * own (Low) nothing moves.
     */
    warmTrial: { near: 4, ease: 0.25, past: 0.85, tint: [1.25, 1, 0.75] as readonly [number, number, number], full: 0.3, far: [1, 0.8] as readonly [number, number] },
    /** The wire as it is drawn: two green strands twisted round each other, one ribbon that faces the lens. */
    wire: {
      /** A piece of the drawn wire is this long, and longer on a long wire: the whole wire is drawn in no more than `pieces` of them. */
      piece: 0.03,
      pieces: 2400,
      /** The middle level draws the wire through every this many of its points, and the lightest through every this many. */
      levels: [2, 3],
      /** One whole twist of the pair takes this much wire. */
      twist: 0.016,
      /** What the wire's green cover gives back of the light that falls on it (linear, matte): darker than the bark it lies on. */
      colour: [0.02, 0.05, 0.028] as Rgb,
      /** A round wire turns this share of itself to a lamp, taken over all the ways it can lie. */
      round: 0.32,
      /**
       * Wire and sockets stand in the light the tree stands in and in the crown's own shade, times this, until the
       * bulbs light them too (the second trial).
       */
      level: 1,
      /** The wire is gone where it is narrower than `gone` pixels and whole from `whole` pixels on. */
      gone: 0.7,
      whole: 1.5,
    },
  },
  fraser: {
    /** True: Fraser twigs are drawn as real needles. False, the default: the stand-in blades. Set by ?look=fraser. */
    get real(): boolean {
      return switchedOn.has('fraser');
    },
    /** Twig models made by rule; a twig takes one of them by its number. The seed picks which twigs the rule makes. */
    variants: 3,
    /** Twig models of one shoot alone, with no side shoots: the long single shoots of the open top. */
    plainVariants: 2,
    modelSeed: 1,
    /** The length of the main shoot the twig model is made for. A grown twig scales the model to its own length. */
    shootLength: 0.115,
    /**
     * A limb that forks at each year's node, as T1's do: the leader goes on and two side shoots leave, each year's
     * growth one straight stiff shoot turned a little up. The fields are told in the species rule (grow.ts).
     * between is how many limbs stand between one whorl and the next on a tree that forks.
     * silver is the share of the far shoots' silver a forked tree keeps: its shoots are seen broader.
     * needles is how much of a full shoot's needle size a short shoot keeps (1 all of it, 0 it shrinks with its
     * length); stem is the tan of a young stem on a far shoot and stemShows how much of it shows.
     * thinTop makes the young shoots of the top thin: from which share of the height to which their needles grow
     * shorter, to what share, and the share of that the leader's own needles keep. leaderOver is how far over the
     * leader the lens must stand (the sine of its height above level) before it sees the upper sides of the
     * leader's needles: they rise off an upright stem, so from beside it their under sides show.
     * over is what a forked tree's growth sets otherwise than the even growth's: limbs that rise more and straighter,
     * limbs between the whorls as long as the whorls' own and up to the top, the bend under a limb's weight only low down.
     * tint is what the needle greens are multiplied by on a forked tree (warmer: less blue), pale the colour of
     * the silver under sides there (a soft grey green, not white).
     * youngBark is where the trunk's young pale bark stands on a forked tree: how far under the highest whorl it
     * begins (m) and how far above that whorl the bark is all young, so the trunk between the top whorls is pale as T1's.
     * youngWood is the same two lengths for the wood of the limbs there: the shoots of the top whorls are young and tan.
     * lap is the boughs laid over one another (the look word `lap`, a trial on the boughs): see LapRule in src/world/tree/grow.ts.
     * topOrder is the top's shoots set in order and needled all round (the look word `whorl`, a trial): see TopOrder in src/world/tree/grow.ts.
     * forked says whether the whole tree grows so; the limb study can ask for it by itself.
     */
    limbForks: { year: 0.085, years: [3, 6], angle: 45, sway: 10, lead: 1, side: 1, least: 0.04, up: 0.5, green: 2, deep: 2, spread: 0.45, tilt: 0.4, cup: 0.15, reach: [-0.1, 0.1], liftSway: 34, liftMost: 60, topWhorl: { shoot: 0.105, lift: [32, 50] }, whorl: 0.9, whorlSpread: 0.5, roll: 80, betweenAt: [0.1, 0.9], foot: { below: 0.25, longer: 0, down: 28, edge: 0.12, few: 0.3, sway: 0.45, swayBetween: 0.2, downBetween: 0.5 }, betweenTop: 0.75, leaderTwigs: 1, underBud: [3, 0.028, 0.012, 0.9], between: 7, leaderTip: 0.07, bud: [0.022, 0.009], thinTop: { from: 0.62, to: 0.8, share: 0.9, leader: 0.8, leaderKeeps: 0.98, leaderOver: 0.57 }, over: { outlineBy: [[0.1, 0.266], [0.2, 0.274], [0.3, 0.283], [0.383, 0.255], [0.44, 0.225], [0.5, 0.199], [0.559, 0.186], [0.65, 0.155], [0.735, 0.122], [0.86, 0.08], [0.9, 0.02], [1, 0.012]], lift: [12, 52], liftCurve: 0.7, upturn: 0.05, betweenBelow: 2, betweenReach: 1, limbHang: { below: 0.3, power: 1.5, leave: 16, stray: 0.45 } }, silver: 1.2, silverFew: 3, silverLeast: 0.03, silverEnd: [0.45, 0.1], upper: { from: 0.45, full: 0.65, lift: [32, 52], between: 0.4, bare: 0.25, limbs: 0.9, hangFrom: 0.3, hangClear: 0.1 }, hangWithin: 1, hangAbove: 0.16, layers: { share: 0, apart: 0.14, keep: 1, back: 0.06, from: 0.41, full: 0.45, flat: 1, level: 0, over: 0.02, plate: 0.015, reach: 1.5, near: 0.8, own: 0, lie: 0.8, loose: 0.2 }, boughs: { share: 1, apart: 0.15, keep: 1, back: 0.06, from: 0.24, full: 0.45, flat: 1, level: 0, over: 0.02, plate: 0.03, reach: 1.5, near: 0.8, own: 0, lie: 0.8, loose: 0.2, fan: 0.3, stray: 0.1, lean: 0.15, sag: 0.15, notch: 0.08, edge: 0.55, wave: 0.05, waves: [[1, 1], [2, 0.8], [3, 0.5]], drift: [2.5, 4], hold: [0.41, 0.45], proud: [0.02, 0.14] }, size: { by: 1.095, upTo: 0.86, reach: [[6, 0.62], [7.5, 0.764]], edge: [[6, 0.0965], [7.5, 0.0888]], droop: 1, clear: 0.2, near: [[6, 0.2423], [7.5, 0.281]] }, lap: { arch: 0.1, crest: 0.6, lie: 0, spread: 0.3, cup: 0.1, roll: 50 }, topOrder: { from: 0.725, whorl: [45, 54], under: [35, 49], long: [0.095, 0.1], turn: 0.04, round: [0.72, 0.76] }, drawIn: 1, shootMost: 0.17, leaderRound: 3, youngThick: 0.5, tint: [0.6, 0.81, 0.8] as Rgb, pale: [0.137, 0.146, 0.134] as Rgb, needles: 1, stem: [0.11, 0.075, 0.048] as Rgb, stemShows: 1, youngBark: [0.3, 0.02], youngWood: [0.22, 0.04] as readonly [number, number] },
    /**
     * Small shoots of the drawing's own (the look word `twiglet`, a trial, off and not under the word all;
     * decisions (519), point 5, and (522)). The wood and the shoots grow as they do; these are added after, in a
     * list that only the needles' drawing reads (addedShoots in ../world/tree/fraser.ts). No hang place moves, and
     * the lamps' lay, the balls' seat, the packing and the beads' rest read the grown shoots as before. They cast
     * nothing in the crown's shade, so the shade the lamps and the trim are lit by stays as it is.
     * A grown shoot of `from` metres and more carries one small shoot for every `step` metres of its length past
     * `clear`, at most `most`. Each leaves the shoot `lean` degrees off its way (give or take `leanWide`), turned
     * round it to one side and the other in turn, `roll` degrees up out of the spray's plane and give or take
     * `rollWide`, so that the spray is no flat fan. Its length is the shoot's times `long` (from the first to the
     * last along it), and none is shorter than `least`.
     * A level that asks less detail than `lowBelow` (Low asks 0.173, Medium 0.46) draws the share `lowShare` of
     * them, the same ones at every look: no place rests on them, so the levels may differ here.
     * In a near picture the added shoots are ranked apart from the tree's own, nearest first, against `caps`: how
     * many of them are drawn at the full make at most, how many at the lighter make or better, how many as thin
     * needles; the rest are far cards. So an added shoot never takes the make from a shoot of the tree's own, which
     * holds the make it holds with no shoot added, at any eye (decision (542), point 4; at film frame 599 the
     * shoot that bears the hook lost its three buds to them). None is full: a full shoot is 10,476 triangles, a
     * lighter one 664, a thin one 122, a card 12, so the caps cost 53,500 triangles at most in one pass.
     * DRAWN three times at the first view with 800 bulbs, the bead string off (2880 by 1800, High). How far the
     * strokes run one way, over rounds of 4, 8 and 16 px: the fir as it stands .373 .265 .186, the approved
     * picture .313 .215 .134. The share of black in 100: 4.9 and 4.2. The lamps that count: 130 and 171.
     *   1. 13,616 shoots, 694 m (the grown shoots are 1,047 m), turned up out of the spray: .314 .214 .149,
     *      but the crown fills (black 2.7) and 23 lamps that count are hidden.
     *   2. 7,388 shoots, 300 m, in the spray's plane: black 4.1, 10 lamps fewer, .347 .243 .169: the long
     *      strokes still read.
     *   3. THESE: 12,721 short tufts, 329 m, all round the shoot: .329 .226 .156, 8 lamps fewer, black 3.5;
     *      62,332 triangles more at High, 54,223 at Medium, 22,658 at Low on one tool, no draw call more.
     * The dark and the lamps fall with the metres of needle added, whatever the turn: about 300 m is the most.
     */
    twiglet: { from: 0.07, clear: 0.03, step: 0.04, most: 3, lean: 55, leanWide: 15, roll: 0, rollWide: 90, long: [0.26, 0.2] as readonly [number, number], least: 0.018, lowBelow: 0.3, lowShare: 0.5, caps: [0, 50, 190] as readonly [number, number, number] },
    /**
     * Long shoots with shorter needles (the look word `slim`; decision (528), point 3; on with the word `all` as
     * its twenty-first by decisions (539), point 6, (541), point 5 and (542). Beside the lit lamps a long shoot of the lower limbs reads as a broad feather and a bough
     * of them as a fan. With the word the needles' drawing gives a shoot of `to` metres and more needles of the
     * share `share` of their size, a shoot of `from` metres and less its own, and between the two by its length.
     * Only the needles change: every shoot's stem is drawn on its own line at its own length, so the wood still
     * runs under every hook, lamp and bead rest, and nothing that is grown or read by the lay, the seat, the
     * packing or the rests moves. The word draws the tufts of `twiglet` as well, so that one word is the whole
     * make: the tufts fill between the shoots what the shorter needles open, and the shorter needles give back
     * the dark and the lamps the tufts took (first view, 800 bulbs: black 4.9 in 100 as it stands, 3.5 with the
     * tufts alone, 4.7 with both; lamps that count 130, 122, 135). Only the tree's own shoots take it: a room's
     * greens are drawn as they were with the word on (decision (535), point 3).
     * A level that asks less detail than `offBelow` (Low asks 0.173, Medium 0.46) does not take the word: its
     * needles are whole and none of the added shoots is drawn or counted, so Low with the word is Low without it,
     * to the pixel (decision (541), point 2). On a phone at Low the word made the lamp wider against the laptop's
     * than the bar of (492), point 5 allows (15.4 against 10.0 in 1000 of the fir, 1.54 times; the bar is 1.5).
     * What Low still pays with the word: the added shoots are made and held, not drawn.
     * THE FLOORS at the first view with 800 bulbs (the measure of lights.fullerTrial's lines; decision (539), point
     * 2): with the word the lit points read 570 or more, without it 600 or more; the lamps that count 130 or more
     * either way. READ with the word as it stands here: lit points 580, lamps that count 135, black 4.7 in 100
     * (without it 637, 130 and 4.9).
     */
    slim: { from: 0.07, to: 0.14, share: 0.5, offBelow: 0.3 },
    forked: true,
    /**
     * How the forked fir chooses its hang points (kit/REQUESTS.md, row 97): the places with the most free air before
     * a ball come first. under is where under a shoot a place is offered, as a share of the shoot's length. A ball's
     * middle hangs half its width and drop under its point, and it is judged on the level line straight out from the
     * trunk, from the ball's skin to out metres, as wide as the ball. rungs are the most shoots that may stand before
     * the ball on each rung of the ladder (0 is free air); a place on no rung is chosen as it was before. widths are
     * a Small, a Medium and a Large ball in metres, and judge is which of them the ladder is read for. end is the
     * least length of shoot left past a place, in metres: a hook's curl closes over the shoot, so a place nearer the
     * shoot's free end than a curl and a half moves in along its own shoot to that distance. It is the fir's own
     * number; a test holds it at or above a curl and a half of the hook the ornaments hang by.
     * inner asks a second list of places beside the first (GrownTree.hangsInner; kit/REQUESTS.md, row 133): a place
     * further in along a shoot, at `at` of its length from its base, under each shoot of `least` metres and longer.
     * No rule takes from that list, and the first list is the same to the byte with it or without it.
     */
    hangPick: { on: true, under: 0.95, end: 0.0081, drop: 0.015, out: 0.6, rungs: [0, 2, 5], widths: [0.05, 0.067, 0.09], judge: 1, inner: { at: 0.58, least: 0.1 } },
    /** Side shoots of a twig: where they leave the main shoot (share of its length), their angle and length. */
    sideShoots: [
      { at: 0.3, angle: 42, length: 0.58 },
      { at: 0.48, angle: -40, length: 0.5 },
    ],
    /**
     * How the real Fraser fir grows (the fields of a species rule in src/world/tree/grow.ts), read off T1: whorls of
     * limbs that sweep up at the tip, shorter limbs between the whorls, the widest whorl low on the tree, uneven
     * limb lengths, a bare leader. Used by the grower only while the switch is on.
     */
    growth: {
      across: [0.64, 0.328],
      tiers: 14,
      perTier: [8, 5],
      lift: [0, 45],
      taper: 1,
      skirt: 0.13,
      leader: 0.19,
      jitter: 0.7,
      sag: 0.07,
      upturn: 0.17,
      sides: 15,
      twigGap: 0.044,
      twigLen: 0.115,
      between: 3,
      betweenReach: 0.9,
      widest: [0.06, 0.85],
      reachJitter: [-0.3, 0.12],
      twigUp: 0.4,
      parts: 6,
      bareLeader: true,
      leaderTwig: 0.7,
      leaderBare: 0,
      leaderShoots: 0,
      leaderSplay: 0.8,
      betweenBelow: 0.8,
      shootsAbove: 0.6,
      shootGap: 3.5,
      shootSides: 0.3,
      hangAlong: 2,
      liftCurve: 0.8,
      shootFrom: 0.05,
      rootFrom: 0.198,
      limbHang: { below: 0.55, power: 1.5, leave: 16, stray: 0.45 },
      // Read off T1: half the crown's width at 30, 50 and 70 percent of the crown (0.50, 0.35 and 0.26 of its height),
      // its widest place a little under a third of the way up, the top whorl's short shoots and the thin leader.
      outlineBy: [
        [0.1, 0.18],
        [0.2, 0.25],
        [0.3, 0.252],
        [0.383, 0.202],
        [0.559, 0.148],
        [0.735, 0.106],
        [0.86, 0.06],
        [0.9, 0.02],
        [1, 0.012],
      ],
      limbInside: [0.08, 0.35],
      skirtEdge: 0.176,
      hangOutside: 0.5,
      /** How far inside the tips of the branches the strand's wire lies on this tree, in metres (the kit: pushed into the tree by a set depth). */
      strandInset: 0.05,
      hangOnTwigs: true,
    },
    /** The bark of the limbs and the trunk: its two browns, how dark it is deep in the crown, how rough it is. */
    bark: {
      colour: [0.14, 0.085, 0.05] as Rgb,
      dark: [0.035, 0.022, 0.015] as Rgb,
      /** The young bark of the leader above the top whorl: a pale straw green, as T1's leader is. */
      leader: [0.36, 0.33, 0.19] as Rgb,
      /** The young wood of the shoots of the top whorls on a forked tree: a pale tan, as the shoots round T1's leader are. */
      youngWood: [0.27, 0.22, 0.12] as Rgb,
      innerShade: 0.3,
      /** The share of a light that still reaches a limb where the crown hides the light, so a limb shows in a dark gap. */
      innerLit: 0.14,
      rough: 0.9,
      /** Under the lowest limbs the trunk stands clear of the needles: over how many metres below the lowest whorl the crown's shade ends, and how much of it ends. */
      clear: { over: 0.03, share: 0.85 },
    },
    /**
     * Needle sizes in metres, set from T1c and M1: a needle about 10 times as long as it is wide and about 7 times
     * as long as its stem is thick, with a blunt notched tip (kit/02-SUBJECT.md: 12 to 25 mm long, flat).
     */
    needleLength: [0.021, 0.024],
    needleWidth: 0.00225,
    needleThick: 0.0009,
    /** How wide a needle is along its length, as shares of its width: a narrow foot, parallel sides, a blunt tip. */
    needleShape: { foot: 0.42, tip: 0.36 },
    /** Which way a needle's flat upper face looks before it is squared to the needle's own line: up, out from the shoot on the needle's side, along the shoot toward its tip. */
    needleFace: [0.7, 0.45, 0.35],
    /** How far a needle is turned about its own length, either way; 0 is every flat top looking the same way. */
    twist: 0.4,
    /** How far a needle leans away from its shoot, at the shoot's base and at its tip. */
    sweep: [64, 50],
    /** How much one needle's lean differs from the next, in degrees, and how far it leaves the comb's plane. */
    sweepJitter: [24, 0.3],
    /** How much less a needle on top of the shoot leans away from it: it lies along the stem. */
    topAlong: 0.4,
    /** How much a needle bows upward along its length, as a share of its length. */
    bow: [0.03, 0.14],
    /** The two silver bands across the under side of a needle: where each edge starts and ends (shares of the width), and the share a far shoot carries. */
    underBands: { edges: [0.16, 0.3, 0.7, 0.86], farShare: 0.45 },
    /** The length of a needle along its shoot: this share at the two ends, and this much more in the middle. */
    shootShape: [0.86, 0.14],
    /** How much a needle bends forward toward the tip of its shoot along its length, as a share of its length. */
    curl: [0.07, 0.22],
    /**
     * How the needles stand round a shoot (T1c, M1): a brush round the upper side and the sides, shorter on top. How much
     * of its upward lean a needle on top keeps, the lift every needle has, and how much shorter a needle on top is.
     */
    combLift: 0.8,
    /** How far up a needle that starts under the shoot turns on its own side, in degrees from level: from, to. */
    underFan: [-12, 52],
    combUp: 0.4,
    topShort: 0.2,
    /** How much a needle on top of the shoot keeps over the stem instead of spreading to the side: it half hides the stem. */
    topOver: 0.35,
    /** The least a needle on top leans to its own side: the parting down the top of a shoot through which T1c's stem shows. */
    topPart: 0.5,
    /**
     * THE LAY OVER THE TOP (the look word `toplay`, a trial the word all switches on, its forty-second: decisions
     * (902), point 3, step 3 and (931), point 1). Today a needle of the upper side is parted at least `topPart` of the way to its side, so the
     * top of a shoot is open down the middle and the twig shows from above. With the word, in the two near makes
     * alone (the full and the lighter), `share` of the upper needles are not parted: they stand over the stem,
     * shorter by `short` at the very top (where topShort stood) and lying along the shoot by `along` more (where
     * topAlong stood), so they lean forward. No needle is added and none is taken: not one triangle more. The thin
     * make, its body and the far shoot's picture keep their lay, so the first view does not move.
     */
    topLay: { share: 0.85, short: 0.4, along: 0.75 },
    /** How much denser the needles stand at the foot of a shoot than at its tip: 1 is even. */
    footDense: 1.25,
    /** Share of needles that are missing. */
    missing: 0.04,
    stemRadius: [0.0017, 0.0014],
    budRadius: 0.0027,
    /**
     * The make of a young shoot (the look word `shoot`, a trial that is off), read off T1's top whorl, T1c and S1e.
     * What costs no triangle. lift is how far the main shoot of a twig rises off its own wood toward its tip, as a
     * share of its length: as it stands the share is 0.06, and the twig's stem stands beside the limb it grows on as
     * a second stem. ownMake keeps every needle, stem and bud at its own make on a shoot of any length: as it stands
     * a short shoot is the model pressed together along its length, so its needles stand farther out the shorter it
     * is. sweep is how far a needle leans away from its shoot at the shoot's base and at its tip, and sweepJitter how
     * much one needle's lean differs from the next, in degrees (as it stands 64 and 50, and 24): T1's young shoots
     * carry a neat brush that leans toward the tip, T1c's spray stands wider. topLean is how many degrees more the
     * needles of an upright young shoot of the top lean toward its tip (where the look word `whorl` stands them all
     * round the stem). woodPool is the share of a bulb's light the young wood of the top takes: S1e shows no pale wood under its
     * bulbs. budShine is the share of a bud's gloss that is left: a bud is matt scales, not a bead.
     * With one stem a twig's own stem lies in the young wood of the top, so there it takes that wood's colour
     * and the same share of a bulb's light, and the top's shoots stay the pale tan they are in T1.
     * What costs triangles. dense is how many times the needles of a length each level carries (full, lighter,
     * thin). buds is how many buds stand at a tip on the lighter level (the full level has three), and budSides how
     * many sides and rings each of the two smaller ones has there. It is 1, as it stands with the word off: the
     * cluster of three was shown and thrown back, since it read as a lump and cost as much as the needles.
     */
    /**
     * The pale line down a far shoot (the look word `midrib`, a trial that is off; a study on one bough): on T1 a
     * shoot seen from over it is a flat comb parted along its top, and the stem shows as a pale line from foot to
     * tip. part is how far to each side of the stem's line the far shoot's picture from above holds no needle, in
     * metres; wide is how many times its own radius the stem is drawn at there; stem is the line's colour and line
     * how much of it shows. Three were drawn: this one, the line at the stem's own width and a little paler than
     * the stem of a far shoot is today; one as wide but paler still (stem 0.2, 0.155, 0.105), paler than T1's own
     * tan; and one wider as well (part 0.0022, wide 1.3), which read as straw.
     */
    midrib: { part: 0.0017, wide: 1, stem: [0.15, 0.11, 0.075] as Rgb, line: 1 },
    /**
     * The far shoot's two cards lit by one rule (the look word `farlight`, a trial that is off). `round` is the
     * share of an under side's light taken as a half round takes it, the rest as a flat face by its facing: a
     * needle's under side is flat between its two lower corners, 0.7 of its breadth (the needle's own section),
     * and round at its edges. `through` is how far the flat card lets a lamp behind it through by the upright
     * card's rule (0 its own rule, 1 the upright card's).
     */
    farLight: { round: 0.3, through: 0 },
    /**
     * The tuft under a topper (the look word `tuft`, a kept trial, off by itself and on under the word all; the
     * seat's third variant). On S1e the star's sleeve stands in a fine dense tuft: no bare stick shows under it, and the top whorl is full. The tuft
     * is drawn only, and only while a topper stands on the tree: the growth, the strand and the hang points do not
     * know it, it casts no shade, and with no topper the tree is drawn as with the word off. Every shoot of it is
     * a twig of the drawing's own (src/world/tree/fraser.ts, tuftTwigs), no longer than the top whorl's.
     * leader clothes the leader from the top whorl to the sleeve's foot: short shoots that lie in its skin, one
     * every `every` metres up it, each `long` metres and turned on round it by the golden angle; `sunk` is how far
     * under the skin a shoot's line lies, so that its stem is hidden and only its needles stand out of the bark.
     * seat is the ring of short shoots that stand out from the leader just under the sleeve's foot: how many, how
     * long each is, how far off the leader's line it leans (degrees), how far under the foot the highest of them
     * begins and how far under that each next one begins.
     * whorl is the shoots the top whorl gains, each set where the widest gap between its neighbours is: how many;
     * between which two shares of the whorl's own shoot they are long; between which two angles they rise
     * (degrees), the higher ones steeper; up to what share of the way from the whorl to the sleeve's foot they
     * begin; how far the outer half of a shoot turns up (degrees).
     * again is how many times more each twig of the whorl's shoots, its own and the gained ones, is laid in its
     * place, needles only, so that its needles stand closer.
     * clear and over are the room a sleeve needs: within `clear` metres of the leader's line nothing of the tuft
     * stands over the sleeve's foot (the widest sleeve's lip is 0.0235), and outside it a needle may stand `over`
     * metres past the foot, beside the sleeve.
     * skin (decision (859)): a shoot that begins within this many metres of the trunk's line begins on the
     * leader's skin and ends at the sleeve's foot as the leader does. MEASURED at 6, 7.5 and 9 ft: the leader's
     * side shoots begin 0.001 to 0.002 m off the line, the tuft's nearest twigs 0.004 m, and no other twig
     * nearer than 0.016 m; before it, one such shoot at 7.5 ft and four at 9 ft stood over the seat, in the star.
     */
    tuft: {
      leader: { every: 0.01, long: 0.05, sunk: 0.002 },
      seat: { count: 6, long: 0.03, lean: 50, under: 0.02, step: 0.004 },
      whorl: { count: 5, long: [0.5, 0.8] as readonly [number, number], rise: [42, 58] as readonly [number, number], upTo: 0.2, turn: 8 },
      again: 1,
      clear: 0.025,
      over: 0.008,
      skin: 0.003,
    },
    /**
     * The needle's own make on the near levels (the look word `needle`, a trial that is off), by the numbers read
     * off T1c on sheet M4. The far shoot's picture is not touched: it is traced from the needles as they stand.
     * No part of it costs a triangle.
     * rings is where the rings of a full needle sit along it and how wide it is at each (shares of its width):
     * T1c's needle keeps its width from a short pale pad at its foot to a blunt round end; tipOut is how far past
     * the last ring the middle of the end stands, in half widths (as it stands the middle sits back, a notch).
     * flat is the same for the lighter needle's three rows. long is the length (T1c's 145 to our 170) and wide
     * the width, as shares of what stands (11.5 to 1 with them).
     * stem is how many times its radius a shoot's stem has: two needle widths across on T1c's young shoot. The
     * stem as it stands is nearly that already (22 px in the close spray's frame to T1c's 24): what read as one
     * width on sheet M4 was the half of it the needles lying over it left open.
     * sweep is how far a needle leans off its shoot at the shoot's foot and at its tip (degrees; about 60 on
     * T1c's young shoot), sweepJitter how much one differs from the next. One model serves shoots of every age,
     * so the 72 of T1c's grey wood is not made. topAlong, topOver and topPart are the same three numbers as the
     * make's own: under the word no needle lies along the stem or over it, and the needles of the top lean to
     * their own sides, so the stem shows down the parting from above (the near shoot's midrib).
     * cup brings the last needles up about the bud: from which share of the shoot's length on, how far off the
     * shoot the last of them leans (degrees), what share of its length it keeps, how far it reaches round
     * the top of the shoot again (0 parted as the rest, 1 all round), and how hard they are drawn up toward the
     * shoot's end (1 where they stand; 2 leaves the first of them and brings the rest up by the square), so the
     * bud sits down among needles. No needle is added.
     * bud is the lines of scales the drawing gives a bud: how many scales round and along, how dark the line
     * under a scale's edge is (0: no dark crack) and how much paler the edge of each scale is, so the scales read
     * as bands across the bud. colour is the bud's own, set by measure on T1c's buds (hue 23 to 27 degrees);
     * long is how many times its radius half the bud's length is (the make has 1.25, nearly a ball) and taper how
     * much narrower it grows to its tip, an egg; sides are how many sides and rings the middle bud of the full
     * level has, and the two beside it (the make has 7 and 5, 5 and 3: flat sided). It keeps the shoot word's
     * matt finish.
     * scar is the stem's skin: the dark scars of the make stand on a square grid and show as a chequer on a
     * wider stem, so under the word the skin is mottled instead: how many patches along a metre and round, and
     * how dark the darkest is.
     * section is the blade's cross section: the make's top is flat over half the width and its shoulders roll over
     * the rest, so a needle is lit as a rod. top and under are the shares of the half width over which the upper
     * and the under side are flat; lean and underLean are how far the facing leans at their corners (the upper
     * side leans in to its middle, a shallow groove; the under side leans out, a keel).
     * shine is the upper side's pale line and edge: line is between which two shares of the half width, out from
     * the middle, the line dies away (the make has 0.1 and 0.38, a stripe over a third of the width); lineShare is
     * the share of the make's stripe it keeps, and lineGloss the share of the plain shine the line keeps (the face
     * beside it keeps 0.3 of it, as in the make); edge is from which share of the half width the face grows lighter
     * toward its edge, and by how much.
     */
    needleMake: {
      rings: [[0, 0.78], [0.1, 1], [0.55, 1], [0.95, 1], [1, 0.62]] as readonly (readonly [number, number])[],
      tipOut: 0.25,
      flat: [[0, 0.8], [0.5, 1], [1, 0.8]] as readonly (readonly [number, number])[],
      long: 0.853,
      wide: 0.89,
      stem: 1.1,
      sweep: [65, 57] as readonly [number, number],
      sweepJitter: 16,
      topAlong: 0,
      topOver: 0,
      topPart: 1,
      cup: { from: 0.8, lean: 24, long: 0.55, round: 1, up: 2 },
      bud: { round: 2, along: 4, line: 0, edge: 0.3, colour: [0.162, 0.1, 0.071] as Rgb, long: 1.5, taper: 0.3, sides: [10, 6, 8, 4] as readonly [number, number, number, number] },
      scar: { along: 90, round: 7, dark: 0.22 },
      section: { top: 0.86, under: 0.8, lean: 0.06, underLean: 0.3 },
      shine: { line: [0.05, 0.2] as readonly [number, number], lineShare: 0.3, lineGloss: 0.72, edge: [0.78, 0.5] as readonly [number, number] },
    },
    /**
     * The paint of the needle's under side beside and between its two silver bands, a trial (the look word
     * `bandpaint`: decision (236), point 7; in the kept list by decision (261), point 2). Read on M1 at three
     * needles, the pale line stands 5.72 to 6.72 times over the green between; ours stood 3.17 to 3.31, and the
     * green between was the paler side of the gap. between is the share of its lightness that green keeps. A far
     * card carries the mean of it (step B): with the real needles' paint alone a far shoot stood 1.09 times the
     * needles it stands for at 0.50 and 0.60 of the page's way nearer, where 1.05 is the most.
     */
    bandPaint: { between: 0.5 },
    /**
     * The far shoot's picture as a comb (the look word `comb`: decision (270), point 2 (ii), and (277); on the
     * kept list by decision (288), with `keen`).
     * MEASURED on the first view at 1440 by 900 at rest: the needles' own sharpness stood at 0.61 of approved
     * S1e's, and fell with more samples (0.55 at 16), where real needles on every shoot read 0.86. READ in
     * src/world/tree/fraser.ts: a far shoot was its mean cover cut by a pattern of dots, which the samples of a
     * frame add up to a veil; and a needle is 0.5 px wide there, so its rows cannot show as rows.
     * With the word each smaller size of the picture is traced anew and is no mean of the larger: of the shoot's
     * own needles it keeps a share, the same needles at every size and fewer at each smaller one, and draws each
     * kept needle as wide as `least` pixels on the screen at the distance that size is read from, so the rows
     * stand as strokes one can see. The share kept is found so that the cut leaves the cover the true needles
     * have, at every size. The card is then cut plainly at `cut` of the cover and by no pattern; the samples of
     * a frame smooth the strokes' edges and add nothing up to a veil.
     * across: the picture's places across each view with the word (a power of two, so every size halves evenly).
     * far: the size of the picture (0 the largest) from which a shoot is too small for strokes: there the pattern
     * of dots cuts the cover as without the word, and the two cuts pass into one another over one size.
     */
    comb: { least: 1.1, cut: 0.5, across: 64, far: 4 },
    /**
     * A room's greens combed (the look word `greencomb`: decision (667), point 5; kept under the word all by
     * decision (682), point 3).
     * The mantel's greens are the fir's own shoots, all far cards at the first view (5.8 to 6.2 m), and by decision
     * (293) they keep the far shoot's kept picture with the word `comb` on: soft cards beside a fir of strokes.
     * THE FIRST TRY (combed as the fir is, the fifth argument of buildFirShoots true) read "a black saw-edged
     * shape". READ in src/world/tree/fraser.ts, not measured: the tone went black because `combed` also set the
     * word grain's deepening on those shoots, which have no bulbs' pool to lift them; the shape went solid and
     * saw-edged because the comb cuts each place to all or nothing, so the pale wall no longer showed through.
     * WITH THIS WORD the greens take the combed picture and its plain cut, at a share of their own (`cut`), and
     * the grain's deepening only if `grain` says so: their tone stays the room's.
     * THE FOUR BARS, at the first view beside approved S1e, the word off against on:
     * (1) the greens' mean tone within a tenth of today's;
     * (2) the wall seen through the greens' box not under 0.8 of today's;
     * (3) no more small points gone at the next frame than today (no crawl);
     * (4) the same three at Low and on the phone, where every green is a far card.
     * BY COUNT, not drawn: at the size a green is read from at the first view (the picture 64 places along) the
     * cut at 0.5 leaves 0.349 of the picture standing, and the kept picture's mean cover there is 0.350: the wall
     * through the greens should be the same in the mean, in strokes and not as a veil.
     * MEASURED Dec 16, one machine, software drawing, 800 bulbs, today | with the word, in the greens' box:
     * desk High (1440x900 ratio 2): tone 21.8 | 21.8; wall through 12.5 | 12.8 %; small points gone at a next
     * frame under one dot on, 182 | 148; 233 draw calls and 679,824 triangles both. Medium's greens are High's,
     * pixel for pixel. Desk Low: tone 22.1 | 22.2; through 13.2 | 13.4 %; gone 179 | 152.
     * Phone (390x844 ratio 1.25, Low): tone 24.1 | 24.1; through 13.5 | 14.1 %; gone over three steps 18 of 143 |
     * 22 of 123, and there every pixel's step 3.96 | 3.75 and the pixels moving by more than 40, 1.02 | 0.59 %:
     * bar (3) by its count is not met there by four points; the lead read it as met (decision (682), point 1).
     * 3840x2160 ratio 1: tone 21.6 | 21.5; through 15.3 | 15.5 %; gone 250 of 996 | 230 of 904; lone green dots of
     * one pixel 633 | 551: the edge reads as strokes, and single dots are fewer, not gone.
     * It cures the edge, not the fullness: beside approved S1e both are a low dark thin spray.
     * The fir is not touched by it, and of a green's material only the picture and the cut move
     * (tests/look-greencomb.test.ts).
     */
    greenComb: { cut: 0.5, grain: false },
    /**
     * A FINER CUT OF A ROOM'S GREENS (the look word `finecut`: decision (707), point 4; kept under the word all
     * by decision (723), point 2). The far card's cut is all or nothing at each pixel. Where a card's cover is thin it leaves pixels
     * that stand alone: square dots against the pale wall, which a still of more samples keeps (at 3840x2160 the
     * mantel's greens carry 489 lone dots in a still of 2, 234 of them strong; combed, 383).
     * With the word the cut reads the eight pixels about its own by the same rule, and keeps a pixel only where
     * `least` of them at the least are kept on the same card: 1 takes the dot that stands alone on its card.
     * The fir is not touched: the word is read for a room's greens alone (buildFirShoots).
     */
    fineCut: { least: 1 },
    /**
     * The far shoot's picture from near (the look word `finecard`: decision (630), point 3 (b); kept under the word all by
     * decision (635), point 6 (a)).
     * It works only with the word `comb` on. The comb's largest picture has 64 places across a card 0.044 m wide:
     * a place is 0.69 mm, and inside 1.2 m of a lens of 2160 rows it covers more than two screen dots (at the
     * nearest view there, 10,312 of the 14,401 shoots in the picture, the widest 4.5 dots). With the word the
     * picture has `sizes` larger sizes above its own, each twice the one under it along and across and traced
     * from the same needles at their true width, all of them: a place of the largest is 0.17 mm, and no far shoot's
     * place covers two screen dots at any view of a picture up to 2160 rows (the widest 1.23).
     * The sizes that stood are the sizes that stand, to the byte, each `sizes` places lower in the row of sizes:
     * a shoot whose place took half a screen dot or less reads the very places it read. No shoot changes its
     * make, so no triangle and no draw call is added; the two pictures hold 5.0 megabytes more (2,621,440 bytes
     * each), and the tracing of them is paid once where the fir is built.
     */
    fineCard: { sizes: 2 },
    /**
     * The far shoot's stroke as a share of the picture (the look word `bold`, a trial and off: decision (548),
     * points 5 and 6). It works only with the word `comb` on.
     * MEASURED in the fir's green alone (lamps, balls and beads masked), light and dark by scale over the mean:
     * at 2880 by 1800 and 4 samples ours stood 0.243 at the pixel where approved S1e at its own pixels stands
     * 0.208, and 0.120 at 3 to 6 pixels where S1e stands 0.144; the same picture of ours halved stood 0.167,
     * 0.121, 0.121 and 0.140 where S1e at a laptop's size stands 0.170, 0.125, 0.139 and 0.149. READ in
     * src/world/tree/twig.ts: the comb's stroke is `least` pixels wide whatever the canvas's rows, so on a dense
     * screen and in a 4K window the same fir is drawn in strokes half as wide a share of it: hair. S1e's needles
     * are 2 to 3 pixels of its 1,536 rows.
     * With the word a far shoot's pictures are read smaller, by as many sizes as the canvas has doublings of rows
     * over `rows`, less `free`, and never by more than `most`: each size smaller holds half as many strokes,
     * each twice as wide, and the cover the true needles have (comb, above). So the stroke is a share of the
     * picture, as the halo is (haloOwn). A canvas of `rows` times 2 to the `free` rows or fewer is not touched:
     * the laptop's 900, and the phone's 1,055 at Low (844 at a ratio of 1.25). No triangle, no draw call, no
     * texture and no shader text is added; one number of a uniform the far shoot has moves.
     */
    boldTrial: { rows: 900, free: 0.25, most: 1.25 },
    /**
     * The blade's end and lean, a trial (the look word `blade`, off; it works only with the word `needle` on:
     * decision (186), point 3, the first drawing). Read on T1c's close branch tip beside our spray with the
     * word needle on: T1c's needle narrows to 0.84 of its middle breadth over the last 8 in 100 of its length
     * (0.72 to 0.86) and ends in a point; ours stood at 0.90 with a square end and a white fleck on it. T1c's
     * needles lean 45 to 56 degrees off their shoot; ours 62 (56 to 69).
     * rings is where the rings of a full needle sit and how wide it is at each, as needleMake's and as many: the
     * last stands before the end, and the end's middle at the end itself, so the blade closes to a point over
     * its last 3.5 in 100. The end's middle is two corners in one place, one facing as the upper side does and
     * one as the under side, so the end takes no light of its own. One corner more a needle, no triangle more.
     * sweep is how far a needle leans off its shoot at the shoot's foot and at its tip (degrees), in place of
     * needleMake's.
     * bandEnd is between which two shares of the needle's length the under side's silver bands die away: the
     * under side of the point faces forward, and with the band on it a lamp before the needle made it a fleck.
     */
    bladeMake: {
      rings: [[0, 0.78], [0.1, 1], [0.55, 1], [0.88, 1], [0.965, 0.74]] as readonly (readonly [number, number])[],
      sweep: [53, 45] as readonly [number, number],
      bandEnd: [0.9, 0.98] as readonly [number, number],
    },
    /**
     * The needle's bow and roll, each needle by its own amount, a trial (the look word `bowroll`, off; it works
     * only with the words `needle` and `blade` on: decision (224), point 4, the blade's second drawing). On T1c's
     * close branch tip no two needles of a shoot are quite alike: one bows toward the shoot's end, the next a
     * little back or to its side, and one shows its breadth where the next shows more of its edge. Ours all took
     * the same bow, up and toward the shoot's end, and nearly the same facing, so a shoot read as a comb cut from
     * one mould.
     * side and face are the most a needle bows beside the make's own bow, as a share of its length at its tip
     * (the middle stands a quarter of that off the straight line from foot to tip): side is in the plane of its
     * own breadth, to either hand; face is out of that plane, up or down by its own facing. Each needle takes its
     * own amount between the two ways, evenly.
     * roll is the most a needle is turned about its own length, in degrees to either hand, beside the make's own
     * small twist.
     * The foot does not move and the needle leaves it as before: the bow grows by the square of the way along,
     * so the lean read at the foot stands. No corner and no triangle more.
     */
    bowMake: { side: 0.2, face: 0.14, roll: 40 },
    /**
     * The needles' light, a trial (the look word `gleam`, off; it works only with the word `needle` on, for the
     * blade and its light go on together or not at all). Read on T1c at its own size beside our spray with the
     * word needle on (needle pixels; tone at the 5th, 25th, 50th, 75th and 95th): T1c 34 65 91 127 180, ours
     * 48 58 70 84 113; the lit fifth 139/163/121 beside 83/105/64; pixels 2.2 times the middle tone and over,
     * the gleam, 2.1 in 100 beside 0.6; needle to needle (10th, 50th, 90th) 45 91 153 beside 53 70 96; speckle
     * within a needle 8.9 in 100 of the middle tone beside 2.3. Across one lit needle of T1c: a bright line at
     * the lit edge, a dimmer groove, a broad pale band, and a fall to the far side.
     * round is how far the upper side's facing leans out at its edge (the tangent of the angle) and groove how far
     * it leans in again at the middle and over what share of the half width: so a lamp lights one side of a needle
     * and its mirror is a line off the middle. fromPx is between which two widths of a needle in the picture
     * (pixels) the round comes in: a narrower needle keeps its flat facing. warm is the lamp's light on the body,
     * a colour to times it with. speckle is the share by which the skin's grain differs, and how many grains
     * stand across a needle and along it: round dots, every other row half a grain on.
     * variant is which of the three drawings stands (1, 2 or 3); variants holds what differs between them:
     * wrap is how much of a lamp a needle takes past its edge (the make has 0.2); sky is the sky's light on a
     * needle, a colour to times it with: deep and cool in the shade.
     * gleam is the strength and the power of the narrow line and gleamTint its colour; band is the broad pale band
     * beside it: its strength as plain light, its power, and its strength as the needle's own green.
     * tone and hue are how much one needle differs from the next (the share of its own tone, and of its red
     * against its blue: the lighter is the yellower); dark is how many times more the darker half differs, for no
     * needle shades another in this drawing; deep is how much further from its own grey the darkest needle's
     * colour stands. bloom is the waxy skin's pale veil over the green, by the needle's own lightness.
     * Variant 1, the pale band: a broad soft band, the lit needle pale all over. Variant 2, the deep needle with
     * its line: a narrower band, the body deep green. Variant 3: variant 2 under a thin bloom, darker in the shade.
     * Closed at three (decision (134)): variant 2 is the one kept, behind the word gleam, still off; variants 1
     * and 3 stay written as they were drawn.
     */
    needleLight: {
      variant: 2,
      round: 0.7,
      groove: [0.6, 0.3] as readonly [number, number],
      fromPx: [2, 5] as readonly [number, number],
      warm: [1.03, 1, 0.95] as Rgb,
      speckle: [0.9, 6, 140] as readonly [number, number, number],
      variants: [
        { wrap: 0.05, sky: [0.5, 0.62, 0.76] as Rgb, gleam: [0.7, 400] as readonly [number, number], gleamTint: [0.88, 1, 1] as Rgb, band: [0.07, 14, 2.1] as readonly [number, number, number], tone: 0.4, hue: 0.1, dark: 1.6, deep: 0, bloom: [0, 0, 0] as Rgb },
        { wrap: 0.2, sky: [0.7, 0.8, 0.92] as Rgb, gleam: [0.9, 400] as readonly [number, number], gleamTint: [0.88, 1, 1] as Rgb, band: [0.1, 36, 1.6] as readonly [number, number, number], tone: 0.4, hue: 0.14, dark: 1.4, deep: 0.3, bloom: [0, 0, 0] as Rgb },
        { wrap: 0.12, sky: [0.7, 0.8, 0.92] as Rgb, gleam: [0.9, 400] as readonly [number, number], gleamTint: [0.88, 1, 1] as Rgb, band: [0.1, 36, 1.6] as readonly [number, number, number], tone: 0.4, hue: 0.14, dark: 1.6, deep: 0.3, bloom: [0.12, 0.17, 0.2] as Rgb },
      ],
    },
    /**
     * The bud of a young shoot under the word `shoot`, at no triangle. budColour is its colour, the matt brown of
     * T1c's tips: a bud is seen as a body only close, so the close picture sets it. What reads pale at the tips of
     * T1's top whorl is the tuft about the bud, scale ends and needle ends, and that is for the make of the
     * needles to give, not for the paint. budKnot is how many times its own radius the one bud of the lighter
     * level is. It stands at 1: at 1.6 the bud read as a cork beside a bulb in the film.
     */
    shootMake: { lift: 0, ownMake: true, sweep: [64, 50], sweepJitter: 24, topLean: 14, woodPool: 0.4, budShine: 0.2, dense: [1, 1, 1.3], buds: 1, budSides: [4, 3], budColour: [0.16, 0.115, 0.07] as Rgb, budKnot: 1 },
    /**
     * The least level the fire's own lamp is drawn at on the fir while the room's fire burns, whatever the lamps
     * (kit/REQUESTS.md row 106, setRoomLight in src/world/tree/roomLight.ts). It is the level the scene hands the
     * fir at the page's Evening lamps with the fire lit and a real strand on the tree (0.6136 by the scene's rule:
     * the room's level at 62 lamps times 0.9, and 0.04, and the fire's 0.06), held just under it, so from Evening
     * up the picture is as it was to the last bit, and under it the fire's side of the fir stays lit as the cloth
     * and the gifts at its foot do (trimSettings.light.fire). Read only where a scene hands the fire by name.
     */
    fireLeast: 0.613,
    /**
     * The young limb wood at the top (the look word `topwood`, a kept trial: off by itself, on under the word
     * all): the make draws the limbs of the top whorls pale and tan (the bark's youngWood) and gives them a bulb's whole light, so under the bulbs
     * they stand as pale sticks, where S1e's top shows no wood. Under the word that wood has the twig stem's
     * brown (colour.stem), times tone, and takes the share pool of a bulb's light. The limbs alone: no needle and
     * no twig is touched.
     */
    topWood: { tone: 1, pool: 0.2 },
    /**
     * The inside of the shoot (the look word `grain`, decision (361), point 3, the second thing): light and dark
     * inside the far shoot, and the twig's wood greened. A far shoot's picture holds its needles' tone, dark at a
     * needle's foot along the stem and light at its tip, each needle a little lighter or darker than the next;
     * with the word that tone is deepened about its middle `mid` by the power `deep`. The stem a far shoot's
     * picture shows was a tan twice as light as the needles (0.11, 0.075, 0.048) and stood as a net of brown
     * lines through the fir; with the word it is `stem`, an olive green near the needles' own depth. The stem of
     * a twig drawn with its real needles goes the share `near` of the way to it. The limbs' wood is not touched.
     * The black hollows (decision (373), point 3): with the lamps small, the hollows of the crown far from every
     * lamp stood black at 600 bulbs (10.4 in 100 of the fir under a brightness of 12 in 255; the approved has
     * 4.2). Nine in ten of those places are far shoots, and three quarters of their light is the wide light of
     * all the lamps together. With the word that light is lifted where it is all but gone: times 1 + `lift`
     * where there is next to none, by `lift` over e where the light it gives a shoot is `dim`, and not at all
     * from about five times `dim` on. It never falls as the light rises.
     * No uniform is added: four marks in the program, and three colours told anew.
     * Its three drawings, first view, beads off, ratio 2, 4 samples, at 600 and at 800 bulbs (the approved in
     * brackets): the first (deep 1.6, stem 0.036, 0.05, 0.022, no lift) took the net of lines away and lost light
     * and dark in the shoot, 0.361 to 0.347 (0.383). The second, these numbers: light and dark 0.377 and 0.379;
     * the plain green share 42 and 45 in 100 from 45 and 49 (32); the brightest needles 141 and 137 from 138 and
     * 133 (143); lit points 215 and 274 from 212 and 241 (773); black 8.8 and 4.3 in 100 from 10.4 and 5.5
     * (4.2); the fir between the lamps 62 and 62. The third (dim 0.006) brought black to 4.8 and 1.4 and made
     * the fir plainer, 47 and 52 in 100: not taken.
     */
    grainTrial: { deep: 1.9, mid: 0.8, stem: [0.029, 0.04, 0.018] as Rgb, near: 0.5, lift: 3, dim: 0.003 },
    /**
     * The look word `glint` (decision (397), point 4, the first cure): the specks of a lamp's mirror on the
     * needles beside it. Against the approved first view the fir stood in broad smooth fans with a third of
     * the lit points: the approved's 773 points are 171 lamps and some 600 specks on the needles round them.
     * A waxy needle mirrors a lamp; seen small, the needles of a brush face many ways and one here and there
     * throws the lamp to the lens. The fir is cut in places `cell` metres wide in its own frame; each has one
     * facing, turned off the shoot's by up to `turn`, and shows the lamp's mirror by the power `power` in a
     * round of its middle (whole within `round` of a place's width from its middle, gone at half), `gain`
     * times the lamp's near light, in the lamp's own colour made paler by `pale`. `near` (metres of the fir to
     * a pixel): closer than its first the specks are gone, from its second they are whole; the first view
     * stands at 0.0043 at pixel ratio 1 and 0.0022 at 2, a window of 3840 by 2160 at 0.0018. Drawn first
     * at 0.0009 to 0.0014 the specks died between 1.3 and 2 times of that window with nothing in their place
     * (4,581 specks at 1.3 times, 5 at 2). The cure of decision (419), point 5: at 0.0005 to 0.0009 they stood
     * whole at 2 times, 8,250 of them, but 157 over 6 px wide (7 at the first view) and the widest 13.6 px:
     * discs. These numbers, its second drawing: 5,807 at 1.3 times, 6,308 at 1.6, 2,744 and fainter at 2 (21
     * over 6 px wide, the widest 8.5), 9 at 2.5, none at 3, where the needles stand apart. A pixel is
     * measured across the line of sight (the lesser stretch of its two sides on the face seen): read with the
     * slant in it, needles seen edge on in the nearest view took white smears (26,512 pixels moved there, up to
     * 204 steps; measured so, 5,299 by at most 2 steps, and the first view to the byte as drawn).
     * Three drawings at the first view, beads off, pixel ratio 2, 4 samples, at 600 and 800 bulbs (approved in
     * brackets). The first (gain 1.5, power 40, turn 1.2, cell 0.0065, round 0.28, in the warmed light): lit
     * points 215 and 274 to 357 and 410 (773), the specks one pixel and orange. The second (gain 5, power 60,
     * cell 0.009, round 0.3): 488 and 531, but burnt in 100 from 7 and 7 to 27 and 23, past the approved's 15.
     * The third, these numbers: lit points 414 and 456; burnt in 100 21 and 14 (15); the plain green share 41
     * and 44 from 42 and 45 (32); the brightest needles 143 and 139 from 141 and 137 (143); the fir between
     * the lamps 62 and 62; the burnt core 1.1. Light and dark in the shoot passes the approved: 0.390 and
     * 0.388 from 0.377 and 0.379 (0.383); black stands, 8.9 and 4.3 from 8.8 and 4.3 (4.2).
     */
    glintTrial: { gain: 2.2, power: 30, turn: 1.4, cell: 0.013, round: 0.1, pale: 0.5, near: [0.0007, 0.0011] as readonly [number, number] },
    /**
     * The look word `facet` (decision (397), point 4, the third cure; on by decision (419), point 4): the share
     * of a lamp's near light a place of the fir takes. A far shoot is one flat face to a lamp beside it, and a
     * brush of needles near a lamp stood as one smooth bright fan; its needles stand all round the shoot, most
     * take the lamp slantwise and a few squarely. The fir is cut in places `cell` metres wide in its own frame;
     * each takes `low` of the lamp's near light and up to (`power` + 1) times (1 - `low`) more by its own number
     * raised to `power`, so the mean over many places is the light as it stood: no light is added. The lamp's
     * mirror (the word glint) is not in it. `near` as for glint: closer than its first every place takes the
     * whole, from its second the share is whole.
     * Three drawings at the first view, beads off, pixel ratio 2, 4 samples, at 600 and 800 bulbs (approved in
     * brackets). The first (the near light's facing turned place by place, cell 0.006): lit points 414 and 456
     * to 423 and 459 (773). The second, these numbers: lit points 511 and 590; burnt in 100 20 and 13 from 21
     * and 14 (15); the plain green share 38 and 42 from 41 and 44 (32); black 8.8 and 4.3 from 8.9 and 4.3
     * (4.2); the fir between the lamps 62 and 62; the brightest needles 145 and 140 from 143 and 139 (143),
     * 2 over at 600: nothing after it may add to them there. The third (low 0.8, power 10: fewer, stronger
     * places): 477 and 535, not taken.
     * Light and dark in the shoot is read by its two parts from this word on (decision (419), point 4), at 600:
     * the lit parts 0.361 from 0.344 (0.434), the dark parts 0.451 from 0.448 (0.419); a cure brings the lit
     * part nearer and takes the dark part no more than 0.005 past 0.448. As one middle it reads 0.402 and
     * 0.400 from 0.390 and 0.388 (0.383).
     * At pixel ratio 1 the fir between the lamps at 400, 600, 650, 750 and 800 bulbs: 48.0, 60.7, 62.4, 63.4
     * and 60.3 from 48.4, 61.2, 62.9, 63.9 and 61.0; the 6 ft over the 7.5 ft 4.6 and 4.2 at 400 and 800
     * from 4.8 and 4.7 (inside 5).
     */
    facetTrial: { low: 0.55, power: 3, cell: 0.007, near: [0.0009, 0.0014] as readonly [number, number] },
    /**
     * The look word `tight` (a trial and off, not under all: decision (583)): a lamp's own near light on a far
     * shoot. `near` is the share of it the far shoot's green takes; the wash through the needles' backs goes out
     * there. The lamp's mirror (the word glint) and the real needles stand as they were. Numbers alone: no
     * triangle, draw call, texture read or uniform more at any level.
     */
    tightTrial: { near: 0.4 },
    /**
     * The look word `spread` (a trial of decision (583), on with the word all by decision (593)): the least share of a lamp's near
     * light a place of the fir takes under the word facet, in place of facetTrial.low. The mean over many places
     * stays; fewer places take more. It does nothing without the word facet.
     */
    spreadTrial: { low: 0.25 },
    /**
     * The look word `tips` (a trial of decision (590), on with the word all by decision (593)): the other form of a lamp's near
     * light on a far shoot. The light stood as an even patch to 17 mm about a lamp (the pool's `soft`); the
     * approved has small white points on fine tips. With the word the light falls to half at `soft` of that
     * distance and stands `gain` times as strong at the glass, and a place of the shoot's picture takes it by
     * its own tone over `mid`, raised to `tone`: the light needle tips much, the dark feet and gaps next to
     * none. The picture's tone is read already: no texture read, uniform, triangle or draw call more.
     */
    tipsTrial: { soft: 0.35, gain: 3, tone: 5, mid: 1.4 },
    /**
     * The look word `nearlamp` (a trial and off, not under all: decision (614), point 5): a lamp's light on the
     * near needles, the thin make, where a pale lime wash stood round each lamp at a nearer view (ratio 2 of
     * the first view; none of the near needles is drawn at ratio 1). With the word, on the thin make alone:
     * a lamp's near light falls to half at `soft` of the pool's soft distance and stands `gain` times as strong
     * at the glass, and a needle takes it by how far along itself the place lies over `tip`, raised to
     * `tipPower` (the tips much, the feet little; the wood takes it whole); the lamp's mirror on those needles
     * is `mirror` of itself and paled by `pale` in place of the word glint's own share (0: the lamp's own
     * colour, a warm point, not a white dot); and the wide light of all the lamps together is `wide` of itself
     * there, where the near light is drawn (Medium and High). Numbers alone: no triangle, draw call, uniform
     * or texture read more. Where the study of real needles stands (thinStudy), `soft` and `wide` are the
     * study's own (thinStudy.near); these stand everywhere else.
     */
    nearTrial: { soft: 0.25, gain: 1.2, tip: 0.6, tipPower: 2, mirror: 0.6, pale: 0, wide: 0.25 },
    /** The three levels of detail: full needles, lighter needles, far needles. */
    levels: [
      { density: 800, widen: 1 },
      { density: 600, widen: 1.1 },
      { density: 110, widen: 5.5 },
    ] as readonly TwigLevelRule[],
    /**
     * The far level: each shoot is two crossed cards and the feather is drawn on them (no texture, so nothing to
     * load and the same on every machine). Half the width of the flat card and how far it runs past the shoot's tip,
     * in metres; how far the upright card reaches under and over the shoot, as shares of that half width; needles
     * along one side; how far they lean forward; how much of a needle's pitch a needle fills at its tip; how strong
     * the pale centre line is, and its colour.
     */
    card: {
      half: 0.022,
      past: 0.012,
      under: 0.2,
      over: 0.7,
      /** How much of the stem's own colour a far shoot shows where its picture has stem. */
      line: 0.6,
      /**
       * The pictures a far shoot is drawn from, worked out once from the spray's own needles at the number the near
       * spray has: their size along the shoot and across each of the two views (places), how many fine places each
       * is counted from on a side, and by how many sizes a larger copy is read than the distance asks, so that the
       * rows of needles still show as stripes on a small shoot (the samples of a pixel smooth what that leaves).
       */
      picture: { along: 256, across: 72, fine: 3, sharper: 1 },
      /**
       * The near needles' shine on a far shoot. The share of it a far shoot keeps; the mean over a needle's breadth
       * of the near rule's thin shine line; the mean over its breadth of how much of the broad shine the near
       * rule lets through; and the share of a brush's needles that lie across a light's mirror direction and so
       * show their shine line (the line's width in the near rule over the spread of the needles' directions).
       */
      shine: [1, 0.24, 0.47, 0.21],
      /** How much the cover of each of a far shoot's two cards follows how squarely the card is seen (0 not at all, 1 fully). */
      squarely: 0.25,
      /**
       * The needles sweep up off their shoot, so a lens near the shoot's own plane sees upper sides and under sides
       * together: how far over or under the shoot the lens must stand (the sine of the angle) before a far shoot
       * shows upper sides or under sides alone.
       */
      sweep: 0.6,
      /**
       * THE NEAR CARD'S UPPER FACE (decision (1394)). Under fraser.needleFromDetail (Medium and Low) no shoot rides
       * in a needle make, so the shoots nearest the lens are far cards; a lens level with such a shoot or under it
       * saw the card's silver-green under side where the real needle is painted by its deep green upper face (the
       * word nearblade). How far a card within the near blade's reach (fraser.nearBlade.near and .under) is painted
       * by its upper face: 0 not at all, 1 as the near needle. At High it is 0 always: no pixel of High changes.
       * The half was taken of three drawn (whole, three quarters, half), as the one whose mean colour stands nearest
       * High's at the same place (a laptop's 1366 by 768 at the nearest view; drawn Dec 18).
       */
      nearTop: 0.5,
      /** Seen along its length a far shoot is denser by as much as it is shorter in the picture, down to this share of its length. */
      endOn: 0.25,
      /** How much paler a shoot that sees the sky is than one inside: on a far card, and on far needles. */
      pale: [0, 1.0],
      /**
       * Far away a few shoots stand bright against many dark ones, as on T1: the light of the darkest shoot and of
       * the brightest among its neighbours, and how many times stronger this difference is than close up.
       */
      among: [0.3, 1, 1],
      /**
       * In a crown the foot of a far shoot lies under the tips of the shoots before it: the light left at its
       * foot, and how far along the shoot the light is whole again. It makes the small hollows between shoots.
       */
      foot: [0.44, 0.8],
    },
    /** Thin needles: one triangle a needle, for twigs whose needles are a few pixels wide. */
    thin: { density: 460, widen: 1.5 } as TwigLevelRule,
    /**
     * A twig is drawn in full when a needle is this many pixels wide, lighter above the second number, and as thin
     * needles above the third. Only below the third, where a needle is finer than about a pixel, is it a card.
     */
    fullAbovePx: 10.7,
    midAbovePx: 4.0,
    cardBelowPx: 1.48,
    /**
     * The first view's patch (the look word `thinfrom`: decisions (629), point 4 (a), and (630), point 3 (c); kept
     * under the word all by decision (635), point 6 (b)). At the first view of a picture 2160 rows high a needle is 1.38 to 1.82 screen dots wide: 16,801
     * of the fir's 23,015 shoots ask thin needles by cardBelowPx, the caps give them to the nearest 570, and those
     * stand as a patch of another make among 22,445 far cards. With the word a shoot is thin needles only where a
     * needle is `px` screen dots wide or more: at that first view every shoot is a far card, as at 900 and 1,800
     * rows. From nearer the makes hand over as they do, the nearest first against the same caps.
     */
    thinFrom: { px: 1.9 },
    /**
     * Real needles on a large picture (the look words `thinall` and `thinfront`: a STUDY by decision (644), both
     * trials and off, neither under the word all). They act on the fir alone and at High alone (a level's detail
     * of 1): Medium, Low and a room's greens draw as they do.
     * `thinall`: every shoot that asks thin needles by cardBelowPx has them: no cap but `most`. At the first view
     * of a picture 2160 rows high that is 16,801 of the fir's 23,015 shoots. It is the count of the study and no
     * rule to keep: at 1,800 rows it gives the nearest 192 their needles, the patch that `thinfrom` cured.
     * `thinfront`: the whole crown changes make at once, never a part of it. In a picture `rows` dots high or
     * more, every shoot with no more than `crown` metres of crown between it and the lens is real needles (thin,
     * or lighter and full against their own caps as they stand), whatever its own size, and every other shoot is
     * a far card; no cap but `most`. In a smaller picture the fir is drawn as it rides, count for count. The gate
     * is the picture's rows ALONE and never the lens's distance (decision (654), point 4): a window is one make
     * at every view, so the front cannot change make at a step as the lens comes in. (Before, the gate was a
     * needle's breadth in dots at the trunk's distance, 1.4: at 1,800 rows it opened 0.06 to 0.07 of the way in.)
     * 1,800 rows: a browser's window on a 4K screen draws fewer than 2,160 rows, its own bars taken off, and that
     * window is what the study is for. The crown before a shoot is marched from the shoot toward the lens, `step`
     * metres a pace and no further than `reach`, by the hidden rule's own measure (hiddenInside).
     */
    thinStudy: {
      most: 24000,
      rows: 1800,
      crown: 0.26,
      step: 0.02,
      reach: 1.6,
      /**
       * The thin make's body (decision (649), point 3 (a)). A thin needle is one triangle with a point at its
       * foot: half a needle's face, 460 a metre at 1.5 times the breadth, which is 43 of 100 of the needle face
       * the far card's picture is traced from (800 a metre, whole). So a crown of thin needles is thinner than
       * the cards it stands among: wood and wall show. Where the study stands a thin shoot carries needles more,
       * by what a fir shoot has: `density` a metre, `widen` times a needle's breadth, `long` times its length,
       * `lie` degrees nearer its shoot, and `foot` true where they carry their breadth at the foot (twig.ts,
       * ThinBody). They stand last in the model: where the study does not stand (a window under the opening, a
       * mirror's picture, Medium, Low) the twig is drawn as it rides, corner for corner, and they cost nothing.
       */
      body: { density: 800, widen: 1.5, long: 1.1, lie: 10, foot: true },
      /**
       * The thin make's tone where the study stands (decision (649), point 3 (b)). Near needles of an outer shoot
       * are drawn paler than their own colours (card.pale, the second number); a far card takes none of it, its
       * picture brings its tone. `pale`: the share of that pale a thin needle keeps where the study stands, among
       * far cards: 1 as it rides.
       */
      tone: { pale: 0 },
      /**
       * The near lamp where the study stands (decision (654), point 3). The word `nearlamp` was set for the thin
       * make as it rides (nearTrial: a few hundred shoots at a nearer view). Where the study stands the thin make
       * is the crown's whole front and carries its body, and nearTrial's numbers leave it dark: its wide light at
       * a quarter takes the body's light. There, with the word `nearlamp` on, a lamp's near light falls to half at
       * `soft` of the pool's soft distance and the wide light of all the lamps is `wide` of itself; nearTrial's
       * other numbers stand. Where the study does not stand nearTrial's own two stand, as with no study word.
       * Read at 3840 by 2160 on a software card, the fir's box: first view pale 9.8, dark 5.6, mean 53.2; half
       * way in pale 7.0, mean 40.9 (drawing C of three; out-look/W654).
       */
      near: { soft: 0.54, wide: 0.8 },
    },
    /**
     * REAL NEEDLES WHERE FAR CARDS STAND ON A LARGE PICTURE (the look word `needlesfar`, a trial, off and outside
     * all: decision (723), point 5). On the fir alone and at High alone, in a picture `rows` dots high or more,
     * the nearest shoots are thin needles with a body of their own, whatever their size: up to `most` of the
     * tree's own shoots and as many of the added ones; every other shoot is a far card as it rides, and the caps
     * of the full and the lighter make stand. The gate is the picture's rows alone (as thinfront's, decision
     * (654), point 4): a window is one make from the first view to the nearest. Under `rows` the fir is drawn as
     * it rides, count for count. `rows` 1800 (decision (730), point 3 (d); it stood at 1900 before): a desk of
     * 1440 by 900 at ratio 2 opens it. By a frame of Dec 16 with the gate opened in a scratch tree that desk's
     * first view drew 1,896,725 triangles in 235 draws (as it rides: 679,824 in 233). The words `thinfront` and `thinall` win
     * where they are on. Medium, Low and a room's greens draw as they do.
     * `most` 4300: at 3840 by 2160 the first view draws 8,600 shoots as needles and 14,415 as cards, the shoots
     * 1,300,360 triangles, half of High's bound; the page 1,910,353 (73 in 100) in 234 draws. Mid and foot are all
     * needles from 2750 on; the crown takes them as the cap rises.
     * `body` reads as thinStudy.body does and costs no triangle more than it: 1.9 times a needle's breadth and 1.3
     * times its length, where the study's 1.5 and 1.1 left the front thinner than the cards (wood showing 14.9
     * against the cards' 12.5 in 100 of the fir's middle; with this body 13.4).
     * THE BOUND STANDS AT EVERY LENS (decision (730), point 3 (a)), by a rule of the count and no table of lenses.
     * The other parts choose their near forms while a frame is drawn, so the fir learns the page's count from the
     * frame before: `page`, the triangles of the frame's own draw (its first sample, the shadows in) with every
     * needled shoot counted as a far card. The cap, for the tree's own shoots and for the added ones each, is
     * (`bound` - `spare` - page) / the triangles a needled shoot costs more than a card / 2, in whole `step`s and
     * `most` at most; it falls at once and rises only by two steps or more, so a count that wavers moves no shoot.
     * `bound` is High's (config/showcase.json, levels.high.maxTriangles; a test holds the two alike); `spare`
     * stands for the frame the count is late by and the spread of the twig's makes. Where no count stands for
     * this lens (the first frame, or the lens has moved more than `fresh` of its distance from the tree's foot
     * since the counted frame) the cap is `least`, which holds the bound at the nearest view. By the frames of
     * Dec 16 at 3840 by 2160: first view page 693,454, the cap stands at 4300; nearest view page 2,087,263, the
     * cap 1600 each and the page 2,536,863. In a picture that is not the frame's own (a mirror's) the fir is
     * drawn as it rides.
     * THE BODY BY THE PIXEL (decision (730), point 3 (b)), `byDots`: a body's needle is `widen` times its own
     * breadth only while that makes it no broader than it is where its own breadth is `from` screen dots; past
     * that it keeps that breadth on the screen until its own breadth is as much, and is its own from there on;
     * its length falls from `long` to its own by the same share. With 1.9 and `from` 2: 3.8 dots broad from 2 to
     * 3.8 dots of its own, so a needle never thins as the lens comes in. At 3840 by 2160 a needle's own breadth
     * is 1.4 to 1.8 dots at the first view (the body whole, as it was measured), 2.1 to 3.4 half way in, and 4.7
     * and more at the nearest (the needle's own). The drawing does it, shoot by shoot, by the shoot's distance
     * from the lens: no corner more, no draw more. The twig before the body is drawn as it rides.
     * THE CAP BY HAND OF A KEPT PICTURE (decision (747), point 2), `kept`: a film frame and a still (a frame
     * the capture draws, src/capture/api.ts) is told no count and keeps none: its cap is `kept`, so a frame drawn
     * after another frame has the bytes of that frame on a cold page. 1600 is the cap of the nearest view, under
     * High's bound at every lens.
     * AT REST ONLY (decision (747), point 3, way A): on the live page the word stands in a frame of more than one
     * sample alone (the still of src/app/rest.ts). A frame of one sample, the page's while anything moves, draws
     * the fir as it rides: a turn has the bytes it has without the word. The fir is not told a frame's samples
     * before its second: it reads the frame before, so the first frame of a move still carries the needles, and
     * the first frame of a rest takes them at its second sample.
     * THE PAIR (decision (747), point 4), the look word `needlespair` (kept under the word all: decision (769),
     * point 3): this word and
     * the word `nearlamp` as one, the near lamp's rule on the thin make only where and when this word's needles
     * stand. Under the gate, and in a frame of one sample, the pair draws the fir as it rides.
     */
    needlesFar: {
      rows: 1800,
      most: 4300,
      body: { density: 800, widen: 1.9, long: 1.3, lie: 10, foot: true },
      byDots: { from: 2 },
      bound: 2600000,
      spare: 40000,
      step: 100,
      least: 1600,
      kept: 1600,
      fresh: 0.05,
    },
    /**
     * The stop eased (the look word `needlesease`, kept under the word all: decisions (758), point 4, and (769),
     * points 1 and 3).
     * With the word `needlesfar` at rest only, every shoot under the cap took its needles in the one frame where
     * the view came to rest. With this word they come in shoot by shoot over `ms` milliseconds by the clock from
     * the rest's first frame: each shoot has a fixed number from 0 to 1 by its place in the fir's list, scattered
     * over the crown, and takes its needles when the share of `ms` gone is over it; until then it is drawn as the
     * fir rides. Only a shoot that rides as a far card waits: no frame draws more needled shoots than the rest
     * does whole. With the pair (`needlespair`) the near lamp's paint rises by the same share, in a third make
     * of the thin shoot's paint drawn only while the share is under 1; from there the pair's own make is drawn.
     * A kept frame (a film frame, a still: its cap by hand) takes the needles whole at once and is not eased;
     * nor is a moving frame, which draws none. Without the word nothing of this is made or read.
     */
    needlesEase: {
      ms: 250,
    },
    /**
     * The nearer needles lifted at rest (the look word `restlift`, kept under the word all: decisions (1179),
     * point 2, and (1182), point A). At the closest view the page's rule asks needles of thousands of shoots and
     * the caps of a move (fullMost, midMost, thinMost by the level's keep) leave all but a few hundred as far
     * cards, with needles on them several screen dots broad: 4,822 shoots on a phone at Low, 8,497 on a desk of
     * 1,080 rows at High (tools/look-makes.mjs). The caps keep a move light; a rest need not be.
     * In a RESTING frame of the live page (the loop's mark rest or finest) where no study of real needles stands,
     * the thin make's cap, of the tree's own shoots and of the added ones, is the room the page's own count leaves
     * under `bound`, High's own at every level (decision (1187), point A 1: the page as it rides is over Low's
     * count at the closest view, 554,266 against 450,000, so the level's own leaves no room), less `spare`, less the triangles of the
     * frame before with every thin shoot counted a far card, over what a thin shoot costs more than a far card (over
     * twice that where the added shoots are drawn). In whole steps of `step`, `most` at most, never under the
     * level's own cap; it falls at once and rises only by two steps or more; with no count it is the level's own
     * cap. It comes in by the eased stop (needlesEase). thinMost is not changed: a moving frame, a kept frame (a
     * film's, a capture's), a mirror's picture and a room's greens read it as before, to the dot.
     * THE GUARD BY TIME (decision (1187), point A 2): no phone's frame time is measured, so the page measures its
     * own. Each time two lifted resting frames in a row take over `bar` milliseconds by the page's clock, the
     * lift's ceiling falls to half of what stood, down to none, and stays there for the visit. A frame that sorted
     * its lists anew is not counted (it pays for the sort), nor one over `pause` milliseconds (a page set aside).
     * The fir takes the lower ceiling at the rest after its next move and is judged once a rest (decision (1189),
     * point C 3 c): no needle is taken away while the view stands, so the guard makes no pop under the eye.
     * 40 ms: on a screen of 60 a second a frame lands on 16.7, 33.3 or 50, so 30 a second passes and 20 does not.
     * The trial word `liftunguarded` holds the guard off.
     */
    restLift: { most: 6000, bound: 2600000, spare: 20000, step: 50, bar: 40, pause: 1000, pale: 1.6 },
    /**
     * THE BODY AT REST ALONE (decision (1300), point 3, and (1306), points 2 and 3). With the whole lift off at High
     * (fraser.liftFromPx), a resting frame at High was its moving frame, and at the nearest view a move's thin
     * shoots ride without their body: long bare stems in the lit top. Drawn Dec 18 at 2560 by 1440 (measure
     * 2,318) and at 1920 by 1080 (1,739): with the body on and few cards turned to shoots the top is clothed and
     * the middle ground keeps its soft green; the whole lift's dark middle ground came of the cards it turned to
     * narrow needles (1,230 of them), not of the body. So in a resting frame at High, in a picture whose measure
     * is from `fromPx` to `toPx` (the measures a pair was drawn and seen at, and those between; none
     * above the highest drawn), every thin shoot of the level's own count takes its body and no card becomes a
     * shoot: `most` 0. (A number over 0 there: the thin make's cap at such a rest, of the tree's own shoots
     * and of the added ones; 400 is the cap of the first pair drawn, 230 cards more than a move.) It stands only
     * where the lift's own reckoning leaves room under its bound (restLift.bound) for that count, it comes in by the eased stop, the
     * guard by time judges it, and the frame is marked lifted for the page's meter. Low and Medium have none of
     * it; a moving frame, a kept frame (a film's, a capture's) and a mirror's picture have none. The word
     * restlift holds it as it holds the lift: ?look=all,-restlift is a page without it. One line turns it off:
     * fromPx above toPx.
     */
    restBody: { fromPx: 1738, toPx: 2319, most: 0 },
    /**
     * The wood from near (the look word `finewood`, kept under the word all: decisions (629), point 4 (c), and (630),
     * point 3 (c)). A shoot's stem carries its scars on a grid of 120 cells a shoot's length by 9 round it, each
     * cell dark or not: at the nearest view of a picture 2160 rows high a cell is 6.9 to 12.4 screen dots round the
     * stem. A limb's bark has its finest grain at 420 cells a metre: 5 to 25 screen dots a cell there. With the
     * word a grid `times` finer stands under each: fainter scars on the fir's stems (`scar` of a scar's darkness),
     * and a finer grain in the bark (`grain`, where the fine grain has 0.35). The finer grid is drawn only where
     * one of its cells is wide enough to be seen: nothing of it under `least` screen dots a cell, whole from twice
     * that. So a far limb and a far stem are as they were, and nothing glitters as the picture moves.
     * THE SECOND DRAWING (the first read as square dots on the trunk, sitting 13 of 15 December): the bark's finer
     * grain runs along the limb, each cell `long` times as long as it is broad, and a stem's scars, those that
     * stand and the fainter ones, are soft rounds in their cells (dark out to `round` of a cell from its middle,
     * gone at the cell's edge), each row of the fainter ones set half a cell off the next. A standing scar is
     * rounded only where its own cell is `least` screen dots wide or more (whole from twice that): far off the
     * square cannot be seen and the scar keeps its whole darkness. At 0.15 the rounded scars read too faint and
     * the stems flatter than today's (private sitting, 16 December). By decision (667), point 4, one sitting at
     * 0.3 and 0.4: at 0.3 the shadowed stems are still a shade fainter than today's, at 0.4 they read as today's
     * with the scars rounded (the scars' share of a stem within a tenth of today's on the lit stems).
     * KEPT UNDER THE WORD ALL at 0.4 (decision (670), point 3), after the proof at a 4K window (3840x2160, ratio
     * 1): by count a stem's cell is 1.65 to 1.81 dots round it half way in (none at the first view) and the bark's
     * finer cell 0.37 to 0.91, all under `least`; and by frame the view half way in is the same file without the
     * word and with it (450 draw calls, 1,915,365 triangles). It is seen from nearer than half way alone.
     */
    fineWood: { times: 4, least: 2, scar: 0.5, grain: 0.35, long: 6, round: 0.4 },
    /**
     * The near needle (the look word `nearneedle`, a trial, off, outside the word all: decisions (808), point 3,
     * and (816), points 4 and 5). At High the fir's shoots take the make they ask by their size in the picture,
     * moving and still: no more than `full` of the tree's own in full and no more than `mid` lighter or full; of
     * the added shoots `added` (full, lighter or full, thin). The numbers stand so wide that the ask alone rules:
     * by count at the app's nearest view of 1440 by 900 at ratio 2, 511 of the tree's own shoots full and 7,911
     * shoots lighter (1,305 and 7,451 at a 4K window), where the caps without the word (fullMost, midMost,
     * twiglet.caps) give 5 and 145 and leave the rest thin at rest and far cards in a move. A drawn frame there:
     * 6,973,499 triangles, at rest and without the pair alike (2,486,522 without the word): OVER THE BOUND of
     * 2,600,000, which a real card must judge. The added shoots take no full make (562 ask it there).
     * A page caps it by its address: ?look=all,nearneedle:60:1500 draws no more than 60 full and 1,500 lighter or
     * full of the tree's own, and as many of the added shoots lighter (nearNeedleCaps).
     */
    nearNeedle: { full: 100000, mid: 100000, added: [0, 100000, 190] as readonly [number, number, number] },
    /**
     * The quiet bud (the look word `quietbud`, kept under the word all by decision (831), point 4: decision (824), point 4). A bud
     * must not catch the eye: `colour` is a darker, greyer brown than the word needle's (which a warm lamp turned
     * orange), `size` the share of its width and length that is left, `shine` the share of its gloss (none: matt).
     * `edge` is how much paler a scale's edge is (the word needle's is 0.3). No triangle more or less.
     */
    quietBud: { colour: [0.07, 0.06, 0.052] as Rgb, size: 0.67, shine: 0, edge: 0.12 },
    /**
     * The twig's brown (the look word `twigbrown`, kept under the word all by decision (831), point 4: decisions (808), point 6, and
     * (824), point 5). The stem of a shoot stood an orange copper beside the approved M1. MEASURED at the nearest
     * view beside M1's twigs: ours red over green 1.40 and green over blue 1.93, M1's 1.68 and 1.64 (median
     * #814d2f): as warm, with less green. `tint` multiplies the stem's two colours and brings ours to M1's at the
     * same lightness. Colour alone: the skin's blotches and the green ticks stand as they were.
     * Decision (844): on the card's film frames, lit by the warm lamp, that tint (blue 1.24) drew every stem a red
     * line: under the word all the stem it tints is [0.072, 0.064, 0.042] (the grain has moved it), so the drawn
     * stem stood [0.093, 0.056, 0.052], its blue nearly as high as its green: a maroon. The blue is now 0.78: the
     * drawn stem is [0.093, 0.056, 0.033], red over green over blue, the green 0.60 of the red and the blue 0.35
     * of it, and no lighter than it was. A page asks other numbers by twigbrown:R:G:B (twigTint).
     * Decision (849), points 5 to 7: that aim was an aim on the paint, and the frame is lit by a warm lamp, which
     * takes the red about twice and the blue about a third: [1.29, 0.87, 0.78] drew the stems orange beside a lit
     * lamp (125, 67, 30 of 255 on the screen, MEASURED at the nearest view). The tint is now [0.75, 0.87, 1.18]: a
     * near grey paint, [0.054, 0.056, 0.050], which the lamp draws a dry brown (91, 67, 43 on the screen; the aim
     * was 95, 68, 45) and the lit room with the strand off a quiet grey brown (35, 30, 22), darker than it was.
     */
    twigBrown: { tint: [0.75, 0.87, 1.18] as Rgb },
    /**
     * The near blade (the look word `nearblade`, kept under the word all by decision (849), point 3: decision (835), points 3 to 5).
     * MEASURED at the nearest view: the under faces of the needles filled 51.4% of the picture and the upper faces
     * 18.5%, since a needle's upper face looks where its shoot's own top looks, and a shoot that rises or hangs
     * near the lens turns its under side to the eye. Every such needle showed two broad pale stripes. With the
     * word, paint and not shape: on a real needle near the lens the face turned to the eye is painted as the upper
     * face, deep green with one fine groove, unless the lens is under the needle and looks up at it; there it
     * keeps its bands, as two fine low lines. `near` is the distance from the lens in metres to which the paint
     * is whole and from which there is none (the first view stands farther off and keeps its picture). `under`
     * is how steeply the lens looks up at the needle (the sine of the angle) where the bands begin to show and
     * where they show whole. `band` is the share of the band's colour in a kept band (0.9 without the word),
     * `line` where a band's line lies across the half width and how wide it is, `deep` how far the field between
     * the bands goes toward the upper face's green. `groove` is how dark the groove is and how wide (a share of
     * the half width), `edge` how much darker the face is at its edge and from where across, `round` how far the
     * facing leans out toward the edges, so a lamp lights the side turned to it. No triangle more or less.
     */
    nearBlade: {
      near: [1.2, 2.0] as readonly [number, number],
      under: [0.15, 0.45] as readonly [number, number],
      band: 0.3,
      line: [0.5, 0.14] as readonly [number, number],
      deep: 0.5,
      groove: [0.45, 0.14] as readonly [number, number],
      edge: [0.35, 0.55] as readonly [number, number],
      round: 0.6,
    },
    /**
     * M1's two pale lines (the look word `paleline`, a trial the word all switches on, its forty-fourth: decisions
     * (916), point 8 and (946), point 3). Under the word nearblade a near needle seen from under keeps its two bands as two fine low lines,
     * ruled whole from foot to tip. On M1 each is a row of pale dots, plain to the eye. With the word, on the near
     * blade alone: `band` is the share of the band's colour in a line (nearBlade.band without the word), `line`
     * where it lies across the half width and how wide it is (nearBlade.line without it), `dots` how many breaks
     * a line has along the blade and `gap` the share of each that is left green. Where a break is finer than the
     * picture can draw, the line is drawn whole at its mean, so it does not crawl in a turn. Each needle begins
     * its breaks at a place of its own, from the number it has. Paint alone: no triangle and no texture more.
     * THE CURE (decision (935), point 3). In a slow turn the first drawing changed 40 in 100 more pixels of the
     * touched blades from frame to frame than without the word (1.40 at 1920 by 1080, 1.32 at 4K): at the app's
     * nearest view a blade is about 6 pixels broad and its line a fifth of half of that, a thread finer than a
     * pixel, which flickers as it moves. So `fine`: a line finer than that many pixels is drawn that wide and
     * weaker by as much, the same light spread. And `broad`: a blade under broad[0] pixels broad is drawn as
     * without the word, its line whole and no stronger, and the word comes in whole at broad[1] pixels.
     */
    paleLine: {
      band: 0.9,
      line: [0.5, 0.2] as readonly [number, number],
      dots: 24,
      gap: 0.35,
      broad: [1.5, 4] as readonly [number, number],
      fine: 1.5,
    },
    /**
     * THE NEEDLE'S MEND (the look word `stipple`, a trial the word all switches on, its forty-fifth: decisions
     * (949), points 3 and 4, (956), point 5, and (961), point 3). With the word paleline a blade 20 to 27 pixels broad showed ONE line of pale
     * dashes, and at 80 pixels blocks like a road's centre line: a line's breaks were 24 to a blade, each longer
     * than the line is wide; the lines stood half way to the edges, where the round facing turns one of them from
     * a lamp at the blade's side; and the band's paint read blue under a white lamp. With the word, on a blade
     * `broad`[1] pixels broad and more (coming in from `broad`[0]; a narrower blade is as without the word; the
     * breadth is the whole blade's as its face lies in the picture, and a blade that shows 20 pixels with its
     * shoulder has a face of about 12):
     * the two lines lie beside the rib, the green rib between them (`line`: where a line's middle lies across the
     * half width, and its half breadth; whole over half of that); each line is a band of fine dots, `rows` of
     * them across the half width and `along` down the blade, every other row half a dot on, each dot round
     * (`round`: whole to that far from its middle and gone from that far, in shares of its place), a little off
     * its place's middle (`shift`) and with a strength of its own from `dot` to 1, over a pale ground `base`;
     * `mean` is a dot's mean over its place,
     * drawn where a dot is finer than the picture draws, so nothing crawls in a turn (a test holds it to the
     * dot's own rule); the band's paint is `silver`, a silver grey whose blue stands under its green; and the
     * bands lie `flat`: the round facing leans that much less on them, so one lamp lights both lines.
     * Paint alone: no triangle and no texture more.
     */
    stipple: {
      line: [0.3, 0.2] as readonly [number, number],
      rows: 8,
      along: 160,
      dot: 0.15,
      round: [0.2, 0.45] as readonly [number, number],
      shift: 0.05,
      base: 0.3,
      mean: 0.1964,
      broad: [8, 12] as readonly [number, number],
      silver: [0.33, 0.34, 0.2] as Rgb,
      flat: 0.8,
    },
    /**
     * The far shoot's paint (the look word `farpaint`, a trial that is OFF and outside the word all: decision
     * (849), point 10). A far shoot is drawn from one picture, its paint the mean of upper and under sides with
     * the bands' share; the near blade paints the face turned to the eye as the upper face. With the word a far
     * shoot of the fir's crown is painted toward the near blade's mean colour: the upper face's green times
     * `blade`, by the share `share`; its picture's tone comes after, as ever. `blade` is not chosen: it is the
     * mean over a needle's half width of the near blade's groove and edge (nearBlade.groove, nearBlade.edge),
     * 1 - 0.45 * 0.75 * 0.14 - 0.35 * (1 - 0.55) / 2 = 0.874, and a test holds it to them. `share` is a first
     * number, NOT DRAWN yet. A room's greens and the study's shoots take none of it. No triangle, no uniform.
     */
    farPaint: { blade: 0.874, share: 0.5 },
    /**
     * The near needle at rest (the look word `restneedle`, a trial that is off by itself and on under the word all by decision (909), point 4; first: decision
     * (888), points 3 to 5, step 1). Where and when the needles of the word `needlesfar` stand (a frame at rest
     * or a kept one, High's ask, a picture of 1,800 rows and more), the fir's nearest shoots take the lighter
     * make: a shaped blade of four triangles in place of a thin needle's one. No more than `mid` of the tree's own
     * shoots are lighter or full and no more than `added` of the added ones; the full make keeps its cap. With the
     * word the fir's lighter make is `make`: 800 needles to a metre at a needle's own breadth, as the full make
     * has them (600 at 1.1 times without it). The room's greens keep their make.
     * THE BOUND AT REST, `bound`: 3,200,000 triangles, the lead's to give and given in decision (888), point 3,
     * for a frame at rest under High's ask (a film's frame is one). In motion the bound is 2,600,000 as before
     * (needlesFar.bound, High's maxTriangles); Medium and Low keep theirs. The caps are set by hand so that the
     * shoots made lighter cost no more than the difference of the two bounds, 600,000, by the makes' own
     * triangles (a test reckons it). A move reads none of this: its caps are the caps without the word.
     */
    /**
     * The round blade (the look word `roundblade`, a trial that is off by itself and on under the word all by decision (910), point 2; first: decision (893),
     * point 5, THE ROUND). On the word nearblade, and where its paint stands (near the lens). The film's frame 60
     * showed broad flat blades with a fold along the middle: the near blade's dark groove, on a face that leans
     * out only a little toward its edges. With the word the facing leans out `round` times the place across the
     * half width (0.6 without it: at 1.5 the edge looks 56 degrees aside), so a lamp's light runs along the blade
     * as on a round needle, and the groove keeps the share `groove` of its dark. Paint and facing alone: no
     * triangle more or less, on the full make, the lighter make and the thin make alike.
     */
    roundBlade: { round: 1.5, groove: 0 },
    /**
     * THE BLADE'S END (the look word `bladetip`, a trial that is off by itself and on under the word all, its
     * forty-eighth, by decision (974), point 4; first: decision (965), point 9, the first step).
     * On the word nearblade, and where its paint stands. The lighter make at rest ends
     * its blade in a flat cut 0.68 of its breadth wide, the thin make in a flat cut of its whole breadth, and the
     * full make in a notched cut; from close a spray reads as cut strips. On M1 and T1c a needle narrows over its
     * last tenth to a blunt rounded tip. With the word, paint alone: over the last `long` of its length a near
     * blade is drawn only inside a round outline, whole in breadth where the tip begins and closing to nothing
     * at the end; `blunt` is the outline's power (2 an oval's end, more a blunter one). A blade under `broad`[0]
     * pixels broad keeps its end, and the tip is whole from `broad`[1]: the outline grows with the blade's
     * breadth in the picture, so no blade changes its end at one step. No triangle and no texture more.
     */
    bladeTip: { long: 0.1, blunt: 2.5, broad: [4, 8] as readonly [number, number] },
    /**
     * THE BLADE'S BREADTH (the look word `bladeslim`, a trial that is OFF and outside the word all: decision
     * (998), point 6; the eye's note of (974), point 8: ours about twice as broad for its length as M1's). On
     * the word nearblade, and where its paint stands. With the word a near blade is drawn `breadth` of its
     * breadth, by paint alone: the strip is drawn only inside that share of its half breadth, and its groove,
     * its edges, its lines and its tip keep their places across the narrower blade. A blade under `broad`[0]
     * pixels broad keeps today's breadth and the word is whole from `broad`[1]. The far cards are not touched.
     * No triangle and no texture more.
     */
    bladeSlim: { breadth: 0.6, broad: [3, 6] as readonly [number, number] },
    /**
     * THE TWIG'S BARK FROM NEAR (the look word `twigbark`, a trial that is off by itself and on under the word all, its
     * fifty-first, by decision (1041), point 4; first: decision (1020), points 2 and 3). M1's twig is a rough red brown bark, lit above and shaded under; ours read a smooth
     * tan stick with dark dashes, because the word finewood's grid lies fixed on the twig and is under a pixel at
     * the nearest view. With the word a twig's skin carries round specks, dark and light, in cells held near
     * `cell` pixels at any distance: the grid on the wood is doubled or halved as the lens nears, each size laid
     * fixed on the wood and faded into the next, so no speck slides along the bark. Of the cells `share`[0] carry
     * a dark speck and `share`[1] a light one, the rest a faint tone (`tone`); `deep` is how dark and how light
     * a speck goes (the powers of e its colour is taken to), `speck` between which shares of a cell it fades out.
     * The side turned down by the world's up is darker and the side turned up lighter by `round` of the colour,
     * none on a twig that stands upright (`lies`: between which sines of its angle from upright the round comes
     * in). The colour takes `tint`, toward M1's red brown. The word grows with the twig's breadth in the picture,
     * from none under `broad`[0] pixels to whole at `broad`[1], and the square scars go as it comes. It is held to
     * the near wood as the near blade's paint is: whole to `near`[0] metres from the lens, none from `near`[1], so
     * the first view keeps its picture. Paint alone: no triangle and no texture more, and a far twig is as it was.
     */
    twigBark: { cell: 2.5, share: [0.45, 0.2] as readonly [number, number], deep: [1.0, 0.6] as readonly [number, number], tone: 0.4, speck: [0.3, 0.55] as readonly [number, number], round: 0.6, lies: [0.15, 0.5] as readonly [number, number], tint: [2.28, 1.71, 1.66] as Rgb, broad: [3, 5] as readonly [number, number], near: [1.2, 2.0] as readonly [number, number] },
    /**
     * THE LIMB'S BARK FROM NEAR (the look word `limbbark`, a trial that is off by itself and on under the word all, its
     * fifty-second, by decision (1047), point 5; first: decision (1041), point 7). Beside a barked twig a limb read a plain orange stick. With the word a limb carries the
     * twig's own paint (twigBark: its cell, shares, depths, speck, round and lies, and its gate by distance): round
     * specks, dark and light, in cells held near `twigBark.cell` pixels and laid fixed on the wood, and the side
     * turned down by the world's up darker. The limb's own grid is `cells`[0] cells in a metre along it and
     * `cells`[1] in half a turn round it, doubled or halved by its size in the picture. `tint` multiplies the
     * limb's brown: less orange, toward the red brown of M1's bark (set once, for the limb beside the lamp in film
     * frame 60, whose facing by the world's up was read first). The cut end of a limb, the leader's young bark and the top's young wood keep today's paint.
     * Second drawing (decision (1047), point 3): a limb seen from over it or under it went pale and flat; the tint was
     * taken down, and the wood now darkens toward the limb's outline as well (`edge`), with the limb's own `round`.
     * Paint alone: no triangle, no draw and no texture more.
     */
    limbBark: {
      cells: [1200, 9] as readonly [number, number],
      tint: [1.303, 1.489, 1.723] as Rgb,
      /** The round by the world's up: how much lighter the side turned full up is, and how much darker the side turned full down. */
      round: [0.3, 0.75] as readonly [number, number],
      /** The round to the lens: what is left of the wood's light at the limb's outline, and the power its facing is taken to. */
      edge: [0.45, 2] as readonly [number, number],
    },
    /**
     * THE LIMB'S BARK ON THE WALL THAT FACES OUT (the look word `limbout`, a trial that is off and outside the word
     * all: decisions (1063), point 5, and (1068), point 4). With the word a limb's tube is wound to face outward, so
     * the lens sees the wall turned to it and no longer the far wall from within. The limb's round by the world's up
     * (limbBark.round) was set on that far wall: a limb the lens looks up at showed its upper side, lit, and with the
     * word shows its true under side, far darker. `round` is limbBark.round set again for the wall that is seen:
     * the two numbers change places and sign, so each wall is painted as the lens has seen it (the upper wall darker by
     * 0.75), and the under wall is lighter by 0.5 where the plain exchange gives 0.3, since the wall that faces out
     * takes less of the room's light. Film frame 120 of 4080, 3840 by 2160, the big limb's luma on its own pixels:
     * 83.7 without the word; with it 47.1 at [0.3, 0.75], 69.4 at [0.3, 0], 78.3 at [-0.75, -0.3], 84.2 as set.
     * Read with the word alone; without it nothing here is read.
     */
    limbOut: { round: [-0.75, -0.5] as readonly [number, number] },
    /**
     * THE BLADE'S BODY (the look word `bladebody`, a trial that is off by itself and on under the word all, its
     * forty-ninth, by decision (1017), point 2; first: decision (965), point 9, the second step, and (998),
     * point 5). On the word nearblade, and where its paint stands. A near
     * blade read as a flat strip, lit in one even slope from edge to edge; on M1 a blade is a body: a thin
     * bright line along it, off its middle, both edges dark, a lit side and a shaded side. With the word, paint
     * alone. In the green itself, so in any light: a ridge along the blade on its upper side, `ridge`[1] of the
     * half breadth off the middle and `ridge`[2] of it wide, lighter by `ridge`[0] times the green (drawn no
     * finer than `pxLine` pixels, and weaker by as much); both edges darker by `edge`[0] from `edge`[1] across
     * the half breadth; and the other side shaded by `shade`[0], whole at `shade`[1] across. And where a lamp is
     * near: the blade's round, leaning out `round` at its edge, mirrors the lamp as a thin gloss line (`line`
     * its strength beside the lamp's light on the green, `power` its narrowness), in the blade's own green. A blade under `broad`[0]
     * pixels broad keeps today's paint and the word is whole from `broad`[1]. The far cards are not touched.
     * No triangle and no texture more.
     */
    bladeBody: { line: 0.12, power: 40, round: 1.5, ridge: [1.6, 0.25, 0.16] as readonly [number, number, number], pxLine: 1.5, edge: [0.5, 0.5] as readonly [number, number], shade: [0.75, 0.6] as readonly [number, number], broad: [4, 8] as readonly [number, number] },
    /**
     * The blade's green (the look word `bladegreen`, a trial that is off by itself and on under the word all by decision (910), point 2; first: decision (893),
     * point 5, THE GREEN). On the word nearblade, and where its paint stands. MEASURED off M1
     * (references/approved/M1.jpg), the mean of the needle's dots (green over red and over blue) in four boxes,
     * (330,620)-(700,1000), (100,900)-(600,1300), (700,300)-(1300,620), (900,750)-(1300,1150): red over green
     * 0.83 to 0.86, blue over green 0.56 to 0.61. The page's nearest view under the strand, four boxes: red over
     * green 0.54 to 0.71, blue over green 0.23 to 0.29. M1's green is deeper and bluer. `tint` multiplies a near
     * needle's paint, both faces: a step toward M1, not the whole way (the whole way is 5 times the blue).
     * `foot`: how far along the needle its foot is pale, and `footPale` what multiplies the upper face there;
     * `tip`: from `tipFrom` along to the end the upper face comes to this multiple, lighter and yellower.
     */
    bladeGreen: { tint: [1, 0.92, 1.8] as Rgb, foot: 0.2, footPale: [1.45, 1.4, 1.1] as Rgb, tipFrom: 0.55, tip: [1.15, 1.12, 0.95] as Rgb },
    restNeedle: { mid: 1050, added: 500, make: { density: 800, widen: 1 } as TwigLevelRule, bound: 3200000, near: { soft: 0.7, wide: 0.87 } },
    /**
     * The near fill (the look word `nearfill`, kept under the word all by decision (861)): a fill at the lens. A
     * lens that comes within a metre of a dark thing opens, or brings a fill; a near black frame shows none of
     * the needle's make. MEASURED before it, bare, lit room, strand off, High, 2880 by 1800: the nearest view's
     * median luma 10.6, the crown's middle at the first view 8.9: the fir is as dark at every distance, and it
     * is not the crown's shade (a floor of 0.30 under that shade moved the nearest median to 12.3 only). With
     * the word the room's light on a real needle (the sky's and the room's lamps', after the crown's shade)
     * is times `gain` near the lens. `near` is the distance from the lens in metres to which the fill is whole
     * and from which there is none: the first view stands farther off and keeps its picture. Needles alone: no
     * stem, no bud, no far card. HELD BY THE STRAND (decision (861), point 5): MEASURED, the lit nearest view's
     * median moved 44.4 to 53.7 with the fill, over the 4 steps allowed, so where the strand lights the needles
     * there is no fill at all and the lit fir is drawn as without the word. THE FIR'S ALONE (the proof of decision
     * (863)): a room's greens read no strand, so no hold would hold them; they take no mark of the fill, and
     * neither do the study's shoots. `gain` by the lead's target: the
     * nearest view's median luma at 20, within 1, by the least number, and never over 4. No triangle, no
     * uniform and no memory more.
     */
    nearFill: { near: [1.2, 2.0] as readonly [number, number], gain: 1.85 },
    /** No more twigs than this are ever drawn in full, nearest first; past it a twig is lighter. */
    fullMost: 5,
    /** No more twigs than this are lighter or full, nearest first; past it a twig is thin needles. */
    midMost: 100,
    /** No more twigs than this are thin needles, nearest first; only past it does a twig with visible needles become a card. */
    thinMost: 380,
    /** The share of those three counts kept when a quality level asks for no detail at all. */
    detailLeast: 0.25,
    /**
     * The least ask of a level (its detail, 0 to 1) at which a shoot takes the thin make as the fir rides and the
     * lift at rest (THE THIN MAKE AT HIGH ALONE, above): High asks 1, Medium 0.462 (1,200,000 of 2,600,000
     * triangles), Low 0.173 (450,000). Under it a shoot whose needles would be thin is a far card. The trial word
     * `liftlow` holds it off.
     */
    thinFromDetail: 1,
    /**
     * The least ask of a level at which a shoot takes the full or the lighter make (NO NEEDLE MAKE AT LOW,
     * above): between Medium's 0.462 and High's 1, so Low and Medium are under it and High is not. Under it a shoot near enough for
     * one of those makes is a far card (or thin, where the trial word liftlow lets the thin make ride). The trial
     * word `needlelow` holds it off.
     */
    needleFromDetail: 0.5,
    /**
     * THE NEAR SHOOT CLOTHED (above; the trial word `nearclothe`). `fromDetail`: the least ask of a level at which
     * the word acts (over Low's 0.173 and at or under Medium's 0.462; under needleFromDetail a level is not High).
     * `paint`: how far a stem's wood colours go toward the needle's green, 0 not at all, 1 wholly. `shade`: that
     * green as a share of the needle's upper face (fraser.colour.top), the stem standing under its needles.
     * Drawn Dec 18 on the tablet at Medium: at 0.75 and 1.6 the stem stood olive and pale, a painted stick; at 0.9
     * and 0.5 dark with a brown cast; at 1 and 0.5 dark, the red-brown share of the box within 0.2 of the cards.
     * `lamp`: the share of a lamp's own near light a clothed stem takes (decision (1563), point 4 (b)): its needles
     * stand between it and the lamp. 1 all of it, as before; 0 none. The lamps' light together and the room's it
     * keeps. Drawn Dec 18 in a phone's window at Medium: at 1, three stems by the lamps stood lit olive and bare.
     */
    nearClothe: { fromDetail: 0.3, paint: 1, shade: 0.5, lamp: 0 },
    /**
     * THE STEM CLOTHED AT HIGH ON A LIVE PAGE (above; the trial word `highclothe`). `paint`, `shade` and `lamp` as
     * in nearClothe, for the frames that word paints. Its own numbers, so that High may be ruled apart from Medium.
     * `lowerRest` (decision (1597), point 4e): a desk page that moves at Medium rests in High's make (the mark
     * `finest`), and that rest's stems stand bare today, since nearclothe is shut at High's ask. 0: the word leaves
     * that rest as it is, so no picture of a level under High changes by it. 1: that rest is painted too. 1 from
     * the day the word is on with the word all (decision (1632), point 4, as ruled in (1610), point 4): DRAWN Dec 18,
     * a desk page at Medium and at Low rests with its thin stems painted, and a phone's pictures and every moving
     * picture of Medium and Low are as with 0, to the dot.
     */
    highClothe: { paint: 1, shade: 0.5, lamp: 0, lowerRest: 1 },
    /**
     * THE TWIG PAINTED (above; the trial word `neartwig`). `paint`: how far the two bark colours of a limb tube
     * that a shoot lies along go toward the needle's green, 0 not at all, 1 wholly. `shade`: that green as a share
     * of the needle's upper face (fraser.colour.top). It acts at the asks nearClothe acts at. DRAWN Dec 18 at 0.9 and at 0.75: no difference told by eye or by the red-brown share. With the look on, 3,325 of the 7.5 ft fir's 3,676 limb tubes carry a shoot of their own along them and so take this paint (ownShoots, standin.ts); the 351 others are the trunk and old wood, 207 of them with only a side shoot at their node, which took the paint until the fourth step and take it no more.
     */
    nearTwig: { paint: 0.9, shade: 0.5 },
    /**
     * THE TWIG THINNER THAN A NEEDLE (decision (1479), points 3 and 4; a TRIAL, the word `twigslim`, off and
     * outside the word all; it acts only where `neartwig` acts and only on the tubes that word paints). COUNTED
     * Dec 18 at a tablet's nearest view at Medium with nearclothe on: of the fir's 3,676 limb tubes 5 have their own
     * shoot in a needle make, 2,906 have it as a far card, 414 have it not drawn, 351 have none. So the rod that
     * stood bare is a tube whose own shoot is still a flat card: the round tube, up to 7 mm in radius, stands before
     * its card's needles, and the near cards that hid it are needles now. `widest`: the greatest radius of such a
     * tube, in metres. DRAWN Dec 18 at 1440 by 900, ratio 2, the nearest view: at 0.0017 (the make's stem at its
     * foot, fraser.stemRadius) and at 0.0011 the three tubes of the lit box still stood as rods; at 0.0006 (1.2 mm
     * across, about half a needle's width, fraser.needleWidth) what is left to see along them is their own card's
     * drawn stem and the make's stems. No triangle more: the painted tubes take corners of their own, drawn
     * nearer their axis. A lift of the tube's own shoot into the lighter make where a make shoot begins at its end
     * was drawn too (28 shoots, 10,916 triangles more) and is not kept: the rods stood as before and the patch
     * around the lifted shoots was darker and showed more wood.
     */
    twigSlim: { widest: 0.0006 },
    /**
     * The least measure of a picture, in dots to a metre at one metre from the lens, at which the lift stands at
     * rest (THE LIFT IN A SMALL PICTURE, above). 1,000,000: above every measure a picture can have, so by default
     * no window is lifted at High (decision (1287), point 2): the lift stands only from a measure at which a still
     * at its own dots has shown the lifted rest better than its own move, and none has yet. Drawn Dec 18 at the
     * nearest view, the lifted rest stood darker in the middle ground with more fine wood than the move at 1,449
     * (1440 by 900) and at 1,739 (1920 by 1080); the phone's two pictures (654, 1,308) are above. The lift could
     * stand up to about 2,896 at the desk's lens (1,799 rows; from needlesFar.rows the study stands in its
     * place). One line turns the lift on from a measure: this number. The trial word `liftsmall` holds it off.
     */
    liftFromPx: 1000000,
    /** A twig is not drawn when it is outside the picture by more than its own length and this many metres. */
    viewMargin: 0.04,
    /**
     * A twig with more than the second number of metres of crown between it and the camera is a card: its needles
     * cannot be seen. A place counts as crown when it is nearer the trunk than this share of the outline.
     */
    hiddenInside: 0.92,
    hiddenPast: 0.45,
    /**
     * A grown twig stands at a limb's tip, and carries buds, when no other grown twig starts within the first
     * distance of it and more than the second distance farther from the trunk (metres).
     */
    tipWithin: 0.09,
    tipAhead: 0.008,
    /**
     * Sprays added beside every grown twig, so the crown is as full as the approved tree (T1): each turns away from
     * its twig by the first angle (degrees, to the side) and the second (up), and is this share of its length.
     * They fill the picture only: hang points and the strand still follow the grown twigs.
     */
    fill: [
      { turn: 50, lift: 4, length: 0.8 },
      { turn: -48, lift: 10, length: 0.75 },
    ] as readonly FillSpray[],
    /** A fill spray is shorter near the trunk line: this share of its length at the trunk, whole at this many metres out. */
    fillNarrow: [0.3, 0.42],
    /** A grown twig nearer the trunk line than this share of the outline at its height has no sprays beside it: a fir is bare inside. */
    bareInside: 0.45,
    /**
     * Gaps: this share of the patches of the crown have no sprays beside their grown twigs nearer the trunk line
     * than the second number, a share of the outline. The dark inside and the limbs show through them.
     */
    gapShare: 0.34,
    gapInside: 0.82,
    /** Above this share of the tree's height no sprays are added beside a grown twig: the top of a fir is open, single shoots with air between. */
    openTop: 0.7,
    /**
     * Limbs differ: a patch of the crown (an eighth of the way round, this many metres of height) has all its fill
     * sprays this much shorter or longer, and swept this many degrees more or less upward, than the next patch.
     */
    patchHeight: 0.24,
    patchReach: [0.8, 1.2],
    patchLift: 14,
    colour: {
      top: [0.019, 0.043, 0.017] as Rgb,
      topYoung: [0.036, 0.066, 0.024] as Rgb,
      under: [0.036, 0.062, 0.038] as Rgb,
      band: [0.3, 0.34, 0.31] as Rgb,
      through: [0.045, 0.12, 0.03] as Rgb,
      stem: [0.115, 0.088, 0.066] as Rgb,
      stemDark: [0.085, 0.07, 0.058] as Rgb,
      bud: [0.17, 0.08, 0.03] as Rgb,
    },
    /** The glossy stripe along the top of a needle, and the plain highlight. */
    stripe: 0.12,
    stripePower: 70,
    gloss: 0.15,
    glossPower: 26,
    /** How much of the stripe and the highlight each level of detail keeps: small far needles would sparkle. */
    shine: [1, 0.3, 0.16],
    /** How much of the light behind a needle comes through it. */
    throughShare: 0.45,
    /** The light left where no sky is seen at all, as a share of the open sky's, and the same for a light. */
    innerShade: 0.03,
    innerLit: 0.02,
    /** How much of the crown's own shade is used (0 none, 1 all), and how much one twig is darker than the next. */
    crownShade: 1,
    twigShade: 0.3,
    /**
     * The crown's own shade (src/world/tree/shade.ts): the side of a box in metres, how much a metre of twig in a
     * box blocks, how many boxes a line skips before it counts twigs (a twig does not shade itself), and the
     * blocking past which a line is taken as dark. And how sharp the shade is on a twig: the share of a lamp
     * that reaches it at or under which it stands in the dark, and the share at or over which it stands in the
     * lamp whole (two equal numbers leave the boxes' soft shade as it is).
     */
    shade: { cell: 0.05, block: 10, clear: 1, deep: 6, hard: [0.15, 0.45] },
    /**
     * The shade by depth into the crown, on top of the crown's own shadow: the light left on a twig deep inside,
     * and between how many metres in from the outline at its height it falls to that. It makes the hollows
     * between the whorls dark where the crown is wide and leaves the narrow top open, as on T1.
     */
    deepShade: { least: 1, from: 0.04, to: 0.2 },
    /**
     * The sheen on the glossy upper side of a needle: how strong the broad shine from a light is, and how much of
     * the sky above the upper side mirrors at a low angle; and how strongly a lamp shines off the upper side when the
     * needle is seen low along it, as a tree is seen from beside it.
     */
    sheen: { light: 0.02, sky: 0.03, low: 0 },
    /**
     * The silver under sides a brush shows from low beside it: the share of its needles that sweep up on the near
     * side and show their under side, and how far they turn up (degrees). They are pale where a shoot turns them
     * to a lamp: at the rising shoots of the top and the upturned tips, as on T1. One shoot is twisted to show
     * more of them than the next: few is the power by which a few shoots show far more than the rest, least the
     * share of the full amount that every shoot shows. They show most toward a shoot's tip: foot is the share
     * shown at its foot. The needles sweep toward the tip, so a lamp sees them on a shoot that points its way:
     * toward is between which two leanings of the shoot toward the lamp (the cosine of the angle) they come to
     * face it. out is between which two shares of a far shoot's half width, out from its middle, they come to
     * show: on the outer part of the needles and not as a line down the shoot.
     */
    silver: { share: 6.5, turn: 50, few: 1.5, least: 0.25, foot: 0, toward: [-0.2, 0.6], out: [0.1, 0.55] },
    /** A flat needle seen edge on still shows this share of its width: its thickness. */
    edgeOn: 0.45,
  },
  /**
   * The light the tree takes from each room until the rooms carry baked probes (kit/03-METHOD.md, The rooms).
   * Places are in metres from the foot of the tree, y up, the first view's camera on the +z side.
   * A light's colour is what arrives at one metre.
   */
  roomLight: {
    living: {
      skyUp: [1.1, 0.96, 0.8] as Rgb,
      skyDown: [0.14, 0.13, 0.14] as Rgb,
      lights: [
        { name: 'fire', at: [-1.9, 0.4, -0.55], colour: [6.5, 2.5, 0.7] as Rgb },
        { name: 'lamps', at: [-1.2, 2.2, 2.6], colour: [11, 9.6, 7.6] as Rgb },
        { name: 'window', at: [1.3, 1.6, -1.15], colour: [0.75, 1.15, 2.4] as Rgb },
        { name: 'lamp right', at: [2.2, 1.5, 1.6], colour: [3.6, 2.8, 1.8] as Rgb },
      ],
    },
    /**
     * The study scene (src/world/study): a key from the upper left, a cool fill, a light from behind. The fill, the
     * light behind and the sky stand against the key as the approved picture of the tree shows them: the ground in
     * the tree's cast shadow against the lit ground beside it is the picture's, measured in both.
     */
    study: {
      skyUp: [0.15, 0.15, 0.15] as Rgb,
      skyDown: [0.03, 0.03, 0.032] as Rgb,
      lights: [
        { name: 'key', at: [-2.6, 3.6, 3.4], colour: [44, 42, 38] as Rgb },
        { name: 'fill', at: [3.2, 1.6, 3.0], colour: [2.7, 2.76, 2.88] as Rgb },
        { name: 'behind', at: [0.6, 3.2, -3.2], colour: [3.6, 3.6, 3.6] as Rgb },
        { name: 'none', at: [0, 9, 0], colour: [0, 0, 0] as Rgb },
      ],
    },
  },
  /**
   * The most triangles the fir with its strand alone may draw in the hero wide: the first view of the scene, 1600
   * by 893, at the preview tier, under the look words fraser,lights and no other. The count line of the look's
   * views exits red over it: npm run look:views -- --look fraser,lights --only hero. Under any other words that
   * line tells the hero beside the limits of the level the page draws at (levels in config/showcase.json).
   */
  heroTriangles: 114709,
  /**
   * The same limit with the trial word size on, under the words fraser,lights,boughs,size and no other: the wider
   * crown draws every one of its shoots, none left out, so the hero has a second number for that word. The first
   * number holds with the word off as before.
   */
  heroTrianglesSize: 117495,
  /**
   * The whole tree study is exposed this much more than the spray study, as the photograph T1 is exposed
   * more than the close photograph T1c: the same lights, each this many times stronger. Only that study reads it.
   */
  studyTreeGain: 1.35,
  /**
   * The key lamp of the whole tree study and the limb study stands where T1's stands and is broad, as T1's is: T1's
   * shadow runs to the right level with the stand, and its edge is soft. It is drawn as two halves of the study's key,
   * each with half its strength, at these two places (metres from the foot of the trunk): 45 and 75 degrees to the
   * left of the lens, as far off and as high as the study's own key. Only those two studies read it.
   * The key is this many times the study's own, set by the bare paper alone: with it the lit floor in front of the
   * stand reads 80.7 where T1's reads 80.8. Each half is aimed at the crown (this share of the tree's height up the
   * trunk) and falls off toward its edge: full within the first of the two angles off its aim, none past the second
   * (degrees). The crown lies within 13 degrees of both aims, so only the paper and the stand read the fall off; with
   * it the backdrop reads within a tenth of T1's at four places. Known differences from T1 that stand: the floor at
   * the left edge reads 1.19 times T1's (our key is nearer that floor), the backdrop at the middle right reads 1.10
   * times T1's and does not move with the fall off, and the floor meets the backdrop in a hard line where T1's
   * paper sweeps.
   */
  studyTreeKey: { at: [[-3.03, 3.6, 3.03], [-4.13, 3.6, 1.11]] as readonly (readonly [number, number, number])[], times: 1.68, aim: 0.47, spread: [14, 40] as readonly [number, number] },
  /**
   * The ground and backdrop of the tree study: one matte grey paper of this reflectance (red, green, blue) under the study's lamps,
   * the backdrop standing this far behind the trunk (metres), the crown taking this share of a lamp's light
   * per metre of the way through it. Only that study reads it.
   */
  studyPaper: { reflect: [0.027, 0.032, 0.038] as Rgb, wallAt: -2.4, crownCover: 7 },
  /**
   * How the close study of the first ball (m1) finds its ball and stands its lens: the band of heights it looks in
   * (shares of the tree's height), how near a drawn twig the hang point must be (metres), how far out in the crown
   * (share of its reach), how far the lens stands from the ball (metres), how many degrees off level it may aim,
   * its lens, and how near a drawn twig counts as standing in the sight line (metres).
   */
  firstBall: { band: [0.3, 0.7], underTwig: 0.016, outer: 0.75, distance: 0.15, offLevel: 4, fov: 24, aperture: 0.002, sightClear: 0.03 },
  /**
   * The halo round a point of light (src/core/renderer.ts), drawn in place of the stand-in's glow where the real
   * strand is on (?look=lights). Only what is brighter than `from` (linear light) feeds it, by what it has over
   * that, and no one place by more than `cap`. Each halving of the picture, the finest first, adds its own blur of
   * that light times its number in `gain`, and never more than its number in `most`: so the finest make a tight
   * core that a large bright thing cannot widen, the next a soft skirt, and the coarse ones, which would lay a
   * veil over the tree, nothing.
   * The halo is a share of the picture and not a count of pixels: whatever the picture's size, it is first brought
   * to `rows` rows (a larger picture by halvings and one last step, a smaller one brought up in that one step),
   * and what is bright is found and blurred there, so one bulb's halo covers the same share of a frame 540, 1080
   * or 2160 rows high. Under `rows` the share is still held, but a bulb smaller than a pixel feeds it less.
   */
  haloOwn: { rows: 540, from: 1, cap: 40, gain: [1.2, 0.12, 0.012, 0, 0, 0], most: [5, 0.35, 0.05, 0, 0, 0] },
  /**
   * The look word `keen` (decision (270), cure (i); on the kept list at this strength by decision (288), with
   * `comb`): a light sharpening in the finish pass, on the scene's light
   * before the halo is added, on a frame of any number of samples (src/core/smoothOne.ts, KEEN_GLSL). The common
   * contrast-adaptive rule: the middle and its four neighbours; each neighbour pulls against the middle by a
   * weight that the least and the most of the five bound, so nothing is pushed under black, and where the five
   * reach the bright mark nothing is changed: no pale rim grows round a bulb or a bough.
   * strength: 0 none, 1 the rule's most (each neighbour pulls a fifth of the middle where the five allow it).
   * white: the bright mark, the light after the exposure from which a place is bright (a bulb, a bead's glint).
   * On a frame of one sample a pixel the smoothing has changed is left to the smoothing.
   * dense (decision (294)): the rule where the canvas holds two real pixels to one CSS pixel of the page, a dense
   * screen, where a needle is two pixels wide and the same strength shows less. Between a canvas ratio of 1 and
   * of 2 the strength and the mark run on a straight line (keenRuleAt in src/core/smoothOne.ts); at ratio 1 the
   * rule is the one above to the last bit, so no frame drawn at ratio 1 moves. With it, by the same share: no
   * pixel is pushed darker than the darkest of its five (no black dot grows among the needles), and the bright
   * test reads the brightest of the three colours (an ember is bright in red alone).
   * Measured on the dense screen's first view at 2880 x 1800, 4 samples (fine detail and depth against the approved
   * picture's; the hearth's embers moved by over 24 steps; black dots in the fir's box): 0.4 with mark 4 and none
   * of the three: 0.68, 0.75, 1.3%, 1.37%. 0.7 so: 0.84, 0.96, 5.4%, 1.68%. 0.8 with mark 2 and the three:
   * 0.83, 0.86, 2.6%, 1.21%. 0.8 with mark 1: 0.83, 0.86, 1.4%, 1.21%: kept. Bars: 0.80, 2%, 1.4%.
   */
  keen: {
    strength: 0.4,
    white: 4,
    dense: { strength: 0.8, white: 1 },
    /**
     * KEEN ON THE SMOOTHED PLACES TOO (the look word `keenall`, a trial, off and outside all: decision (700),
     * point 6). As it rides, a pixel the one-sample smoothing has changed is left to the smoothing and gets no
     * keen; with the word, keen is laid on it as on any other, read against its four neighbours as they were
     * drawn. It asks the word `keen` besides (all has it). Whether it is on: read by keenRuleAt at each draw.
     */
    get all(): boolean {
      return lookOn('keenall');
    },
  },
  /**
   * Row 90, way A: a frame of one sample (the live page while it moves) is smoothed in the finish pass, with no
   * buffer and no pass of its own (src/core/smoothOne.ts). `one`: whether it is done (setSmooth, ?smooth=off).
   * `from`: the least step of brightness that counts as an edge, 0 to 1 as the eye has it; `share`: and the least
   * as a share of the brightest place beside it; `span`: the most the blur reaches along an edge, in pixels.
   */
  smooth: {
    get one(): boolean {
      return smoothOne;
    },
    get from(): number {
      return lookSettings.smooth.mildOn ? lookSettings.smooth.mild.from : lookSettings.smooth.own.from;
    },
    get share(): number {
      return lookSettings.smooth.mildOn ? lookSettings.smooth.mild.share : lookSettings.smooth.own.share;
    },
    get span(): number {
      return lookSettings.smooth.mildOn ? lookSettings.smooth.mild.span : lookSettings.smooth.own.span;
    },
    /**
     * Whether the milder smoothing acts now: the word `mildsmooth` is on, and it was asked by its own name or the
     * level that stands asks a detail of `mildOffBelow` or more (decision (723), point 2: under all at High alone).
     */
    get mildOn(): boolean {
      return lookOn('mildsmooth') && (mildNamed || lookDetail >= lookSettings.smooth.mildOffBelow);
    },
    /** A level that asks less detail than this (Low asks 0.173, Medium 0.46, High 1) does not take `mildsmooth` under all. */
    mildOffBelow: 1,
    /** The three as they ride: what `from`, `share` and `span` answer without the word `mildsmooth`. */
    own: { from: 0.04, share: 0.125, span: 8 },
    /**
     * A MILDER SMOOTHING OF THE ONE-SAMPLE FRAME (the look word `mildsmooth`: decision (695), point 4; kept under
     * the word all at High alone by decision (723), point 2: `mildOn`). At the 4K first view the smoothing takes 41 to 47 in 100 of the edge of the fir's
     * own needles (the mean step of brightness from a dot to its neighbour over the green places: 15.21, 10.10
     * and 8.63 at crown, mid fir and foot as it rides; 28.63, 17.07 and 14.91 with the smoothing off; the still
     * of 2 samples 26.79, 16.04 and 13.60: out-look/look-sharp-meas.py). With the word the three numbers are
     * these: fewer places count as an edge, and the word keen sharpens the places the smoothing leaves alone
     * (src/core/renderer.ts). Three values were drawn: the reach cut to 2 and to 1 moved the edge by under 0.7;
     * these read 20.72, 12.88 and 11.29, with the greens' lone dots of one pixel 688 for 633. The reads the pass
     * makes are the same or fewer: no frame is slower for it.
     */
    mild: { from: 0.1, share: 0.35, span: 8 },
    /**
     * THE SMOOTHING OF A LEVEL DASH ALONE (the trial word `restdash`, above). `dashOn`: the word is on and the level
     * that stands asks less detail than High's 1. `dash.from`: the least step of brightness (0 to 1, as the eye
     * has it) to the dot over and the dot under that makes a dot one of a dash. `dash.weight`: how far such a dot
     * goes to the dots that bound it (0 not at all, 1 wholly). `dash.run`: the least dots side by side that are a
     * dash (2 to 4). `dash.bright`: the bright mark as the eye has it; a dot whose column of five reaches it is a
     * thing (a thread, a lamp, a glint) and is left. `dash.green`: a light dash is of the fir where the dot itself is
     * green, a dark one where a dot that bounds it is: green no less than red and over blue by this factor; no
     * other is touched (a bead's rim, a ball's edge, a thread). `restMost`: the most samples of a resting frame that
     * take it; a frame of more smooths itself. Read by restDashed and SMOOTH_DASH_GLSL (src/core/smoothOne.ts).
     */
    get dashOn(): boolean {
      return lookOn('restdash') && lookDetail < 1;
    },
    dash: { from: 0.045, weight: 0.75, run: 3, bright: 0.65, green: 1.3 },
    restMost: 4,
    /**
     * The look word `dot` (row 139, decision (474); kept: off by itself, on under the word all by decision (486)): where the brightest of a pixel's five
     * (itself and its four corners) is a bright thing and the smoothing makes the pixel brighter than it was, what
     * the eye has of it is held to `hold` of the way from the pixel to that brightest. `bright`: the light after the
     * exposure of that brightest from which the hold begins and from which it is whole; under the first the rule is
     * the plain one. The blur is of the light as it is, so without the hold a dark pixel beside a bulb takes light
     * that clips to the bulb's cream, and a bulb of three pixels stands as a tile of four (the proof at 1000 by
     * 400, one sample: 243 small bright spots of 3 by 3 px with the smoothing off, 185 of 4 by 4 with it). No pass
     * and no read is added. Read at 1000 by 400, one sample, with `hold` 0 (no pixel beside a bright thing is made
     * brighter): 3,738 pixels move; small bright spots of 4 by 4 px and over 42 for 56, their mean side 3.29 px for
     * 3.56; a bar of the window no rougher (16.01 for 16.05 by the step between a pixel and its 3 by 3). With
     * `bright` from 0.25 the mantel and the gifts were rougher (11.99 for 10.46), so it starts at 0.5.
     */
    dot: { hold: 0, bright: [0.5, 1] as readonly [number, number] },
  },
  /**
   * The halo's gains and mosts with the look word `spark` on (lights.sparkTrial, the bulb's form): the finest
   * level, which makes the ball's bright orange shoulder, gives less; the others stand.
   */
  haloSpark: { gain: [0.18, 0.12, 0.012, 0, 0, 0], most: [5, 0.35, 0.05, 0, 0, 0] },
  /**
   * The halo as the renderer reads it: its own numbers (haloOwn, the very same thing each time), or with the word
   * `spark` on those with haloSpark's gains and mosts in them. It is read here so that the trial touches no line
   * of the renderer; when the trial is ruled on, the numbers kept stand as `halo` again and this goes.
   */
  get halo(): HaloNumbers {
    if (!lookOn('spark')) return lookSettings.haloOwn;
    // The third drawing of the word has its own (lights.sparkTrial.third.halo).
    if (sparkDrawing === 3) return (haloSparkedThird ??= { ...lookSettings.haloOwn, ...lookSettings.lights.sparkTrial.third.halo });
    haloSparked ??= { ...lookSettings.haloOwn, ...lookSettings.haloSpark };
    return haloSparked;
  },
  /**
   * With the word `spark` on, the halo of every bright thing that is no bulb of the strand: the halo's own numbers.
   * The renderer splits the bright light by the bulbs' mark (lights.sparkTrial.mark): the bulbs' share takes the
   * word's numbers (`halo`), all else these, so the fire, the candles and a ball's bright place keep the halo they
   * have without the word. Null without the word: one halo for all, drawn the renderer's own way.
   */
  get haloKept(): HaloNumbers | null {
    return lookOn('spark') ? lookSettings.haloOwn : null;
  },
  /**
   * The tree's stand, read off T1 by the picture: a steel cup about the trunk's foot on four bent tube legs
   * (metres). The cup's wall stands this far outside the trunk; legFrom is where a leg leaves the cup and
   * legKnee where it turns down to its foot, as shares of the cup's height; reflect is the dark green paint (linear, matte).
   */
  stand: {
    cupWall: 0.01, cupFoot: 0.02, cupHeight: 0.17, legs: 4, legFrom: 0.62, legKnee: 0.3, reach: 0.235, tube: 0.008,
    screw: 0.004, screwBelow: 0.022, screwOut: 0.035, screwHandle: 0.018, reflect: [0.006, 0.013, 0.01] as Rgb,
    /** How rough and how much a metal its paint is where a scene's own lights fall on it. */
    rough: 0.5, metal: 0.3,
  },
  /**
   * The limb study: one middle limb of the 6 ft tree alone on the grey paper, from where the tree study stands.
   * height, band and toward say which limb (the share of the tree's height its twigs lie at, give or take, and the
   * level direction it points nearest to: x to the right, z to the camera); rows is the
   * height of its picture in points at the tree study's own scale, and treeRows the height of the tree study's
   * picture, so the limb is as large as it is there. Drawn three times as large it is the same lens on more points.
   * fan is the study's own shaping of that limb when asked (the word flat): hold is the share of its rise out of
   * the fan's plane that is taken away, taper the share of its length a side shoot at the limb's tip keeps. step
   * is how far to the side the lens stands for each step asked (the words step1, step2), in metres.
   */
  limbStudy: { height: 0.45, band: 0.06, toward: [-0.7, 0.7], rows: 300, treeRows: 1200, fan: { hold: 0.8, taper: 0.55 }, step: 0.003 },
  /**
   * The shoot study: one shoot alone, drawn as a far shoot or with its real needles, under one lamp at a time.
   * The light all round it, the lamp's colour, where each lamp stands (metres from the shoot), where the camera
   * stands and its lens, and the grey behind the shoot when only its cover is measured.
   */
  shootStudy: {
    sky: [0.1, 0.1, 0.1] as Rgb,
    lamp: [5.6, 5.4, 5.0] as Rgb,
    /**
     * The fourth lamp, tip, stands to the shoot as the tree study's key stands to a level shoot on the lamp's side
     * of the crown: past its tip, 34 degrees up, 30 degrees toward the lens. Only the study reads it.
     */
    lamps: { above: [0.1, 2, 0.25], side: [-1.5, 0.2, 1.3], behind: [0.25, 0.45, -1.95], tip: [1.44, 1.12, 0.83] },
    camera: { position: [0, 0.4957, 0.4957], fov: 10 },
    coverGround: [0.18, 0.18, 0.18] as Rgb,
  },
} as const;

export type LookSettings = typeof lookSettings;
