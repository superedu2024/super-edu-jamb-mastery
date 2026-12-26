# Super Edu JAMB Science Mastery — 2027 Edition

**Learn. Practise. Test. Master.**

A free, offline-capable JAMB UTME **Biology and Chemistry** preparation platform. Topic notes,
practice questions with worked explanations, and realistic timed CBT examinations with a full
performance breakdown.

Built as a pure static site — HTML, CSS and vanilla JavaScript — so it runs on **GitHub Pages at
no cost**, with no server, no database, no login and no paid services of any kind.

> **Super Edu is an independent educational platform.** It is not affiliated with, approved by or
> endorsed by the Joint Admissions and Matriculation Board (JAMB). Every question here was written
> for Super Edu; none is reproduced from a past examination paper. Topic structure follows the
> published UTME syllabus — always confirm current requirements through JAMB's own official
> channels.

---

## What is in it

| | |
|---|---|
| Subjects | Biology and Chemistry |
| Questions | **200** original questions (100 per subject), each with four options, a verified answer, an explanation and a learning objective |
| Topics | **36** (18 per subject), covering the full UTME syllabus structure |
| Lesson notes | Every topic has objectives, a summary, several sections, key definitions, examples and examination tips — about **6,400 words** in total |
| Modes | Topic practice with instant feedback, and timed CBT examinations |
| Progress | Dashboard, per-topic analysis, examination history, study streaks, daily goals, 10 achievements |
| Offline | Installable PWA; works offline after the first visit |
| Cost | Free to host, free to use |

**Answer spread is balanced**: the correct answer is A, B, C and D exactly 25 times each in both
banks, so a student who always guesses the same letter scores 25%, not 60%.

## Try it locally

GitHub Pages serves from a subdirectory, and `fetch` does not work from `file://`, so use a tiny
local server rather than double-clicking `index.html`:

```bash
cd super-edu-jamb-mastery
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Publishing to GitHub Pages

1. The site files are already uploaded to the public repository
   `superedu2024/super-edu-jamb-mastery`, with their folders intact.
2. In **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/(root)`.
3. Wait a minute, then open <https://superedu2024.github.io/super-edu-jamb-mastery/>.

Full walkthrough, including a testing checklist: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Project structure

```
super-edu-jamb-mastery/
├── index.html              the whole interface: every screen is a section in this one file
├── manifest.json           PWA metadata, so the site can be installed
├── sw.js                   service worker: offline support, network-first so updates arrive
├── .nojekyll               stops GitHub Pages running Jekyll over the files
├── assets/
│   ├── logo.png            Super Edu logo
│   └── icons/              192px and 512px app icons
├── css/
│   └── styles.css          design system and all styling
├── js/
│   ├── storage.js          localStorage: progress, exams, streaks, import and export
│   ├── ui.js               shared helpers: escaping, dialogs, bars, formatting
│   ├── questions.js        loads and filters the question banks
│   ├── practice.js         practice mode
│   ├── exam.js             the timed CBT engine
│   ├── results.js          score report and answer review
│   ├── dashboard.js        progress dashboard and syllabus explorer
│   └── app.js              routing, start-up, home page
├── data/
│   ├── syllabus.json       topic and subtopic structure for both subjects
│   ├── biology.json        100 Biology questions
│   ├── chemistry.json      100 Chemistry questions
│   ├── notes-biology.json  lesson notes for all 18 Biology topics
│   └── notes-chemistry.json  lesson notes for all 18 Chemistry topics
└── docs/
    ├── DEPLOYMENT.md       step-by-step publishing and a testing checklist
    ├── QUESTION-BANK.md    how to add, edit and validate questions
    └── TESTING.md          what was tested, and what was not
```

## How a student is meant to use it

1. Read the topic in **Syllabus & Notes**.
2. Practise that one topic — answers and explanations appear immediately.
3. Once several topics are covered, sit a timed **CBT examination** over the whole syllabus.
4. Work through the **answer review**. This is where the marks come from.
5. Check **My Progress** for the weakest topics and go back to step 1 for those.

## Where progress is stored

In the browser's `localStorage`, on the student's own device. There is no account and nothing is
transmitted anywhere.

The honest consequence, stated in the app as well as here: **progress does not follow a student to
another phone, computer or browser, and clearing browsing data erases it.** The dashboard therefore
offers *Download my progress* and *Restore from a file* so a record can be kept and moved.

## Adding your own questions

Edit `data/biology.json` or `data/chemistry.json` and add objects in the same shape. Every question
needs `id`, `topic`, `subtopic`, `difficulty`, `question`, four `options`, `answer`, `explanation`
and `objective`. Full instructions, including a validation script you can run before publishing,
are in [`docs/QUESTION-BANK.md`](docs/QUESTION-BANK.md).

The service worker is network-first for data files, so an updated question bank reaches students on
their next online visit rather than being trapped behind a cache.

## Browser support

Any reasonably current browser: Chrome, Edge, Firefox, Safari and Samsung Internet, on phone or
desktop. The app needs JavaScript. Offline support and installation need a browser with service
worker support, which is most of them; where it is absent, everything else still works.

## Contact

**Super Edu** — <superedu2024@gmail.com>

Found a question you believe is wrong? Please say which one and why. Scientific accuracy matters
more than the size of the bank.

---

© 2027 Super Edu. All Rights Reserved.
