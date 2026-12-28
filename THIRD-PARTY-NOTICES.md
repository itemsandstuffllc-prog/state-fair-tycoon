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
| Microsoft Rocketbox. Its farm animals: two cows, a bull, a pig, a sheep, two goats, two horses, a donkey, two chickens, a rooster, two ducks and two geese, with their bones and color pictures. Its avatars: twenty-four adults and four children, with their bones, color pictures and fifteen of the library's clips | https://github.com/microsoft/Microsoft-Rocketbox, taken December 28, 2026 | The realistic animals on the grounds page and the cattle on the people test page, in `src/grounds/livestock.json` and `src/grounds/hides/`. The people on the grounds page and the people test page, in `src/people/people.json` and `src/people/pictures/` | MIT, "Copyright (c) 2020 Microsoft". Its notice must travel with every copy. The full text, once for both, is at the end of this file. The Credits panel names both |
| Farm Animal Pack by Quaternius: a cow, pig, sheep, horse and llama, with their bones | the free pack, https://quaternius.com, taken December 28, 2026 | The modeled animals on the grounds page, in `src/grounds/livestock.json`. The llama also stands in for the alpacas under the realistic setting | CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/. No credit is asked for. The Credits panel gives one anyway |
| "Low-Poly Animated Farm Animals" 1.2.1 by Code-Built Props: how the animals move (the idle, walk, eat and call clips), and the rabbit | the full pack, sold at https://leftitrunning.itch.io/animated-farm-animals, bought by the designer on December 28, 2026 | The movement of every living animal and the rabbit's body, in `src/grounds/livestock.json` | CC0 1.0, as the pack's own LICENSE.txt says: https://creativecommons.org/publicdomain/zero/1.0/. No credit is asked for. The Credits panel gives one anyway |

What was changed in the golf cart: `tools/models/` baked it into one still shape, scaled it to metres, named its parts and
dropped the original colors, so the game paints it itself.

What was changed in the animals: `tools/models/` baked all of them to the game's own data. The realistic bodies keep their
shape. Each corner follows its two heaviest bones, small bones such as those of the eyes were joined to the head, and a lighter
body with about a fifth of the triangles was made for views from far off. Their color pictures were made smaller (512 by 512, and
256 by 256 for the birds) and saved as WebP. The bump and shine pictures are not used. The modeled bodies were scaled and
recolored. Neither of these two sets uses any clip of its own. The bought pack's clips were carried over to their bones, the legs
were set by the game's own arithmetic so that no foot slides, and the way the head goes down to eat was made there too. The bought
pack's own notes say that an AI wrote the code that made its models. Its other bodies and clips are not in the game.

What was changed in the people: `tools/people/` baked them to the game's own data. The meshes were thinned to three levels of
detail, the bones cut down to 22, the color maps made into one small picture for each person, and the clips cut into loops and
held a little more upright. A second small picture marks the clothes, so the game can color them. A slogan, a tape's label and
a few small marks on the clothes were painted over.

The source files of the animals, the people and the golf cart are kept out of the repository.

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

Vite 8.4.6, Vitest 5.0.5, TypeScript 7.0.2, meshoptimizer 1.3.0 (it makes the lighter bodies of the people and the animals in the two bakes), @types/node, @types/three. Each keeps its own license in `node_modules/`.

## The project template

The repository began from the Claude Code Game Studios template by Donchitos (MIT). The `LICENSE` file at the root is
that template's license. It covers the template's files under `.claude/` and its docs. A license for the game's own code,
data and art has not been chosen yet.

## Studied, not copied

OpenRCT2 (GPL v3) was studied for how a park simulation is put together. No code and no number tables were copied from it.

## Not used

Apart from the baked models and their pictures listed above, no 3D models, photos, sounds or music from anyone else are in the repository. Reference photos of the real fair are kept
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

## Full text: MIT license (Microsoft Rocketbox, the animals and the people)

```text
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
