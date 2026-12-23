# AI Political Incidents Database

An open database of AI-related incidents affecting democracy and politics, published at
<https://aipolitical.github.io>.

It is a static site built with [Astro](https://astro.build) and searched with
[Pagefind](https://pagefind.app). There is no server or database: each incident is one YAML file in
[`data/incidents/`](data/incidents/).

## One-time setup

### 1. GitHub settings

Do these **before the first push**, in the repository's **Settings**:

1. **Pages → Build and deployment → Source:** choose **GitHub Actions**.
2. **Actions → General → Workflow permissions:** tick **Allow GitHub Actions to create and approve
   pull requests**. If it is greyed out, enable it in the organisation's Actions settings first.

### 2. Tally form

1. Create a free account at <https://tally.so> and a new blank form.
2. Add these questions. Type `/` to choose a block type. The four titles in **bold** must match
   exactly, because the publishing script looks for them.

   | Question title | Block type | Required | Options or text |
   |---|---|---|---|
   | Incident title | Short answer | Yes | |
   | **Date of the incident** | Date | Yes | |
   | **Country** | Dropdown | Yes | Paste [`docs/tally-countries.txt`](docs/tally-countries.txt) |
   | **Type of incident** | Dropdown | Yes | The seven types below |
   | What happened | Long answer | Yes | Ask people not to include private information |
   | **Source links** | Long answer | Yes | "One public link per line" |
   | Your email (optional) | Email | No | "Only used for follow-up questions. Never published." |
   | Consent | Checkbox | Yes | See below |

   Types:

   ```text
   Deepfake
   Disinformation campaign
   Bot network
   Surveillance
   Chatbot misinformation about politics or elections
   Government use of AI
   Other
   ```

   Consent text:

   > I agree that the information I submit is processed as described in the privacy notice at
   > https://aipolitical.github.io/privacy/, and that checked facts and source links may be published
   > under CC BY 4.0.

3. **Spam protection:** type `/recaptcha` just above the submit button.
4. **Publish** the form. Its address looks like `https://tally.so/r/abc123`; the last part is the
   form ID.
5. Put the form ID in `tallyFormId` in [`src/site.config.mjs`](src/site.config.mjs), then commit and
   push.
6. In Tally, open **Settings → API keys** and create a key.
7. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**. Name it
   `TALLY_API_KEY` and paste the key. Never put the key in a file.

Optionally, turn on **Self email notifications** in the form's settings to hear about new
submissions.

## Publishing an incident

1. Read the submission in Tally and check its sources.
2. In GitHub, open **Actions → Publish incident → Run workflow**.
3. Fill in:
   - **submission:** one source link copied from the submission (or the Tally submission ID, if you
     have it);
   - **title**, **summary** and **status:** written or checked by you;
   - optional fields: people involved, technology, and corrections to date, country, type or sources.
4. The workflow opens a pull request. Check the file, then merge it. The site updates a few minutes
   later.

The workflow copies only the date, country, type and source links from Tally. It never copies the
submitter's email, title or description. Workflow inputs and pull requests are **public**.

If a source has no `archived_url`, save the page at <https://web.archive.org/save> and add the link
to the file in the pull request.

## Adding, editing and removing incidents by hand

- **Add:** create `data/incidents/2026-0001.yaml` (the `id` must match the file name). Use a sample
  file as a model, without the `sample: true` line.
- **Edit:** change the file and update its `updated` date.
- **Remove:** delete the file.
- **Delete the samples** before launch:

  ```sh
  git rm data/incidents/sample-*.yaml
  ```

Commit to `main` (or merge a pull request) and the site is rebuilt. Invalid files stop the build, so
the live site stays as it was.

Deleting a file does not remove it from Git history. For a serious removal request, the history must
be rewritten and GitHub Support may need to clear cached copies.

## Regular tasks

- Delete submissions in Tally older than the period stated in the privacy notice
  (`retentionMonths` in [`src/site.config.mjs`](src/site.config.mjs), now 12 months).
- Answer correction and removal requests.
- Review the About and Privacy pages when anything changes. The privacy notice is a starting draft,
  not legal advice.

## Development

Needs Node.js 22.12 or newer.

```sh
npm ci
npm run dev        # local site (full-text search needs a build)
npm test
npm run validate   # check incident files
npm run build      # build the site and search index into dist/
npm run preview    # serve dist/
```

| Path | Contents |
|---|---|
| `src/site.config.mjs` | Operator, contact, funding, Tally settings |
| `src/i18n/en.js` | Interface text. About and privacy text is in `src/pages/` |
| `src/lib/schema.mjs` | Incident fields, types and statuses |
| `scripts/publish.mjs` | Tally submission to incident file |
| `.github/workflows/` | Deployment and publishing |

To add Polish later, create `src/i18n/pl.js` with the same keys, move the About and Privacy text into
the dictionaries, and add locale routes.

## Licence

Incident data is licensed under [CC BY 4.0](data/LICENSE.md). No licence has been chosen for the code
yet.
