# What the game studio template can do for this project

Written December 27, 2026, because the designer asked: "see what else the video game skill i downloaded can help improve on (like balanced game)".

## What the template is

This repo started from the Claude Code Game Studios template. It brings about 70 guided skills (typed as slash commands) and 49 specialist agent roles, plus a folder layout and standards. So far the project has used its layout and standards and none of its guided skills. Its files are third-party text, so each one gets read before it is used, and none of its scripts are run unseen.

I read the description of every skill and sorted them by how much they would help now.

## Used tonight

- **balance-check.** Its checklist (outliers, degenerate strategies, broken progression, economy imbalance) was the method for an independent balance review of the simulation. The result is `design/balance/balance-audit.md`. Its verdict: single days and seasons hold up, and the ten-season game does not. The five worst findings:
  1. Rebuilding loses money. Making every repair costs $2.17M over ten seasons before the price of the work.
  2. The lowest commission wins every long run: $11.71M at 8% against $5.64M at 15% at a mature fair.
  3. The loan mostly tests the weather. A sensible player is fired in 2% of runs with no early storm days and in 52% with four or more.
  4. The chaperone rule replaces officers. No officers plus the rule is safer than the full officer plan.
  5. Booth rent at 35% over market is free money.
  It also found a crash: no gate staff on a storm day breaks the numbers. Every fix is being built as a separate switch (simulation Addendum 7), with a pick list at `design/balance/fix-pick-list.md`.
- **scope-check.** Done by hand. The result is at the end of this note.

## Worth using next, in this order

| When | Skill | What it would do here |
|---|---|---|
| Milestone 0 | `setup-engine`, `project-settings` | Record the engine choice (web, TypeScript) in `project.yaml` so the other skills stop asking. Milestone 0 sets the same keys by hand. |
| Milestone 0 or 1 | `test-setup` | Set up the test runner and a build check on every push. Tonight's setup adds the tests but no automatic check on GitHub. |
| Before milestone 1 | `art-bible` | Turn `design/art/building-references.md` and the style decisions into one art guide: palette, shapes, sign rules, what run-down and restored mean for every kind of object. It is a guided conversation, so it needs you. This is the one I would do first. |
| Before milestone 2 | `map-systems` | List every system in the concept doc with what it depends on and the order to build them. The concept doc now has 23 rule sections, and nobody has drawn the dependencies. |
| Any time | `consistency-check`, `design-review` | Hunt for places where the concept doc, the simulation spec and the data files disagree. Today I check numbers by hand against the result files. |
| Small changes | `quick-design` | A one-page spec for a small rule or tuning change, in place of another concept doc section. |
| Milestone 3 | `ux-design`, `ux-review`, `team-ui` | Design each screen before it is built: gate and parking prices, commission, staff, security by zone, stand panels. The template also expects `design/accessibility-requirements.md`, which fits a game meant for phones. |
| After milestone 1 | `perf-profile` | Measure the real grounds against a frame budget, the way the style test has been measured by hand. |
| Milestone 6 | `playtest-report` | A fixed form for what each tester did and where they got stuck. |
| When it must ship | `cut` | Proposes what to drop to finish. You pick each cut. |
| Later | `localize`, `security-audit`, `release-checklist`, `patch-notes` | Translation, save tampering, store pages, release notes. Not needed before there is a playable season. |

## Probably not for this project

- **Epics, stories and sprints** (`create-epics`, `create-stories`, `sprint-plan`, `story-done` and the rest). They suit a team that tracks tickets. For one designer and one build queue, the milestone plan does the same job with less paper. Worth another look if more people join.
- **Team skills** for combat, narrative, audio, live operations and release. No combat or story here. Audio will matter later.
- **Godot, Unity and Unreal specialists.** The game is a web app.

## One setting to decide

The template has three levels of paperwork. At the full level every system gets its own design document with eight sections. At the lightest level one game brief is the design record. Today the concept doc plays that role. I recommend keeping it that way, the lightest level, until the playable season exists. More documents now would slow the build without making the game better.

## Scope check

**Where things stood this morning:** a concept doc with 18 rule sections, a simulation with five addenda and 120 checks, a 3D style test, map data, and a plan of seven milestones to a playable season, none started.

**Added today:**

- Five more rule systems: restrooms, chairlift crews, the butter display, the dairy counter, shade.
- A sixth simulation addendum with 12 more checks.
- Four more rounds on the 3D style test: path finding, natural walking and shadows, the gate and a pavilion, a vendor kit with seven stand types in four grades, game stalls, restrooms, livestock, night lighting.
- A reference sheet for about a dozen real buildings.

**What I see:**

- The design is growing faster than the game. Every system so far lives in the simulation or the style test. Nothing is playable yet.
- The style test was meant to answer two questions: does the look work, and can a browser draw it. Both are answered. Each new round makes it prettier, and most of that work has to be carried into the real app before it counts.
- The simulation is in better shape. Its systems are tested and will run unchanged inside the game.

**What I recommend:**

1. Freeze the style test after tonight's rounds. New visual ideas go into the art guide, not the test page.
2. Build milestones 0 to 2 next, without adding systems: the app, the real grounds, one day running on them. That is the first moment the game can be judged as a game.
3. Keep a "later" list for new ideas, and add to the simulation only what a playtest shows is missing.
