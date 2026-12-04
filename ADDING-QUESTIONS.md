# Add questions, domains or a category

Lore for the next archivist: edit the JSON sources; the study pages read them directly.

This guide is for a maintainer with repository write access using github.com. No application build or JavaScript edit is needed for content changes. Publish only your own wording or content you have permission to distribute, and derive answers from reliable sources rather than exam-dump keys.

## Find the right source file

| File | Purpose |
| --- | --- |
| `data/categories.json` | Ordered category IDs and titles |
| `data/<category>/index.json` | Category note and domain list |
| `data/<category>/<domain>.json` | JSON array of questions |
| `data/commands.json` | Command/file/parameter reference entries |

Domain `file` names are relative to their category folder, for example `boot-init.json`, not `/data/linux/boot-init.json`. Every question's `category` and `domain` must match its containing category and manifest domain.

### Stable IDs and prefixes

Question IDs must be unique **across the entire site**. Use the category's prefix:

- CKA: `cka-`, currently `cka-001` through `cka-100`.
- Linux: `lnx-`, currently through `lnx-030`, with `lnx-027` intentionally absent because the Windows question was excluded. Start new Linux examples at `lnx-031`; do not reuse that excluded original number.
- A new category needs its own prefix, such as `ops-`. Choose an unused lowercase prefix and document it in this guide. The prefix differs from the category ID if you deliberately choose it that way (`linux` uses `lnx-`).

Retain an ID when correcting the same learning item. Give a new item a new ID; do not renumber the bank or recycle removed IDs. Saved progress refers to IDs, so replacing an old item under the same ID can carry its old result forward. The UI ignores saved IDs that are absent from the current bank.

On a fresh browser origin or after **Reset progress**, the built-in Linux category's unshuffled all-domain queue follows numeric `lnx-` ID order across domains. Use the next unused number for a new item, regardless of its domain. Existing saved permutations are preserved, including old domain-grouped or shuffled order; an update does not silently reorder them. To adopt numeric order in an existing browser, select Linux and use **Reset progress**, which clears that category's progress and misses but leaves other categories untouched.

## Add one question on github.com

1. Open the destination domain file, for example `data/linux/shared-libraries.json`.
2. Click the pencil (**Edit file**) button. Add your question object before the array's closing `]`, separated from the previous object with a comma.
3. Use one of the four examples below. Their IDs are examples, not reservations: check the current bank before copying. If you choose another domain, change the `domain` value too.
4. Keep `explain` short and sourced. Name the version, init system or distribution when it changes the answer. Put the primary-source URL in `source`; use `commands` for reference IDs or an empty array if no command applies.
5. Inspect **Preview** and commit changes. Preview helps review the edit but does **not** prove that JSON parses. If protection requires a PR, follow the allowed branch workflow and merge before expecting deployment.
6. After Pages deploys, open that category/domain, find your item, grade it and follow its command links. See the validation checklist below.

For several related files, prefer one reviewable change set: press `.` in the repository to open the github.dev editor, edit/create the files and commit them together. This prevents publishing a manifest before its data file exists. Alternatively, create the data files first and add the manifest references last.

### Single answer: `mcq`

`answer` is a **zero-based option index**, not the text or letter. Here `0` means the first option.

```json
{
  "id": "lnx-031",
  "category": "linux",
  "domain": "shared-libraries",
  "type": "mcq",
  "q": "Which invocation prints the glibc shared-library cache without rebuilding it?",
  "options": ["ldconfig -p", "ldconfig", "ldconfig -v"],
  "answer": 0,
  "explain": "The -p option prints the current cache; the other invocations can update links or cache data.",
  "source": "https://man7.org/linux/man-pages/man8/ldconfig.8.html",
  "commands": ["ldconfig"]
}
```

### Several answers: `multi`

State how many answers are required in `q`. The UI uses the length of the `answer` array and grades the **complete set**, not individual choices. Use distinct zero-based indexes.

```json
{
  "id": "lnx-032",
  "category": "linux",
  "domain": "packages",
  "type": "multi",
  "q": "Which TWO rpm queries inspect the local installed-package database rather than a package file?",
  "options": ["rpm -qa", "rpm -qf /etc/exports", "rpm -qp ./example.rpm"],
  "answer": [0, 1],
  "explain": "-qa lists installed packages and -qf searches installed file ownership; -qp reads an RPM archive.",
  "source": "https://rpm.org/docs/4.20.x/man/rpm.8.html",
  "commands": ["rpm", "etc-exports"]
}
```

### Reveal and self-grade: `recall`

`answer` is text, possibly a multiline command or YAML example. Do **not** add `options` or `accept`. The learner reveals the answer and chooses whether they knew it; it is not automatically compared.

```json
{
  "id": "lnx-033",
  "category": "linux",
  "domain": "boot-init",
  "type": "recall",
  "q": "Recall a systemd journal query limited to kernel messages from the current boot.",
  "answer": "journalctl -k -b",
  "explain": "-k selects kernel messages and -b selects the current boot. Available history depends on journal storage and permissions.",
  "source": "https://www.freedesktop.org/software/systemd/man/latest/journalctl.html",
  "commands": ["journalctl"]
}
```

### Typed answer: `input`

`answer` is the canonical text shown after grading. `accept` is a non-empty list of valid strings and must include that canonical answer. Comparison trims leading/trailing whitespace and ignores case; it does not normalize internal whitespace or understand shell syntax. List only variants valid for the exact prompt.

```json
{
  "id": "lnx-034",
  "category": "linux",
  "domain": "boot-init",
  "type": "input",
  "q": "Enter the full /proc path containing this kernel's boot command line.",
  "answer": "/proc/cmdline",
  "accept": ["/proc/cmdline"],
  "explain": "This proc file exposes the command-line arguments of the running kernel.",
  "source": "https://man7.org/linux/man-pages/man5/proc_cmdline.5.html",
  "commands": ["proc-cmdline"]
}
```

## Add a domain to an existing category

1. Select **Add file → Create new file**. Create `data/linux/command-review.json` as an array containing one or more valid questions. To reuse an example above, change its `domain` to `command-review` and choose a currently unused `lnx-` ID.
2. Open `data/linux/index.json`. Append this object to its `domains` array, using a comma between entries:

   ```json
   {"id":"command-review","title":"Command review","file":"command-review.json","weight":null}
   ```

3. Keep the existing category ID/title/note and other domains. The domain ID must be unique within that category.
4. Commit the data file and manifest together, or the data file first. After deployment, select Linux and confirm the new domain appears and loads.

`weight` is an exam percentage or `null`. Use `null` for informal groupings. Do not invent weights, and do not change the CKA official weights merely because you added questions. Fresh/reset question queues follow numeric question-ID order, including within a domain filter; neither JSON array position nor domain manifest order sets the question sequence. Existing saved permutations are preserved as described above.

## Add a whole category

Example: a new operations category with ID `ops` and question prefix `ops-`.

1. Create `data/ops/services.json` with this array:

   ```json
   [
     {
       "id": "ops-001",
       "category": "ops",
       "domain": "services",
       "type": "recall",
       "q": "Recall the systemd query that lists loaded service units, including inactive ones.",
       "answer": "systemctl list-units --type=service --all",
       "explain": "list-units lists units loaded by the manager; --all includes inactive loaded units, not every installed unit file.",
       "source": "https://www.freedesktop.org/software/systemd/man/latest/systemctl.html",
       "commands": ["systemctl"]
     }
   ]
   ```

2. Create `data/ops/index.json`:

   ```json
   {
     "id": "ops",
     "title": "Operations practice",
     "note": "Local study prompts, not an official exam bank.",
     "domains": [
       {"id":"services","title":"Services","file":"services.json","weight":null}
     ]
   }
   ```

3. Append `{"id":"ops","title":"Operations practice"}` to the array in `data/categories.json`. Keep the CKA and Linux entries. Put this registry change last if using separate commits.
4. Document the new `ops-` prefix here. Reuse existing command IDs when the same command is meant; the reference entry's category controls grouping on the commands page, not which question may link to it.
5. After deployment, select **Operations practice**, reveal the answer and follow its reference link.

## Add a command, file or kernel parameter

Each question's `commands` values must exactly match entries in `data/commands.json`. IDs are site-wide unique, lowercase strings usable as URL fragments, for example `proc-cmdline`. They are identifiers, not necessarily executable names.

Append one object to the array for each new concept. Use the existing fields; give 2–4 useful examples, not just a help invocation. Example:

```json
{
  "id": "uptime",
  "name": "uptime",
  "category": "linux",
  "summary": "Show elapsed running time, user count and load averages.",
  "syntax": "uptime [-p]",
  "examples": [
    {"cmd":"uptime","what":"Show time, uptime, logged-in user count and the three load averages."},
    {"cmd":"uptime -p","what":"Show elapsed uptime in a human-readable form."}
  ],
  "notes": "Load averages are runnable/uninterruptible task averages, not percentages of CPU utilization.",
  "source": "https://man7.org/linux/man-pages/man1/uptime.1.html"
}
```

Then reference `"commands": ["uptime"]` in the question. Its deep link is `commands.html#uptime`. For files and parameters, use `syntax` to show the file/assignment format and explain when an example is configuration text rather than a shell command. Mark legacy entries in their name or notes; do not present a reboot or storage example as safe production automation.

## Validate before publishing

- Valid JSON: double-quoted strings/keys; no comments, trailing commas, JavaScript expressions or single-quoted strings. Encode a line break inside a string as `\n`.
- Every question has `id`, `category`, `domain`, `type`, `q`, `answer`, `explain`, `source` and `commands` in this bank's convention.
- `mcq` has an option array and one in-range integer index.
- `multi` has an option array and distinct in-range integer indexes; the prompt's requested count matches the answer length.
- `recall` has a textual answer; `input` also has valid accepted strings. Neither has an option array.
- Category/domain IDs match their manifests; every manifest file exists with exact case.
- Question and command IDs are unique; every reference resolves. Open each new source URL and check that it supports the answer.
- Read the prompt and options against the source: no ambiguous answer sets, copied exam prose or unsupported version assumptions.
- Test the **deployed** category, domain, all changed question types and command links at phone width. A successful GitHub commit alone does not validate data or prove that Pages finished deploying.

For a local preview, use any static HTTP server and open the site over HTTP, not `file://`. No docs build is required. For publishing and deployment errors, see [README](README.md).

## GitHub interface references

- [Edit files](https://docs.github.com/en/repositories/working-with-files/managing-files/editing-files)
- [Create new files](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)
- [The github.dev editor](https://docs.github.com/en/codespaces/the-githubdev-web-based-editor)
