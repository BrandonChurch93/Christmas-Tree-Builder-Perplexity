// The played changes `npm run determinism` hands the page, and what the rules give for them in Node
// (kit/02-SUBJECT.md, States and how they change). The rules are the pure functions of src/scenes/playing.ts and
// src/scenes/transitions.ts; what is written here is only the wiring between them and the frame interface:
// a change is asked for at its time, and a frame shows the moment of its own time.
import { withModules } from './load-ts.mjs';

/** A value as text with its keys in order at every depth, so two reports can be compared whole. */
export const deep = (v) => JSON.stringify(v, (key, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));

export async function nodePlays() {
  return withModules(async (load) => {
    const { loadConfig } = await load('/src/core/config.ts');
    const { repairDesign } = await load('/src/app/design.ts');
    const { openingView, repairView } = await load('/src/app/view.ts');
    const { settleDesign } = await load('/src/scenes/placing.ts');
    const { editDesign } = await load('/src/scenes/edits.ts');
    const { aroundFor, hangLookup, hangRise, treeOf } = await load('/src/scenes/trees.ts');
    const { firstView, themeDesign } = await load('/src/scenes/themes.ts');
    const { advance, ask, momentAt, momentReport, settledOn, wholeMoment } = await load('/src/scenes/playing.ts');
    const { lampsBetween } = await load('/src/scenes/transitions.ts');
    const { lampsShown } = await load('/src/scenes/blockout.ts');
    const config = loadConfig();
    const cat = config.catalogue;
    const rise = hangRise(config.seed);
    const first = firstView(cat, config.defaults, config.seed);
    // As the frame interface hands a design on: repaired, then settled on its own tree and what stands round it.
    const settled = (d) => {
      const read = repairDesign(d, cat, config.defaults, hangLookup(config.seed));
      return settleDesign(read, treeOf(read.species, read.heightFt, config.seed), aroundFor(read, config.seed), cat).design;
    };

    const run = (steps) => {
      let play = settledOn(first);
      let view = openingView(cat);
      let lampsFrom = null;
      let time = 0;
      const target = () => {
        const p = advance(play, time, cat);
        return p.next ? p.next.design : p.to;
      };
      const drawn = () => {
        const p = advance(play, time, cat);
        const m = momentAt(play, time, cat, rise);
        // Reduced motion in the blockout: the old design whole up to the half of the cross-fade, the new one after it.
        return p.from !== null && m.fade !== null && m.fade < 0.5 ? { ...wholeMoment(p.from), fade: m.fade } : m;
      };
      const out = [];
      for (const s of steps) {
        if (s.do === 'design') {
          play = settledOn(settled(s.design), play.reduced);
          view = repairView(view, cat, target());
          lampsFrom = null;
        } else if (s.do === 'reduced') play = settledOn(target(), s.on === true);
        else if (s.do === 'play') play = ask(play, settled(s.design), s.cause === 'theme' ? 'theme' : 'edit', s.at, cat);
        else if (s.do === 'theme') play = ask(play, themeDesign(s.id, cat, config.defaults, config.seed), 'theme', s.at, cat);
        // An edit as a control of the app makes it: laid over the design the scene shows or is on its way to.
        else if (s.do === 'edit') play = ask(play, editDesign(target(), s.edit, cat, config.defaults, config.seed).design, 'edit', s.at, cat);
        else if (s.do === 'show') {
          const next = repairView(s.view, cat, target());
          if (next.lightsOut !== view.lightsOut) {
            const to = lampsShown(drawn().room, view);
            lampsFrom = { level: lampsFrom === null ? to : lampsBetween(lampsFrom.level, to, s.at - lampsFrom.at), at: s.at };
          }
          view = next;
        } else if (s.do === 'still') {
          time = s.time;
          const m = drawn();
          const to = lampsShown(m.room, view);
          const report = momentReport(m);
          out.push({
            moment: { ...report, lamps: lampsFrom === null ? to : lampsBetween(lampsFrom.level, to, time - lampsFrom.at) },
            counts: { ornaments: report.ornaments.length, species: m.tree.species, heightFt: m.tree.heightFt },
          });
        }
      }
      return out;
    };

    const race = { ...first, lightColour: 'multi' };
    const candy = { ...first, lightColour: 'candy' };
    // The change of tree is the app's own: each ornament goes to where it hung, not to its old hang point's number.
    const byPlace = editDesign(settled(candy), { species: 'noble' }, cat, config.defaults, config.seed).design;
    const byNumber = settled({ ...candy, species: 'noble' });
    const hung = (d) => deep(momentReport(wholeMoment(d)).ornaments);
    // One sitting. The comment on a still is its place in the list of frames.
    const long = [
      { do: 'design', design: first },
      { do: 'still', time: 0 }, // 0 at rest
      { do: 'play', design: race, cause: 'edit', at: 1 },
      { do: 'still', time: 1.35 }, // 1 a colour race part way up
      { do: 'still', time: 2 }, // 2 the race over
      { do: 'play', design: candy, cause: 'edit', at: 3 },
      { do: 'edit', edit: { species: 'noble' }, at: 3.2 }, // asked for while the race plays: it waits
      { do: 'still', time: 3.4 }, // 3 still the race
      { do: 'still', time: 4.1 }, // 4 the tree turning, the old tree
      { do: 'still', time: 4.9 }, // 5 the tree turning, the new tree
      { do: 'still', time: 5.5 }, // 6 the new tree at rest
      { do: 'edit', edit: { room: 'cabin' }, at: 6 },
      { do: 'still', time: 6.15 }, // 7 the dip, the old room
      { do: 'still', time: 6.4 }, // 8 the dip, the new room
      { do: 'still', time: 7 }, // 9 the new room at rest
      { do: 'theme', id: 'rustic', at: 8 },
      { do: 'still', time: 8.4 }, // 10 a theme part way
      { do: 'still', time: 10.5 }, // 11 the theme at rest
      { do: 'show', view: { lightsOut: true }, at: 11 },
      { do: 'still', time: 11.4 }, // 12 the lamps on their way down
      { do: 'show', view: { lightsOut: false }, at: 11.5 }, // switched back half way
      { do: 'still', time: 11.7 }, // 13 the lamps on their way back
      { do: 'still', time: 13 }, // 14 the lamps back
      { do: 'reduced', on: true },
      { do: 'theme', id: 'scandi', at: 14 },
      { do: 'still', time: 14.1 }, // 15 the cross-fade before its half
      { do: 'still', time: 14.3 }, // 16 the cross-fade after its half
      { do: 'still', time: 15 }, // 17 the theme at rest
    ];
    // The race again on a fresh load, with a later moment drawn before the earlier one.
    const short = [
      { do: 'design', design: first },
      { do: 'play', design: race, cause: 'edit', at: 1 },
      { do: 'still', time: 1.6 },
      { do: 'still', time: 1.35 },
    ];
    const expect = run(long);
    const at = (i) => expect[i].moment;
    const split = (m) => m.strands.length === 2 && m.strands.some((s) => s.to > 0 && s.to < 1);
    // Each kind of change must really show in the frames asked for, or the line would pass on a page that plays nothing.
    const tells = {
      race: split(at(1)) && !split(at(2)),
      waits: split(at(3)) && at(3).turn === 0 && at(3).tree.startsWith('fraser'),
      tree: at(4).turn !== 0 && at(4).tree.startsWith('fraser') && at(5).turn !== 0 && at(5).tree.startsWith('noble') && at(6).turn === 0,
      refit: hung(byPlace) !== hung(byNumber) && deep(at(6).ornaments) === hung(byPlace) && deep(at(9).ornaments) === hung(byPlace),
      room: at(7).dark > 0 && at(7).room.startsWith('living') && at(8).dark > 0 && at(8).room.startsWith('cabin') && at(9).dark === 0,
      theme: deep(at(10)) !== deep(at(9)) && deep(at(10)) !== deep(at(11)),
      lamps: at(12).lamps < at(11).lamps && at(13).lamps < at(11).lamps && at(13).lamps !== at(12).lamps && deep(at(14)) === deep(at(11)),
      reduced: at(15).fade !== null && at(15).fade < 0.5 && at(15).tree === at(14).tree && at(16).fade !== null && at(16).fade >= 0.5 && at(16).tree !== at(14).tree && at(17).fade === null,
      apart: new Set(expect.map((x) => deep(x.moment))).size === expect.length - 1,
    };
    return { long, short, expect, expectShort: run(short), tells, marks: { rest: 0, race: 1, raced: 2 } };
  });
}
