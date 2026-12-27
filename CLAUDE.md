# Rules for this project

This is a personal calorie tracker. The owner is learning to build software with AI, so understanding the code matters as much as finishing it. Read `SPEC.md` before doing any work.

## How we work

1. Build one feature at a time, in the order listed in `SPEC.md`.
2. Before each feature or change, list what will change, including screens and cases the owner did not mention. Then wait for the owner to say "go". A question or a comment is not a go.
3. After each feature, explain what changed in plain language: which files, what each part does, and why it was done that way. Use an analogy for technical ideas, and explain a technical word the first time it comes up. Say what is done, what is next, and what the owner needs to do.
4. Do not quiz the owner about the app. Quizzes are about learning AI. Put them at the end of a reply that already answers something else, under the word "Quiz". The owner replies with "Answer Quiz". Never hold up a feature for a quiz, and keep real questions clearly separate from it.
5. `LEARNED.md` is for what the owner learns about working with AI. The owner writes it, when they want to. Check what they write and correct anything wrong. Do not write it for them.
6. Commit after each working feature, with a message that says what it does.

## Honesty

- Say so when an idea is not a good one, and explain why. Do not agree just to be agreeable.
- When an idea is good, suggest one improvement.
- After building, report what was tested, what was not, and what the owner should check on the phone.

## Code

- Plain HTML, CSS and JavaScript. No framework and no build step.
- Keep the maths and date logic in their own file, separate from the screens, with automated tests.
- Prefer clear names and short functions over clever code.
- Suggest an existing library, skill, agent or plugin from GitHub when it solves a problem we have actually hit. Say what it does and what it would hide from the owner, and wait for a "go" before adding it.

## Privacy

- The repository is public. Never commit food logs, backup files, passwords or keys.
- Add the backup file name pattern to `.gitignore`.
