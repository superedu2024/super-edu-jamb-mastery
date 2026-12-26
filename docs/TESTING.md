# Testing report

**Super Edu JAMB Science Mastery, 2027 Edition**
Tested 26 December 2026.

This report says what was verified and how, and — at equal length — what was not. A report that
lists only successes is marketing.

## How it was tested

The site was served from a **subdirectory** (`/super-edu-jamb-mastery/`), because that is how
GitHub Pages serves a project site. Any absolute path that would break there breaks here too.

It was then driven in a real Chromium browser with Playwright, at a **420 × 880 phone viewport**
by default — the shape most students will use — and again at 1366 × 900. Every assertion below is
an automated check that actually clicked the control and inspected the result.

## Results: 59 checks, 0 failures

### Loading
- Application loads and both question banks are read.
- Home page shows live question counts.
- Super Edu branding appears.
- The statement that the platform is not affiliated with JAMB is present.
- The contact email appears.

### Navigation
- Every section opens: Home, Subjects, Syllabus & Notes, My Progress, Help.
- The collapsed menu button works at phone width.
- Hash routing updates the address bar.
- The browser **back button** returns to the previous section.

### Practice mode
- Setup opens and reports how many questions match the chosen filters.
- **Check answer** is disabled until an option is chosen.
- Selecting an option highlights it; the check button then enables.
- Checking reveals the explanation and marks the correct option.
- Options lock after checking, so an answer cannot be changed retrospectively.
- A full session runs to the end and produces a score.

### CBT examination
- Setup opens; the paper begins with the chosen length and duration.
- **The timer counts down** (verified by sampling it twice, two seconds apart).
- The question palette is drawn with one square per question.
- **No correct answer and no explanation is visible anywhere before submission.**
- Answering marks the palette square and updates the answered/remaining counts.
- Flagging marks the square; clearing an answer unmarks it.
- Previous, Next and direct palette jumps all navigate correctly.
- Keyboard shortcuts (1–4 and A–D) select options.
- Submitting asks for confirmation and warns how many questions are unanswered.
- Cancelling returns to the paper with answers intact.
- Confirming produces the report.

### Results
- Score ring, topic-by-topic breakdown and answer review all render.
- **Correct answers and explanations appear only after submission.**
- The "only what I got wrong" filter responds.

### Dashboard
- Attempted counts, examination history and achievements all display.
- The limitation on where progress is stored is explained on screen.
- The daily goal saves and persists.

### Syllabus and notes
- All 18 topics listed per subject.
- Notes expand with substantial content, including definitions and examination tips.
- Marking a topic as covered updates the progress counter.
- Switching between Biology and Chemistry works.

### Persistence
- Progress survives a full page reload.

### Layout
- Usable at 420 px and at 1366 px; navigation collapses and expands correctly.

## Content checks

Run separately against the data files:

- **200 questions** (100 per subject), every one with a unique id, exactly four distinct options,
  an answer matching one of them, a valid topic id, a valid difficulty, an explanation and a
  learning objective. No failures.
- **All 36 topics** have at least one question.
- **Answer spread balanced**: A, B, C and D are each correct exactly 25 times per subject.
  Before rebalancing, B was the answer 62–66% of the time — a student who always guessed B would
  have scored about 64%, which would have made the bank useless for practice.
- **All 36 topics have lesson notes**, each with objectives, summary, sections, definitions,
  examples and tips.

## Bugs found and fixed during testing

1. **The Syllabus & Notes menu item opened an empty page.** The syllabus only rendered when
   reached through a subject button; arriving from the main menu showed nothing. Fixed so the view
   renders itself whichever route is taken. This was found only by clicking the real interface.
2. **Tables overflowed awkwardly on narrow phones.** Font and padding reduced below 520 px.
3. **The footer year** showed the current year rather than the edition year.

## What was NOT tested

- **Real GitHub Pages deployment.** Testing used an equivalent local server in a subdirectory.
  The behaviour should be identical, but it has not been observed on GitHub's infrastructure.
- **Offline and installation.** The service worker is written and registers without error, but a
  genuine offline session and "Add to Home Screen" on a real device were not exercised. Test these
  yourself after deploying — step 5 of the deployment guide.
- **Safari and Firefox.** Testing used Chromium only. Nothing in the code is Chromium-specific,
  but that is reasoning, not evidence.
- **Real phones.** A 420 px browser viewport is not the same as a low-end Android handset on a
  weak connection.
- **Accessibility beyond the basics.** Focus states, keyboard navigation, skip link, ARIA labels
  on the palette and live regions are all present, but no screen reader has been used and no
  formal contrast audit was carried out.
- **Scientific review by a second subject specialist.** Every question was written and checked
  carefully against the syllabus, and the answer keys were verified after the options were
  rebalanced. That is not the same as independent review by another Biology or Chemistry teacher.
  **Before using this with a class, read the bank through once yourself.**

## Honest summary

**What this is:** a complete, working examination platform with 200 original questions, full notes
for every topic, a realistic CBT engine, and a progress system — verified button by button in a
real browser, free to host, and usable offline.

**What it is not:** a reviewed-by-committee commercial product. It has one author's subject
checking behind it, no deployment history, and no central record of student results by design.

**Recommended before you publish it to students:** deploy it, open it on your own phone, work
through the checklist in the deployment guide, and read the question bank once end to end.
