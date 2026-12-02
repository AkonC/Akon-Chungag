# Scholarship Autopilot

Write your story once, then apply to many scholarships faster.

1. **Draft:** Claude writes a tailored essay for each scholarship prompt, using only what's in your profile.
2. **Fill:** a browser window opens on the application, and the tool types in your details and essays.
3. **Submit:** you check the page and click submit yourself.
4. **Track:** one list of deadlines and statuses.

It never makes things up. When a prompt needs a detail your profile doesn't have, the draft gets a
`[NEED: ...]` marker. The filler won't paste an essay until you replace every marker with the real
detail. It also never clicks submit, ticks "I certify" boxes, answers yes/no radio questions, or fills
in parent, recommender, or password fields. Those stay with you.

## Setup (once)

You need [Node.js](https://nodejs.org) 20 or newer and an Anthropic API key from
[console.anthropic.com](https://console.anthropic.com).

```bash
cd scholarship-autopilot
npm install
npx playwright install chromium

cp profile.example.yaml profile.yaml
cp scholarships.example.yaml scholarships.yaml

export ANTHROPIC_API_KEY=sk-ant-...      # Windows PowerShell: $env:ANTHROPIC_API_KEY="sk-ant-..."
```

Then fill in `profile.yaml`. The essay sections matter most: `goals`, `background`, `activities`, and
especially `stories` (3-6 specific moments). The more real detail you give, the better the drafts and
the fewer `[NEED]` markers.

`profile.yaml`, `scholarships.yaml`, your essays, and saved browser logins are all git-ignored, so they
stay on your computer. Only the essay material is sent to the AI. Your email, phone, birthday, street
address, and file paths are not.

## Adding scholarships

`scholarships.yaml` starts with 11 real scholarships checked on Dec 2, 2026: Science Ambassador,
Burger King Scholars, Unigo $10K, Niche No Essay, Cirkled In, AFSA, Taco Bell Live Más, Dell Scholars,
Pelican First-Gen, Horatio Alger, and Citizens. Each entry has an `eligibility` note. Delete the
ones you don't qualify for, and confirm dates on the official site before you apply.

Prompts can have limits and formats:

```yaml
prompts:
  - text: "Would you rather be smart, funny or rich? Why?"
    word_limit: 250
  - text: "Why did you choose these colleges?"
    char_limit: 1500          # counts characters, including spaces
  - text: "Tell us your passion in 2 minutes."
    format: video             # draft writes a script with [SHOT: ...] notes
    seconds: 120              # you record and upload the video yourself
```

Add an entry to `scholarships.yaml` for each new one you find:

| Where you find it | What to use as `apply_url` |
|---|---|
| Bold.org | The scholarship's page on bold.org (you apply on the site) |
| Scholarships.com, Fastweb | These are mostly directories. Open the listing's apply link and use the sponsor's form page |
| School portal | The portal's application page (log in once in the browser this tool opens) |
| A sponsor's own site | Their application form page |

Copy each essay prompt word for word into `prompts`, with its word limit. That wording is also how the
filler works out which essay goes in which box.

## Daily use

```bash
node cli.js status                   # what's due, soonest first
node cli.js draft                    # draft essays for every scholarship marked "todo"
node cli.js draft bold-example       # ...or just one
node cli.js draft bold-example --force   # redo a draft you didn't like
node cli.js fill bold-example        # open the form and fill it in
node cli.js mark bold-example won    # update a status by hand
```

Drafts are saved as `essays/<id>/prompt-1.md`, `prompt-2.md`, and so on. Open them, edit freely, and
fix any `[NEED: ...]` markers. The filler uses whatever is in those files.

### How `fill` works

1. A Chromium window opens on `apply_url`. Sign in if the site asks. Logins are remembered in
   `.browser-profile/`, so you only sign in to each site once.
2. Get to the page with the form, then press **Enter** in the terminal.
3. Filled fields get a **green** outline. Fields that need you get a **yellow** outline and are listed
   in the terminal.
4. For a multi-page form, click the site's Next button and press Enter again.
5. Review everything, click submit on the site, then type `q`. If you say you submitted, the status
   becomes `submitted`.

The filler matches fields by their labels ("First name", "GPA", "ZIP code"...). It was tested on a
sample form, not on every site. Unusual forms will have more yellow fields, so always read the page
before you submit.

## Tests

```bash
npm test
```
