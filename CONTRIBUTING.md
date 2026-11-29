# Contributing to Card Games

Thank you for helping. This guide says how to run the games, how to make a new one, and how a change goes from an idea
to the application. The rules every game follows are in [CLAUDE.md](CLAUDE.md); the layout of the code is in
[README.md](README.md#structure).

## Install and run

Requires Node.js 22 and [pnpm](https://pnpm.io/) (the version is pinned in `package.json`).

```sh
pnpm install
pnpm dev                                   # the application, on http://localhost:5173
pnpm test                                  # every unit test
pnpm lint                                  # ESLint, with the rules of the workspace
pnpm build                                 # type check and production build
pnpm test:e2e                              # end-to-end tests (first: pnpm exec playwright install chromium)
```

To work on one game only:

```sh
pnpm --filter @cardgames/spider test       # its unit tests
pnpm --filter @cardgames/spider lint
pnpm dev                                   # then open http://localhost:5173/?game=spider
```

`/?game=<id>` opens a game directly, during development only, even one not listed on the home page yet.

## Make a new game

```sh
pnpm new-game crapette "Russian Bank" "Crapette"     # <id in camelCase> "<English name>" "<French name>"
pnpm install
pnpm dev                                             # then open http://localhost:5173/?game=crapette
```

The script copies `templates/game/` to `games/<id>/` (here `games/crapette/`) and wires it into the application, which
does not list it yet (`available: false` in `src/definition.ts`). The template is a small game that works from start to
end: the setup screen, a table with animated cards, a status line and actions, the save after each move, Resume, the
end message, and its tests. Replace its rules and its table step by step, keeping the tests green; the `README.md` of
the new game says what each file is for.

A game:

- keeps its rules pure in `src/domain/` (`applyMove(game, move)`, a move is plain data);
- uses only `packages/game-api`, `packages/cards` and `packages/table-kit`, never another game;
- shows its cards with the shared card components, its texts in English and French ("tu" in French);
- is listed (`available: true`) once it can be played from start to end, with its rules in both languages and an
  end-to-end test in `e2e/`.

ESLint checks the boundaries (see "Rules of the workspace" in the README). CLAUDE.md lists everything a game must do.

## From an idea to the application

1. **An issue first.** Every change starts from a GitHub issue, in English, made with one of the forms:
   - *Bug*: the steps, what was expected, what happened;
   - *Improvement*: a story, "As a …, I want to …, in order to …";
   - *New game*: its rules and its players;
   - *Refactor* (for developers): the problem, the benefit, the difficulty.

   The issue is linked as a sub-issue to its parent feature (a game, the home screen, navigation, code quality…).
2. **A branch and a pull request** that says `Resolves #<issue>`. One commit per story is welcome.
3. **A version label.** Every pull request carries one label, which a check requires: `minor` for a change players can
   see (a new game, a new option, a visible fix), `patch` for a change they cannot see. At the merge, the "Version"
   workflow raises the version in the root `package.json` and tags it; a pull request never changes the version itself.
   Open the pull request as a draft, add the label, then mark it ready.
4. **CI** runs the lint and the unit tests of the packages the pull request changes and of those that depend on them,
   then the type check, the build and the end-to-end tests (everything when the pull request changes something outside
   the packages).
5. **Review.** `.github/CODEOWNERS` asks the owners of the changed game or package. A pull request is merged with
   *Rebase* or *Squash*, once CI is green and the review is done.

## Working with Claude

`CLAUDE.md` at the root holds the rules common to every game; each package has a short `CLAUDE.md` and `README.md` of
its own. Claude Code reads them when it works in that folder.
