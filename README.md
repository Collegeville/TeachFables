# TeachFables

A daily puzzle for children, about ages 5 to 12, and younger with a grown-up reading along. A friendly robot wants to learn, and the child is the teacher: give it clear directions, teach it with good examples, ask good questions, and find patterns. It is one of three Young Learners games in the Fables family, built on [FablesCore](https://github.com/Collegeville/FablesCore).

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play TeachFables](https://collegeville.github.io/TeachFables/).

## Status: live

TeachFables went live with its first daily puzzle on 2026-12-10. As of 2026-12-30 it has 60 days of daily puzzles (**through 2027-02-07**, each at both levels) and 100 Unlimited puzzles: edition 1, 28 days through 2027-01-06, and edition 2, 32 more. When the daily puzzles run out, FablesCore replays the collection until new weeks are added.

## How it plays

Each day has a round of three puzzles of one kind; Sunday has one of each of the five. Monday to Thursday are the four main kinds in order, and Friday and Saturday repeat two of them, rotating weekly. Unlimited has more of every kind.

1. **Say it clearly.** Tap arrows to walk the robot to the star past the rocks, then tap **Go**. Big kid: in the fewest steps.
2. **Teach the robot.** Pick the set of example pictures that teaches the robot a word. It learns what every example shares, then sorts new pictures, and the game shows its mistakes.
3. **Ask a good question.** The robot is thinking of one picture; pick the yes-or-no question that helps most (Big kid: the two that always find it).
4. **What's the rule?** Tap what comes next in a row of shapes, dots or numbers.
5. **Break it into steps** (Sundays and Unlimited). Tap the cards for an everyday job in order.

There are two levels, **Early reader** (about 5 to 7) and **Big kid** (about 8 to 12), and every daily puzzle is built at both. Buttons are big and tap-only, and the browser's own voice can read everything aloud. A wrong answer gets "Let's look again" and one more try. Every puzzle played earns a star, right or wrong (FablesCore's `effort: true`): no timers, no streaks to lose, and no score shown to the child. [For grown-ups](https://collegeville.github.io/TeachFables/grown-ups.html) explains what each kind teaches.

The robots, read-aloud, welcome and big buttons are FablesCore's shared kids kit (`fables-core/kids/`), the same code as CatchFables and FairFables. Screenshots are in [docs/screenshots](docs/screenshots).

## How the puzzles are made and checked

`node tools/build-bank.js` writes `puzzles/bank.js` and `review.html`, a page with every puzzle at both levels, its pictures, the answer and the explanation. Nothing is typed in by hand, and every answer is worked out again by a separate checker before the bank is written:

- **Paths:** the shortest way is found by a breadth-first search, and the checker confirms by trying every shorter list of arrows that none reaches the star.
- **Teaching:** a tiny learner keeps what every example shares; exactly one set must sort every new picture right.
- **Questions:** each choice is scored by how many pictures could be left after the answer; exactly one is best.
- **Rules:** every rule in the library that fits the row must give the same next item.
- **Steps:** each step needs the one before, and exactly one order must work.

The pictures and their features (what a thing is, its group, color, legs, whether it is round or can fly) are in `art/pictures.js`. Prompts are at most 20 words for Early reader and 35 for Big kid.

## Publishing

`.github/workflows/publish.yml` runs just after midnight US Central every day, on every push to `main`, and on demand. It runs the tests, builds `dist/` with `tools/build-site.js`, and deploys to GitHub Pages. Only daily puzzles through today are published. `test/fixtures/bank-v1.json` pins the first edition, so later editions can never change a published puzzle. To add weeks, add an edition after the last one (like `EDITION_2` in `tools/build-bank.js`), and pin the bank as it was in a new fixture.

## FablesCore

The `fables-core` folder is a copy of FablesCore (see `fables-core/VERSION`). The **Update FablesCore** workflow checks weekly for a newer release and opens a pull request with it.

## One-time settings (on the GitHub website)

1. **Settings > Pages > Source:** choose **GitHub Actions**.
2. **Settings > Actions > General > Workflow permissions:** tick **Allow GitHub Actions to create and approve pull requests**.

## Tests

`npm test` rebuilds the bank and checks it matches; that every answer passes the checker; that every path has a way through and its shortest length is right; that every Teach puzzle has exactly one set that sorts right; that every question and rule puzzle has exactly one answer; that every job has exactly one order; the word limits; that the game gives stars for playing; that nothing is loaded from other sites; and the published-site build.

## Privacy

Nothing is sent anywhere. Progress stays in the browser on the device. Each child picks a picture to play as (FablesCore's players, shared by the Young Learners games); the list of players, with an optional nickname a grown-up can add, stays on the device too. No accounts, ads, trackers, or fonts from other sites, and the game never uses a microphone or camera. The one recording slot, `audio/intro.m4a`, is for Michael's own voice.

## License

Code is under the [MIT License](LICENSE). Documents, written content, images (including the robots and pictures), audio, and video are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT). © 2026 Michael A. Heroux.

## Image policy

No photos or likenesses of any real person, living or dead, appear in this repo or on anything built from it. Every picture, including the robots, is an original drawing created together with Claude, so Michael A. Heroux owns them and they are licensed CC BY 4.0. Any exception needs Michael's explicit approval for that specific case. Future contributors, including AI coding sessions, must follow this policy.
