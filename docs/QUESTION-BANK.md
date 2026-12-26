# Maintaining the question bank

All questions live in two files: `data/biology.json` and `data/chemistry.json`. They are plain
JSON, so you need no tools beyond a text editor.

## The shape of a question

```json
{
  "id": "BIO-101",
  "topic": "bio-02",
  "subtopic": "Cell organelles",
  "difficulty": "medium",
  "question": "The organelle responsible for photosynthesis in a plant cell is the",
  "options": {
    "A": "mitochondrion",
    "B": "chloroplast",
    "C": "ribosome",
    "D": "nucleus"
  },
  "answer": "B",
  "explanation": "Chloroplasts contain chlorophyll, which absorbs light energy for the synthesis of glucose from carbon dioxide and water.",
  "objective": "Relate the structure of cell organelles to their functions."
}
```

Every field is required.

| Field | Rules |
|---|---|
| `id` | Unique across the file. Use `BIO-###` or `CHM-###`. |
| `topic` | A topic id from `data/syllabus.json` — `bio-01` to `bio-18`, `chm-01` to `chm-18`. |
| `subtopic` | Free text; ideally one of the subtopics listed for that topic. |
| `difficulty` | Exactly `easy`, `medium` or `hard`. |
| `question` | The stem. No "Which of the following" if a plainer wording will do. |
| `options` | Exactly four keys: A, B, C, D. All four must differ. |
| `answer` | One of A, B, C, D. |
| `explanation` | Why the answer is right — and, where useful, why the tempting wrong one is wrong. |
| `objective` | What the student should be able to do. Shown after answering. |

## Writing good questions

- **One defensible answer.** If a knowledgeable teacher could argue for two options, rewrite it.
- **Plausible distractors.** The three wrong options should be mistakes a real student makes, not
  obvious filler. A question with one serious option teaches nothing.
- **Explain, do not merely assert.** "B is correct" is worthless. Say *why*, in a sentence or two.
- **Keep the options similar in length.** A conspicuously long option is a giveaway.
- **Keep numeric options in ascending order.** It is conventional, and it removes a distraction.
- **Balance the answer letters.** If most answers are B, students notice. See the rebalancing
  script below.
- **Do not copy past JAMB papers.** They are the examination body's property. Write your own
  questions against the same syllabus.

## Adding questions

1. Open the file and add your objects inside the `questions` array, separated by commas.
2. Run the checker below.
3. Commit and push. Students receive the new questions on their next online visit.

Nothing else needs changing: counts shown in the interface are calculated from the file.

## Checking the bank before you publish

Save this as `check.py` in the project folder and run `python check.py`. It catches every mistake
that would otherwise reach a student.

```python
import json, collections, sys

problems = []
syllabus = json.load(open("data/syllabus.json"))

for subject, path in (("biology", "data/biology.json"),
                      ("chemistry", "data/chemistry.json")):
    bank = json.load(open(path))
    questions = bank["questions"]
    topics = {t["id"] for t in syllabus[subject]["topics"]}
    seen = set()

    for q in questions:
        where = q.get("id", "a question with no id")
        for field in ("id", "topic", "subtopic", "difficulty", "question",
                      "options", "answer", "explanation", "objective"):
            if not q.get(field):
                problems.append(f"{where}: missing {field}")
        if q.get("id") in seen:
            problems.append(f"{where}: duplicate id")
        seen.add(q.get("id"))
        if set(q.get("options", {})) != {"A", "B", "C", "D"}:
            problems.append(f"{where}: options must be exactly A, B, C and D")
        elif len(set(q["options"].values())) != 4:
            problems.append(f"{where}: two options have the same text")
        if q.get("answer") not in q.get("options", {}):
            problems.append(f"{where}: answer does not match an option")
        if q.get("topic") not in topics:
            problems.append(f"{where}: unknown topic {q.get('topic')}")
        if q.get("difficulty") not in ("easy", "medium", "hard"):
            problems.append(f"{where}: difficulty must be easy, medium or hard")

    spread = collections.Counter(q["answer"] for q in questions)
    covered = {q["topic"] for q in questions}
    print(f"{bank['subject']}: {len(questions)} questions, "
          f"{len(covered)}/{len(topics)} topics covered")
    print(f"  answer spread: {dict(sorted(spread.items()))}")
    for missing in sorted(topics - covered):
        print(f"  note: no questions yet for {missing}")

print()
if problems:
    print("PROBLEMS FOUND:")
    for p in problems:
        print(" -", p)
    sys.exit(1)
print("All checks passed.")
```

## Rebalancing the answer letters

If your spread drifts towards one letter, this moves the correct text to a different position and
updates the answer key, leaving numeric option sets in their original order:

```python
import json, re, random, collections

def ordered_numeric(options):
    values = []
    for text in options.values():
        m = re.match(r"^-?\d+(\.\d+)?", text.strip())
        if not m:
            return False
        values.append(float(m.group(0)))
    return values == sorted(values) or values == sorted(values, reverse=True)

random.seed(2027)
for path in ("data/biology.json", "data/chemistry.json"):
    bank = json.load(open(path))
    movable = [q for q in bank["questions"] if not ordered_numeric(q["options"])]
    fixed   = [q for q in bank["questions"] if ordered_numeric(q["options"])]
    tally = collections.Counter(q["answer"] for q in fixed)
    letters = ["A", "B", "C", "D"]
    targets = []
    for _ in movable:
        letter = min(letters, key=lambda L: (tally[L], letters.index(L)))
        tally[letter] += 1
        targets.append(letter)
    random.shuffle(targets)
    for q, target in zip(movable, targets):
        correct = q["options"][q["answer"]]
        others = [q["options"][L] for L in letters if L != q["answer"]]
        random.shuffle(others)
        pool = iter(others)
        q["options"] = {L: (correct if L == target else next(pool)) for L in letters}
        q["answer"] = target
    json.dump(bank, open(path, "w"), indent=1, ensure_ascii=False)
    print(path, dict(sorted(collections.Counter(
        q["answer"] for q in bank["questions"]).items())))
```

Run the checker again afterwards.

## Editing the lesson notes

`data/notes-biology.json` and `data/notes-chemistry.json` hold one entry per topic id:

```json
"bio-02": {
  "objectives": ["..."],
  "summary": "A short orientation paragraph.",
  "sections": [{ "heading": "...", "body": "..." }],
  "definitions": [{ "term": "...", "meaning": "..." }],
  "examples": ["..."],
  "tips": ["..."]
}
```

All six keys are expected. A topic with no entry still appears in the syllabus explorer, with a
note that its material is being prepared.

## Adding a new topic

1. Add it to the relevant subject's `topics` array in `data/syllabus.json`, with a new id.
2. Add a notes entry under the same id.
3. Add questions referencing that id.

The interface picks all three up automatically.
