# Third-party notices

What State Fair Tycoon uses that someone else made, and the notice each one asks for.
Checked on December 28, 2026. This is a working list, not legal advice. It needs a
proper read before the game is shown to the public.

## Shipped inside the web app (`npm run build`)

| What | Version | Where it is used | License |
|---|---|---|---|
| three.js | 0.180.0 | All 3D drawing on the grounds page | MIT, copyright three.js authors |
| Helvetiker Bold typeface data (`three/examples/fonts/helvetiker_bold.typeface.json`) | ships with three.js 0.180.0 | The letters on the main gate, `src/grounds/gate.ts` | MgOpen license, copyright 2004 MAGENTA Ltd. Its notice must travel with every copy. The full text is at the end of this file |

| "Golf cart" by Eric Wilson, a 3D model | published on Poly Pizza, https://poly.pizza/m/cHsYy--qKC0, taken December 28, 2026 | The parked staff carts, in `src/grounds/models.json` | Creative Commons Attribution 3.0 (CC BY 3.0), as listed there: https://creativecommons.org/licenses/by/3.0/. It needs a visible credit, which the Credits panel on both pages gives |
| Farm Animal Pack by Quaternius, 3D models of a cow, a pig, a sheep, a horse and a llama | a free pack of FBX files, downloaded by the designer from https://poly.pizza/bundle/Farm-Animal-Pack-1kUvRTPLzT on December 28, 2026. The files carry no maker's name or license text | The modeled animals on the grounds page, in `src/grounds/models.json` | CC0, as listed on the maker's own page for the pack, https://quaternius.com/packs/farmanimal.html, read on December 28, 2026. The maker also has a newer license for its site, dated August 28, 2026, which does not allow passing on the model files by themselves. For that reason the source files are kept out of the repository and only the baked shapes are in the game. Have this read by someone qualified before a public release |

What was changed in the models: `tools/models/` baked them into still poses with no bones, scaled them to metres, named
their parts and dropped the original colors, so the game paints them itself. Some poses have a head or a body turned a
little further than the pack's own idle clip does. The source files are not in the repository.

Nothing else is bundled. The build makes no requests to other sites at run time.

## Loaded at run time by the 3D style test only (`experiments/3d-style-test/index.html`)

The style test is a one-page experiment. It is not part of the game build.

| What | Version | From | License |
|---|---|---|---|
| three.js | 0.180.0 | cdn.jsdelivr.net | MIT |
| League Spartan, weight 700 | @fontsource/league-spartan 6.0.1 | cdn.jsdelivr.net | SIL Open Font License 1.1 |
| Alfa Slab One, weight 400 | @fontsource/alfa-slab-one 6.0.1 | cdn.jsdelivr.net | SIL Open Font License 1.1 |
| Figtree, weights 500 and 700 | @fontsource/figtree 6.0.0 | cdn.jsdelivr.net | SIL Open Font License 1.1 |

The font licenses above are as their publishers list them. Confirm each before the game ships with them.

## Used to build and test, never shipped

Vite 8.4.6, Vitest 5.0.5, TypeScript 7.0.2, @types/node, @types/three. Each keeps its own license in `node_modules/`.

## The project template

The repository began from the Claude Code Game Studios template by Donchitos (MIT). The `LICENSE` file at the root is
that template's license. It covers the template's files under `.claude/` and its docs. A license for the game's own code,
data and art has not been chosen yet.

## Studied, not copied

OpenRCT2 (GPL v3) was studied for how a park simulation is put together. No code and no number tables were copied from it.

## Not used

Apart from the baked models listed above, no 3D models, photos, sounds or music from anyone else are in the repository. Reference photos of the real fair are kept
outside it and are described only in words.

## Full text: MgOpen license (Helvetiker typeface data)

```text
Copyright @ 2004 by MAGENTA Ltd. All Rights Reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy of the fonts accompanying this license ("Fonts") and associated documentation files (the "Font Software"), to reproduce and distribute the Font Software, including without limitation the rights to use, copy, merge, publish, distribute, and/or sell copies of the Font Software, and to permit persons to whom the Font Software is furnished to do so, subject to the following conditions:

The above copyright and this permission notice shall be included in all copies of one or more of the Font Software typefaces.

The Font Software may be modified, altered, or added to, and in particular the designs of glyphs or characters in the Fonts may be modified and additional glyphs or characters may be added to the Fonts, only if the fonts are renamed to names not containing the word "MgOpen", or if the modifications are accepted for inclusion in the Font Software itself by the each appointed Administrator.

This License becomes null and void to the extent applicable to Fonts or Font Software that has been modified and is distributed under the "MgOpen" name.

The Font Software may be sold as part of a larger software package but no copy of one or more of the Font Software typefaces may be sold by itself.

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL MAGENTA OR PERSONS OR BODIES IN CHARGE OF ADMINISTRATION AND MAINTENANCE OF THE FONT SOFTWARE BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.

```

## Full text: MIT license (three.js)

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

```
