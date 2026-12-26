# Publishing Super Edu to GitHub Pages

Free, permanent hosting with no server to maintain. Allow about twenty minutes the first time.

## Before you start

You need a GitHub account. On the **free** plan, GitHub Pages works with **public** repositories
only; private repositories need a paid plan. That is fine here, because nothing in this project is
secret: there are no passwords, no API keys and no student data in the files.

## Step 1 — Repository

The public repository is `superedu2024/super-edu-jamb-mastery`.

## Step 2 — Upload the files, with the folders intact

This is the step that most often goes wrong. The application loads `css/styles.css`,
`js/app.js` and `data/biology.json` by relative path. If the folders are flattened, nothing loads
and the page sits on "Loading the question bank…".

The site files are uploaded at the repository root. Check that `css/`, `js/`, `data/` and `assets/`
are folders beside `index.html`.

## Step 3 — Switch Pages on

1. In the repository, open **Settings**.
2. **Pages** in the left sidebar.
3. Under **Source**, choose **Deploy from a branch**.
4. Branch: **main**, folder: **/ (root)**. Click **Save**.
5. Wait about a minute and refresh. GitHub shows the address, which will be
   <https://superedu2024.github.io/super-edu-jamb-mastery/>.

## Step 4 — Test it properly before sharing

Open the address on a phone, not only on a computer. Work through this list:

- [ ] The home page loads and shows the question counts.
- [ ] The menu button opens the navigation on a phone.
- [ ] **Subjects → Biology → Practise** starts a session.
- [ ] Choosing an option highlights it; **Check answer** shows the explanation.
- [ ] The correct answer is marked green, a wrong choice red.
- [ ] **Subjects → Chemistry → CBT exam** begins a timed paper.
- [ ] The timer counts down.
- [ ] Previous, Next and the numbered palette all move between questions.
- [ ] Flagging a question turns its palette square gold.
- [ ] **Clear answer** empties the selection.
- [ ] No correct answers are visible anywhere before submission.
- [ ] **Submit** asks for confirmation and warns about unanswered questions.
- [ ] The report shows the score, the topic breakdown and the answer review.
- [ ] **My Progress** shows the examination you just sat.
- [ ] Reload the page: your progress is still there.
- [ ] **Syllabus & Notes** opens, topics expand, notes are readable.
- [ ] Marking a topic as covered updates the counter.

## Step 5 — Offline and installation

Visit the site once while online. After that:

- On Android Chrome: **menu → Add to Home screen**.
- On iPhone Safari: **Share → Add to Home Screen**.

It then opens like an app and works without a connection.

## Updating the site later

Edit the files and push again. GitHub Pages rebuilds within a minute or two.

The service worker is deliberately **network-first** for pages, scripts and question data, so a
student who is online always receives the newest version. If you make a large change and want to
be certain every device refreshes, open `sw.js` and change:

```js
const CACHE_VERSION = 'super-edu-v1';   // bump to 'super-edu-v2'
```

That discards the old cache on every device at the next visit.

## Using your own domain

In **Settings → Pages → Custom domain**, enter your domain and follow GitHub's DNS instructions.
Leave **Enforce HTTPS** ticked. Nothing in the application needs changing: every path is relative.

## If something goes wrong

| What you see | What it means |
|---|---|
| Stuck on "Loading the question bank…" | The `data` folder did not upload, or the folder structure was flattened. Check the repository listing. |
| Page loads but has no styling | The `css` folder is missing or misnamed. |
| 404 at the Pages address | Pages is not switched on yet, or the branch and folder are wrong. Give it two minutes after saving. |
| Changes do not appear | Hard-refresh (Ctrl+Shift+R, or long-press reload on a phone). If it persists, bump `CACHE_VERSION` in `sw.js`. |
| Works on your computer, not on a phone | Usually an old cached version. Clear the site data on the phone and revisit. |
| A student lost their progress | Progress lives in one browser on one device. Clearing browsing data erases it. Encourage students to use *Download my progress*. |

## What this setup cannot do

Being honest about the limits, so you are not surprised later:

- **No central record.** You cannot see your students' scores; the data never leaves their devices.
  A platform that collects results needs a server and a database, which is not free.
- **No accounts.** Anyone with the link can use it, and nobody can log in to resume on a second
  device unless they move their progress file themselves.
- **No bulk reporting.** There is no class leaderboard or teacher dashboard.

For a school that needs those, the question bank and notes here would carry across to a
server-backed version unchanged — they are plain JSON.
