# Claude Code Game Studios 1.3.0: security and behavior review

Reviewed 2026-12-27 from the clone at `/home/claude/donchitos/claude-code-game-studios` (commit abc0de7, MIT). Read only. Nothing in the template was run.

## Verdict

Safe with specific hooks and rules turned off. I found no malicious, hidden or obfuscated code, no telemetry, and no hook that reads credentials. Before switching it on, turn off the update check (the one hook that uses the network), remove the Notification hook, fix how the hooks pick their folder, and tighten the grants in `/prototype`, `/setup-engine` and `/smoke-check`, which let any shell command run without a prompt. Also check how you start cloud sessions: hooks and permission rules in the repo's `settings.json` load only when the session starts with that one repo.

## What to change first

| # | Change | Where |
|---|---|---|
| 1 | Set `updates:` then `  check: false` | `project.yaml` |
| 2 | Delete the `Notification` block | `.claude/settings.json:255` |
| 3 | Make hooks use `CLAUDE_PROJECT_DIR` before the current folder | line 24 of the hooks (line 23 in `log-instructions.sh`, line 6 in `validate-read.sh`) |
| 4 | Remove `test-run.sh web*`, `npm run *`, `npm install --save-exact *`, bare `WebFetch` | `allowed-tools` in the three skills, line 6 of each |
| 5 | Remove the two pytest allow rules and the `get_yaml_key` rule | `.claude/settings.json:14,15,38` |
| 6 | Remove `validate-write.sh`, or accept a warning each time a subagent writes game code | `.claude/settings.json:222` |
| 7 | Delete `.github/CODEOWNERS` and `.github/FUNDING.yml` | both name the template's author |

Change 4 means those skills will ask before those commands. That is the intent.

## Findings

### High

**H1. Three skills pre-approve any shell command.** `/prototype`, `/setup-engine` and `/smoke-check` each pre-approve `Bash(bash .claude/scripts/test-run.sh web*)` (`SKILL.md:6` in each). That script takes `--cmd COMMAND` (`test-run.sh:140,300`) and runs the text with `bash -c` (`test-run.sh:245-251,536`). So `test-run.sh web --cmd "<anything>"` matches the grant. The deny rules look at the outer command, so `rm -rf` inside the quotes would not match them. Nothing in the template uses it this way. The risk is a mistake, or Claude being steered by text it reads. This comes from reading the rule and the script; I did not test the match.

### Medium

**M1. In many cloud sessions none of the hooks or rules load.** Claude Code's settings documentation says a cloud session reads permission rules and hooks from the repo's `.claude/settings.json` only if it started with one repository and none was added since. Sessions with several repositories, and cloud threads in a project, skip them. Skills, agents and `CLAUDE.md` are separate. The bad case is having the skills' grants without the deny rules.

**M2. Hooks run code from whatever folder Claude is in.** The hooks prefer the current folder over the project if it holds `project.yaml` or `.claude/` (for example `session-stop.sh:24-31`). They then load `.claude/hooks/yaml-helper.sh` from there (`session-stop.sh:44-45`, `log-agent.sh:46-47`, `session-start.sh:79`). The hooks documentation says a hook's folder follows Claude's `cd`. If Claude moves into a downloaded repo that has a file at that path, the next Stop or subagent hook runs it with no prompt. The template does this on purpose for nested projects; you don't need it.

**M3. Automatic network call at session start.** `session-start.sh:128-135` calls `update-check.sh`, which starts a background request (`update-check.sh:115-117,132-139`). It is on by default, although the template's own `SECURITY.md` says silent network calls should be opt-in. Details are under Network access.

**M4. `/prototype` and `/setup-engine` pre-approve package installs and project scripts.** `/prototype` has `npm ci`, `npm install --save-exact *` (any package), `npm run *`, `git rm src/*`, `git restore --source *` and `git commit -m *`. `/setup-engine` has `npm ci*`, the pnpm, yarn and bun installs, and build scripts. npm packages can run install scripts. The skill text says to ask in chat first, but that is an instruction to the model, not a stop.

**M5. Most skills remove the write prompt.** 65 of 78 skills pre-approve `Write`, and 44 of those also pre-approve `Edit`. `settings.json:11` sets ask-first mode, but while such a skill's grant lasts, file edits need no prompt. "May I write this?" is then only a chat convention.

**M6. Helper scripts accept paths outside the project, and skills pre-approve them.**
- `md-section.sh *` can rewrite any markdown file with headings, including `CLAUDE.md` (`md-section.sh:84-85,373`). Granted in five skills.
- `page-shot.sh *` deletes and rewrites any output path (`page-shot.sh:116,214`).
- `one-shot-share.sh *` runs `rm -rf` on `<folder>/dist` for any folder with an `index.html` (`one-shot-share.sh:48-53`).

**M7. Standing allow rules wider than you need.** `python -m pytest *` and `py -m pytest *` (`settings.json:14-15`) run Python from the project at any time. A TypeScript game has no use for them. `yaml-helper.sh get_yaml_key *` (`settings.json:38`) prints a value from any YAML file on the machine. `project-coherence.sh *` (`:27`) runs the Godot or Unity program named in `project.yaml`; that code does not run for `engine.name: Web`.

**M8. `/setup-engine` pre-approves `WebFetch` for every site** (`setup-engine/SKILL.md:6`). With file reading allowed too, a bad instruction on a fetched page could try to send project text out in a URL.

**M9. `validate-write.sh` is noisy for your workflow.** It warns on every subagent write outside `production/`, `docs/` and `tests/` (`write-guard.sh:370-385`), so on every Write or Edit a coding subagent makes in `src/`. It never blocks, but the warning reaches Claude and may make agents stop and ask.

**M10. The only commit check that blocks does not cover the template's own web layout.** `validate-commit.sh:518` and `validate-assets.sh:117` check JSON only under `assets/`, `Assets/` or `Content/`, in a `data` folder. The web scaffold keeps its values in `data/config.json`, which does not match. Keep data in `assets/data/`, or widen both patterns.

### Low

| Finding | Where |
|---|---|
| Deny rules are a safety net, not a wall. Not covered: `rm -r dir`, `rm dir -rf`, `find -delete`, `git checkout -- .`, `git restore .`, `git branch -D`, `git push --delete` | `settings.json:46-117` |
| The `.env` deny also blocks `.env.example`. Scripts that open files themselves can still read `.env` | `settings.json:118-119` |
| Some deny patterns are broad and can refuse harmless git commands that contain "push" or "clean" with a later `-f` | `settings.json:45-117` |
| `autonomous` mode tells agents to skip questions and draft review and to write directly. The default is `collaborative` | `effects-map.md:803,834` |
| Some skills "silently append" to the session checkpoint. `/story-done` updates `sprint-status.yaml` without a separate approval | `consistency-check/SKILL.md:346`, `qa-plan/SKILL.md:324`, `team-qa/SKILL.md:383`, `story-done/CONTRACT.md:92` |
| Commit warnings flag any `cost: 5` or `rate = 2` in code. A management game will trip this often | `validate-commit.sh:814` |
| `project-state.sh` prints the git remote URL. If a token is embedded in it, the token enters the conversation | `project-state.sh:275-296` |
| On Windows, `notify.sh` puts message text inside a PowerShell command and escapes only the straight quote. PowerShell also accepts curly quotes, so an odd message could break out. No effect on Linux | `notify.sh:60-79` |
| `one-shot-grow.sh` runs the game's `config.js` through Node's `vm`, which is not a security sandbox | `one-shot-grow.sh:272-292` |
| `CODEOWNERS` names the author for every file, and `FUNDING.yml` adds his sponsor links to your repo | `.github/` |

## Direct answers to your checks

| Check | Found? | Detail |
|---|---|---|
| Network access in hooks | Yes, one | The update check, to `api.github.com` |
| Network access in scripts | Yes, on request | `vendor-three.sh`; npm commands through skills and `test-run.sh` |
| Telemetry or analytics | No | |
| git fetch, ls-remote, gh, pip | Not run by any script | Named only in docs and in text the hooks match |
| Credentials, tokens, SSH keys, `.env` | No code reads them by design | See M7 for a rule that reads any YAML file |
| Reads outside the project | Yes | Listed below |
| Writes outside the project | Yes | Update-check cache in `~/.cache`; temp files; M6 |
| `rm` | Yes | Mostly its own temp files; also `dist/` (share), the old zip (`itch-zip.sh:101`), two migrated config files after a check (`migrate-v1-config.sh:287`) |
| `git reset --hard`, `git clean`, force push, chmod, sudo | No | They appear only in deny rules and text |
| Obfuscated or downloaded-then-run code | No obfuscation | `vendor-three.sh` installs and runs pinned esbuild from npm |
| base64 | One benign use | `references-save.sh:71-75` decodes images you pasted |
| eval | Two in shell, one in the browser test driver | `update-check.sh:61`, `web-detect.sh:188` (both fixed text), `one-shot-driver.js:73` (the game's own string timers) |
| Encoded PowerShell | No | |
| Hidden Unicode or long encoded strings | No | Scanned 794 files |
| Changes Claude Code settings, permissions or hooks | No script does | `dev-story/SKILL.md:299-300` suggests you add a rule to `settings.local.json` yourself |
| Changes `CLAUDE.md` | Yes, one script | `one-shot-grow.sh record` fills in the engine lines (`:444-461`). `/setup-engine` does the same by instruction |
| Tells agents to approve prompts or bypass permissions | No | Closest match is `autonomous` mode above |

**Network access**

| Source | When | Host | What is sent |
|---|---|---|---|
| `update-check.sh` | Session start, at most daily per cache | `api.github.com/repos/Donchitos/Claude-Code-Game-Studios/releases/latest` | A plain GET with no project data. GitHub sees the IP address and the curl or wget user agent |
| `vendor-three.sh` | `/prototype` 3D games | npm registry; `cdn.jsdelivr.net` if Node is missing | Package requests for three 0.186.1 and esbuild 0.28.2 |
| `npm ci`, `npm install` | Skills | npm registry | Package requests |
| `WebSearch`, `WebFetch` | `/brainstorm` (search), `/setup-engine` (both), some agents (search) | Any | Queries and URLs |

A fresh cloud machine has no cache, so expect one request per new machine unless `CI` is set. It was not set in this workspace.

**Reads outside the project**
- `validate-agent-artifact.sh:86-98` reads the subagent's own transcript, first user message only, to find the file it promised to write.
- `references-save.sh:64-68` reads this session's log under `~/.claude/projects` to recover pasted images. Pre-approved in `/prototype`.
- `page-shot.sh:122-155` looks for browsers in `$HOME` and system folders.
- `compat-inventory.sh:319` follows `@~/...` imports in `CLAUDE.md`.

**Environment variables read:** `CLAUDE_PROJECT_DIR`, `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_SESSION_ID`, `CI`, `HOME`, `XDG_CACHE_HOME`, `TMPDIR`, `PAGE_SHOT_*`, `PLAYWRIGHT_BROWSERS_PATH` and Windows folder variables. `/prototype` pre-approves printing `CLAUDE_CODE_EFFORT_LEVEL`. None are secrets.

## settings.json

15 hook commands, 31 allow rules, 130 deny rules, `defaultMode: default` (ask first), a status line command, and `worktree.baseRef: head` (new worktrees start from your current commit).

**Allow rules:** `dir`, pytest (two forms), 21 rules for helper scripts, and 7 for `yaml-helper.sh` lookups. By reading, the helper scripts allowed here do not change project files.

**Deny rules:** variants of `rm -rf`, force push, `git reset --hard` and `git clean -f`; `sudo`; `chmod 777`; reading or editing `.env*`; editing Unreal binary files; and PowerShell versions of the same.

**The prefix** ``echo `# <#` >/dev/null; bash "..."; exit $? #> ; ...`` makes one line work in two shells. In bash, the backticks hold only a comment, so it prints nothing, runs the hook and exits with its code; the rest is a comment. In PowerShell, `<# ... #>` is a block comment that swallows the bash part, so only the text after `#>` runs. At session start that text says hooks are off because Git Bash was not found. It hides nothing. I ran my own harmless copy in `sh` and `bash`; it behaved this way and kept the exit code.

## Hooks

"Blocks" means it can stop a tool call.

| Hook | Runs on | Reads | Writes | Blocks? |
|---|---|---|---|---|
| `session-start.sh` | Session start | git branch and log, config, sprint and bug files, TODO counts, checkpoint | Nothing itself; starts the update check. Its output goes to Claude | No |
| `detect-gaps.sh` | Session start | Folder contents, config | Nothing | No |
| `update-check.sh` | Called by `session-start.sh` | Config, cache | `~/.cache/claude-code-game-studios/latest-release` | No |
| `validate-commit.sh` | Every Bash or PowerShell call; exits early unless it is a commit | Command, staged files | One temp file | **Yes**, on invalid data JSON, or if Python is missing |
| `validate-push.sh` | Every Bash or PowerShell call; exits early otherwise | Command, branch name | Nothing | No, warns |
| `validate-registry.sh` | Every Write or Edit | Two registry files | Temp file | No, warns |
| `validate-write.sh` | Every Write or Edit | File path, new text, config | Temp file | No, warns |
| `validate-read.sh` | Every Read | Path and size | Nothing | **Yes**, whole-file reads over 40 KB in `design/`, `docs/architecture/`, `production/session-state/` |
| `validate-assets.sh` | After Write or Edit | Files in asset folders | Nothing | No, but reports broken JSON to Claude |
| `validate-skill-change.sh` | After Write or Edit | Path | Nothing | No |
| `notify.sh` | Permission or idle notice | The notice text | Nothing | No |
| `pre-compact.sh` | Before compaction | Config | `production/session-logs/compaction-log.txt` | No |
| `session-stop.sh` | After every response, in the background | git log and diff names, checkpoint | `session-log.md`, `session-cost.md` and two hash files in `production/session-logs/` | No |
| `log-agent.sh`, `log-agent-stop.sh` | Subagent start and stop | Agent name, session ID | `production/session-logs/agent-audit.log` | No |
| `validate-agent-artifact.sh` | Subagent stop | Subagent transcript | Nothing | No, warns you |
| `log-instructions.sh` | Not registered, so never runs | Hook input | Would log raw input | No |
| `yaml-helper.sh` | Loaded by the others | `project.yaml`, `project.local.yaml` | A decision log, only if its `log_decision` function is called | No |

No hook rewrites a tool call or auto-approves one. If `validate-commit.sh` crashes or times out, the commit goes ahead, by design.

`statusline.sh` reads the session's status data, config and story files, and prints one line. It writes nothing.

## Scripts (54 files)

Hooks call five of these: `hook-input.sh`, `write-guard.sh`, `read-guard.sh`, `registry.sh` and `bug-stats.sh`. `write-guard.sh` may also list paths from `test-scaffold.sh`. The rest run from skills or by hand. None can block a tool call by itself.

**Read-only, apart from temp files (32):** `adr-dep-graph`, `adr-status`, `agent-check`, `artifact-check`, `asset-scan`, `bug-stats`, `code-markers`, `compat-inventory`, `content-count`, `cut-read`, `debt-register`, `flaky-stats`, `game-read`, `gdd-structure-check`, `hook-input`, `inputs-check`, `plan-math`, `project-coherence`, `project-state`, `read-guard`, `registry`, `review-receipts`, `review-scope`, `skill-lint`, `story-facts`, `story-status`, `web-detect`, `write-guard`, plus `engine-row.awk`, `json-flat.awk`, `yaml-get.awk` and `godot-parse-check.gd`.

**Write files (21):**

| Script | Writes |
|---|---|
| `config-set`, `set-stage` | `project.yaml` or `project.local.yaml`; `production/stage.txt` |
| `migrate-v1-config` | `project.yaml` and a report; `--finalize` deletes two old config files |
| `session-state`, `rotate-session-state` | The checkpoint and its archive |
| `md-section` | The markdown file you name |
| `cut-apply` | Game brief, stories, polish list |
| `test-scaffold`, `web-scaffold` | New project files; never overwrite. `web-scaffold` can append to `.gitignore` |
| `one-shot-new`, `one-shot-tune`, `one-shot-check` | The prototype's folder |
| `one-shot-share` | Replaces `<game>/dist` |
| `one-shot-grow` | Project root files, `.gitignore`, `project.yaml`, `CLAUDE.md`, evidence |
| `one-shot-run`, `page-shot` | A screenshot; run headless Chrome |
| `door-in` | Copies a game in; adds lines to `.gitattributes` and `.git/info/attributes` |
| `references-save` | `references/` |
| `vendor-three` | `<game>/vendor/` and the provenance file |
| `itch-zip` | A zip file |
| `test-run` | Log files; runs the test command |

**Browser code (1):** `one-shot-driver.js` is added to a temp copy of the game for testing. It makes no network calls.

**Templates:** the web scaffold, starters and tweak panel are ordinary game code with no network calls. The four lockfiles use only `registry.npmjs.org`, each package has an integrity hash, and the only package marked with an install script is `fsevents` (macOS only).

## Skills (78 folders)

**Commands that run when a skill loads:** 73 lines in 68 skills. 68 of them run `yaml-helper.sh resolve_config`. The others are `story-status.sh` (`/sprint-status`, `/next-step`), `ls production/sprints/` (`/sprint-plan`), and `git log` plus `git tag --list` (`/write-changelog`). All only read the project.

Most skills otherwise pre-approve only file tools, `Agent`, questions and read-only helpers. These go further:

| Skill | Pre-approves beyond reading project files |
|---|---|
| `/prototype` | Any command through `test-run.sh`; npm installs and scripts; git add, commit, tag, rm, restore, init; browser runs; reading the session log |
| `/setup-engine` | Any command through `test-run.sh`; package installs and builds; `WebFetch`, `WebSearch` |
| `/smoke-check` | Any command through `test-run.sh`; `npm test`; `npm run smoke`; Godot |
| `/dev-story` | `godot *`; npm smoke and build; `md-section.sh *`; browser runs |
| `/story-done` | `git add -- *`, `git commit -m *`; `md-section.sh *` |
| `/cut` | `git add design/*`, `git commit -m *`; npm smoke; Godot; browser runs |
| `/start`, `/project-settings`, `/gate-check` | Changing `project.yaml` through `config-set.sh` or `set-stage.sh` |
| `/create-epics`, `/create-control-manifest`, `/propagate-design-change` | `md-section.sh *` |
| `/asset-audit` | `stat`, `file`, `od`, `wc`, `du` on any path |
| `/design-review` | `grep -n -i -E *` on any path |
| `/test-setup` | `test-scaffold.sh web*`, which creates a CI workflow file |
| `/brainstorm` | `WebSearch` |

Grants last until your next message after the skill's turn, per the skills documentation. They add permission; they do not restrict other tools.

## Repository files

| File | Note |
|---|---|
| `.github/` | No workflows. Issue and PR templates, `CODEOWNERS`, `FUNDING.yml` |
| `.gitattributes` | Line endings only |
| `.worktreeinclude` | Copies `project.local.yaml`, `CLAUDE.local.md` and `settings.local.json` into worktrees. Never list secrets here |
| `project.yaml` | Version and comments only; no engine set |
| `CLAUDE.md` | Ask before writing, no commits without your instruction. No bypass instructions |
| `SECURITY.md` | Reporting policy; see M3 |

## Linux cloud session: what misfires

| Item | What happens | Suggestion |
|---|---|---|
| `notify.sh` | No PowerShell here, so nothing is shown | Remove |
| Update check | Runs again on each fresh machine | Turn off |
| Checkpoint and session logs | Gitignored, so lost when the cloud machine is replaced. The "recover from last session" feature will not carry over | Commit your own notes file |
| `validate-write.sh` | Warns on normal subagent coding | Remove or accept |
| `validate-commit.sh` | JSON check skips `data/`; many false "hardcoded value" warnings | Keep; widen the pattern |
| `validate-read.sh` | Works. One of your research files is about 48 KB and would be refused whole if moved into `design/` | Keep; raise `features.read_guard_kb` if it annoys |
| `detect-gaps.sh` | Says "NEW PROJECT, run /start" until an engine, brief or source exists | Set `engine.name: Web` |
| `statusline.sh` | Built for a terminal | Harmless |

Python, jq, Node 22, curl and Chrome are present in this workspace, so the helpers and browser checks have what they need.

## Performance

Estimated from timing my own equivalent commands here (shell start about 5 ms, Python start about 12 ms), not the hooks themselves.

| Event | Cost |
|---|---|
| Every Bash call | 2 hooks, roughly 10 ms total when they exit early |
| Every Read | 1 hook, roughly 5 ms |
| Every Write or Edit | 4 hooks, roughly 20 ms; more for subagents |
| A git commit | Several Python starts, likely 100 to 300 ms |
| Session start | Many small processes, likely under a second on a small project |

This is light on Linux. The template's own notes describe much slower process starts on Windows.

## Agents (49) and model suggestions

**inherit (30).** These use whatever model your session runs, so on your top model every one of them costs top-model usage. The last column is my suggestion.

| Agent | Role | Suggest |
|---|---|---|
| gameplay-programmer | Builds mechanics | opus |
| engine-programmer | Core systems, rendering, performance code | opus |
| ui-programmer | Menus, HUD, screens | opus |
| ai-programmer | Visitor and NPC behavior | opus |
| network-programmer | Multiplayer | opus |
| game-designer | Core loops and rules | opus |
| systems-designer | Formulas and interactions | opus |
| economy-designer | Resource balance | opus |
| performance-analyst | Profiling and bottlenecks | opus |
| qa-lead | Test strategy and quality gates | opus |
| security-engineer | Security review | opus |
| qa-tester | Test cases and bug reports | sonnet |
| tools-programmer | Internal tools | sonnet |
| technical-artist | Shaders and art pipeline | sonnet |
| accessibility-specialist | Accessibility checks | sonnet |
| analytics-engineer | Event tracking design | sonnet |
| art-director | Visual style | sonnet |
| audio-director | Sound direction | sonnet |
| sound-designer | Sound effect specs | sonnet |
| level-designer | Layouts and pacing | sonnet |
| ux-designer | User flows | sonnet |
| narrative-director | Story structure | sonnet |
| world-builder | Lore | sonnet |
| writer | In-game text | sonnet |
| live-ops-designer | Seasonal content | sonnet |
| localization-lead | Translation setup | sonnet |
| release-manager | Release checklists | sonnet |
| godot-specialist | Godot advice (not needed for web) | sonnet |
| unity-specialist | Unity advice (not needed for web) | sonnet |
| unreal-specialist | Unreal advice (not needed for web) | sonnet |

**opus (3).** `creative-director` (vision), `producer` (planning and scope), `technical-director` (architecture). These oversee, so you could set them to `inherit` to use your top model.

**sonnet (16).** `lead-programmer` (code architecture and review), `prototyper` (throwaway builds in a separate worktree), `devops-engineer` (builds and CI), `community-manager` (player communication), and 12 engine sub-specialists you won't need for web:
- Godot: `godot-csharp-specialist` (C#), `godot-gdextension-specialist` (native code), `godot-gdscript-specialist` (GDScript), `godot-shader-specialist` (shaders)
- Unreal: `ue-blueprint-specialist` (Blueprints), `ue-gas-specialist` (abilities), `ue-replication-specialist` (networking), `ue-umg-specialist` (UI)
- Unity: `unity-addressables-specialist` (asset loading), `unity-dots-specialist` (data-oriented code), `unity-shader-specialist` (shaders), `unity-ui-specialist` (UI)

Suggestion: move `lead-programmer` to opus. It does code review, and on web projects the template sends engine work to it.

No agent is purely mechanical, so I would not set any to haiku. Choose haiku per task for bulk jobs.

Skills also carry a `model:` line: 68 sonnet, 6 haiku, 3 opus, and `/prototype` has none. `/dev-story` and `/code-review` are sonnet. Change both to opus if you want building and review there.

## What I verified and what I could not

**Verified by reading:** all of `settings.json`, every hook, the status line, the working code of the 54 scripts, the web starter code, the frontmatter and load-time commands of all 78 skills, all 49 agents' frontmatter, and the repository files you named. For a few long report-only scripts I read the start and the main logic, then searched the rest for commands, file writes and network use.

**Searched, not read line by line:** the full instruction text of the skills, agents, rules, genre sheets and docs (about 670 markdown files). I searched it for shell commands, network use, credential words and bypass language.

**From Claude Code's documentation, not tested:** how grants, trust, hook folders and cloud settings behave.

**Could not determine:**
- Whether your GitHub copy matches this clone. The local `state-fair-tycoon` folder holds only `mockups` and `sim`.
- Whether your sessions will load the repo's `settings.json` (M1). To check, start one, ask for a harmless subagent, and see if `production/session-logs/agent-audit.log` appears.
- Whether notification hooks fire in cloud sessions.
- Real hook timings, since running them was off limits.
- Whether the pinned npm versions have known vulnerabilities. Run `npm audit` after installing.
