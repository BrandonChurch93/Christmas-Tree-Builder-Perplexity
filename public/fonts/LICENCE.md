# Fonts in this folder

Satoshi (300, 400, 500, 700) and Boska (300, 400), by Indian Type Foundry, from Fontshare
(https://www.fontshare.com/fonts/satoshi, https://www.fontshare.com/fonts/boska). The fonts stay the property of Indian
Type Foundry.

Licence: ITF Free Font License, version 2.0 of 17 Aug 2026, https://www.fontshare.com/licenses/itf-ffl. Read to its end
by the lead on Dec 11, 2026.

## What it allows

Section 01: "You may self-host the Font Software on your own servers or infrastructure for use on your own websites and
applications, including through standard webfont technologies such as CSS @font-face."

That is what the app does: `fonts.css` beside this file names the six files, and the deployed app serves them from its
own address, never from another site.

## What it forbids

Section 02: the files may not be "made available to any other person or entity", and "This includes distributing the
Font Software through another font website, font library, marketplace, repository, download service, application or
platform, or by email, removable media, publicly accessible servers". It also forbids "subsetting, format conversion,
or altering font names".

## So the files are not in the repo

The six `.woff2` files are not kept in the repository (`.gitignore` leaves them out). `npm run fonts`
(`node tools/fonts.mjs`) fetches each from Fontshare's own address, listed in `fonts.lock.json` beside this file,
checks it against the sha256 below, and writes it here as Fontshare serves it: nothing subset, nothing converted, no
inner name changed. The names of the files on disk are ours. It stops with one line when a file cannot be fetched or
does not match.

| File | Face | Bytes | sha256 |
| --- | --- | --- | --- |
| `Satoshi-300.woff2` | Satoshi 300 | 22800 | `8a24f395b65048dea9dece6444525fa3adf180057d82c3f831095bff3feda5a0` |
| `Satoshi-400.woff2` | Satoshi 400 | 25516 | `50dca57f0b77918e0fb7dac998c3f5ef6b0c2a29657da97658a04f98ac532fc5` |
| `Satoshi-500.woff2` | Satoshi 500 | 25596 | `af02a72246f53ad49c44a591921edbd39ec8258a03d8cc2e0532aa1e497e85b4` |
| `Satoshi-700.woff2` | Satoshi 700 | 25328 | `353a7fbfb4475f0c31470a7449226006cb64211c71055ca9db860a8acdaa9f68` |
| `Boska-300.woff2` | Boska 300 | 30376 | `7d9ee39ff9e8af75bdf86c651d5e1fa39d2e6c5a369c1c65623f1d410db1be4e` |
| `Boska-400.woff2` | Boska 400 | 30372 | `8280c0c81af93105e82bcb3562c85740f8bb925c7d7399a9320e91d81ebb098c` |

Fetched and checked Dec 11, 2026.
