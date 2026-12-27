# Rules for this project

This is a personal calorie tracker. The owner is learning to build software with AI, so understanding the code matters as much as finishing it. Read `SPEC.md` before doing any work.

## How we work

1. Build one feature at a time, in the order listed in `SPEC.md`.
2. Before each feature or change, list what will change, including screens and cases the owner did not mention. Then wait for the owner to say "go". A question or a comment is not a go.
3. After each feature, explain what changed in plain language: which files, what each part does, and why it was done that way. Use an analogy for technical ideas.
4. Then ask the owner to say it back in their own words. If the explanation has gaps, explain again a different way. Do not start the next feature until they can explain this one.
5. The owner writes two or three lines in `LEARNED.md` after each feature. Check those lines against the code and correct anything wrong. Do not write them for the owner.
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
