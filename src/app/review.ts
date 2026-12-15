// THE BUILD WORD (decisions (273) B.4 and (284) point 4). A build made with VITE_CTB_REVIEW=1 is a review build: it
// mounts the two review controls (Real units and Measure this device, src/ui/units.ts) and it reads the address word
// list=whole (src/app/release.ts). A build made without the word does neither: the bundler reads the word as it
// builds and drops what stands behind it, so the release holds no door to a stand-in and none to an entry off the
// list. Whether a built page is a review build: node tools/ui-review.mjs <dist>.
//
// No env file of the repository may hold the word (tests/ui-release.test.ts): it is given on the command line of the
// build alone, so the build that is deployed cannot take it by a file left behind.

/** The name of the build word, as the build's command line gives it. */
export const REVIEW_WORD = 'VITE_CTB_REVIEW';

/** Whether this is a review build. Read once, as the page is built. */
export const REVIEW_BUILD: boolean = import.meta.env.VITE_CTB_REVIEW === '1';
