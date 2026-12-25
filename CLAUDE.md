# Guidelines for Claude

A cozy cat cafe game: plain HTML, CSS and JavaScript with no build step, served by GitHub Pages
at https://apexplay.github.io/cat-cafe/.

## Finding your way around

- `js/sim.js` rules, `js/main.js` game loop, input and HUD, `js/art.js` room, `js/props.js`
  furniture, drinks and bubbles, `js/people.js` guests and staff, `js/cats.js` cats, `js/actors.js`
  walking in and out, `js/fx.js` effects, `js/icons.js` icons, `js/ink.js` palette and sprite cache,
  `js/audio.js` sound, `css/style.css` styles, `tests/sim.test.js` checks. `DESIGN.md` has the look.
- `js/main.js`, `js/art.js`, `js/people.js` and `js/cats.js` are large. Find with `grep -n`, then read
  120 lines or fewer.
- Run independent commands in one message. For changes use `git diff --stat`, then `git diff -- <file>`.
- `npm start` serves the game at http://localhost:8080.

## Git workflow

- Bigger features: a `git worktree` on a branch off `main`, then merge, push and remove it.
  Small tweaks can go straight on `main`.
- When the work is committed and `npm test` passes, push `main` without asking.
- Then wait until the live site serves the change, and report what was pushed.
- When `css/` or `js/` changes, bump the `?v=` numbers in `index.html`. The home screen shows the
  `main.js` number as the game's version. The other modules get their `?v=` from the import map in
  `index.html`; bump the map and `main.js` together.

## Testing

- Run `npm test` before committing.
- `js/sim.js` stays deterministic and browser-free: seeded random only, no clock, no page access.
- Do only the required or urgent testing, and say what was skipped.
- Speed matters: after changing drawing, the HUD or the rules, check frame times in a busy cafe
  before publishing.
- Never leave a test browser or server running. Close what you started, and never touch another
  session's. If `../settlers-game` exists, start headless browsers and servers through `launch()`
  in `../settlers-game/.claude/skills/headless.mjs`, which closes everything when the run ends.
- Delete transcripts of any throwaway `claude -p` test sessions you started.

## Cost and quality

- Aim for the best quality at the lowest usage and cost. Keep replies short.
- Model routing: Opus only for design, Sonnet for implementing, coding, testing and merging,
  Haiku for lookups. Always set `model` when starting a subagent. Start one only when it is
  cheaper or faster than doing the work in the main session.
- Split independent tasks across subagents, each in its own worktree.
- Make a project skill in `.claude/skills/` when a task keeps repeating.

## Design

- Keep the hand-drawn storybook look. Avoid shapes that read as flat squares.
- Explain how the game works inside the game, so players need no outside help.

## Progress

- Keep the private "Build dashboard" artifact current on its Cat Cafe tab (find it with
  `list_artifacts`). Each task is a document in its `tasks` collection with `project: "cat-cafe"`,
  an id starting `cc-`, and `group` (`now`, `wait` or `live`), `name`, `state` (`DESIGN NEXT`,
  `DESIGNING`, `DESIGNED`, `BUILDING`, `TESTING`, `RELEASING` or `LIVE`), `note`, `order`,
  `updated` (milliseconds), and optionally `details` (a list of strings), `steps` (a list of
  `'done'`, `'now'` or `'todo'`) and `model`. A finish estimate is the document
  `eta-cat-cafe`: `{project: "cat-cafe", group: "eta", at: <milliseconds>}`.
- Show a % complete only on in-progress steps, never on done or pending ones.
- While agents are building, check them every 3 minutes and update the dashboard.
- When asked how it is going, answer with what is done, what is in progress and a time estimate.
