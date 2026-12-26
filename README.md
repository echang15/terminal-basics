# Terminal basics

An interactive course that takes someone who has only ever used a tablet from "what is a terminal?" to being ready for the AWS CLI, Claude Code and other command-line tools.

There are 22 lessons, each in two versions: **Linux / Mac (bash)** and **Windows (PowerShell)**. Every lesson has four steps:

1. **Learn**: swipeable concept cards
2. **Watch**: a demo that types itself, with a note for each line
3. **Practice**: a simulated terminal that checks each task and offers hints
4. **Check**: a short quiz, a recap, and something to try on a real computer

There is also a cheat sheet and a free-play playground.

## Run it

Open `index.html` in a browser. There is no build step, server or account. Any static host works too. Progress is saved in the learner's browser only.

## GitHub Pages

The site is served straight from the repository root. In **Settings > Pages**, set Source to **Deploy from a branch**, pick the default branch and **/ (root)**, then Save. It appears at https://echang15.github.io/terminal-basics/ and updates on every push to that branch. The empty `.nojekyll` file tells GitHub to serve the files as they are.

## How it fits together

| File | What it does |
| --- | --- |
| `js/lessons-1.js`, `js/lessons-2.js` | All course content and the cheat sheet. Start here to edit or add lessons |
| `js/shell.js` | In-memory file system and command parser, shared by both shells |
| `js/bash.js`, `js/powershell.js` | The two practice shells and their beginner tips |
| `js/tools.js` | Stand-ins for git, aws, claude, node and npm (no network, canned replies) |
| `js/terminal.js` | The on-screen terminal window |
| `js/app.js`, `css/style.css` | Pages, progress and looks |

Text wrapped as `B(linux, windows)` shows a different version on each track. Each practice task has `do` (instruction), `hint`, `sol` (a working answer) and `ok` (the check).

## Test

```bash
node --test tests/course.test.js
```

This plays every demo and every practice solution on both systems, and confirms that no task passes before it has been attempted.
