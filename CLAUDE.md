# Portfolio: instructions for AI agents

## Find your way
Read [MAP.md](MAP.md) before searching the code: it says which file to change, here and in the
subprojects. Update it in the same commit when you add, move or rename something it lists.

## The project
- Personal portfolio of Edgars Dūdiņš, agentic solutions engineer.
- Plain HTML and CSS, plus small scripts for the snow (`snow.js`) and the hero's terminal window
  (`terminal/`: live Eurostat data as text files, and a mail program): the `index.html` pages, `stylesheet.css`, `img/`.
- The `index.html` pages are generated: edit `templates/` (markup) and `i18n/` (texts), run
  `python build.py`, and commit the result. Never edit the pages by hand; `python build.py --check`
  reports pages that don't match.
- Live at https://www.dudins.lv (GitHub Pages, `master` branch, root folder).

## Working rules
- Make micro commits: one small, finished change per commit.
- **Do not push without the owner's approval.** A push to `master` publishes the site.
- Do not edit or delete `CNAME`.
- The repo is public: no secrets or private notes in any file.
- Files that must not be served on the site go in `exclude` in `_config.yml`.

## Project subpages
This repo is `edudins/edudins.github.io`. Any other repo with GitHub Pages on is served at
`www.dudins.lv/<repo>/`: link to it, do not copy its code here.

## Future instructions
<!-- Owner: fill in as needed. Agents: an empty field means no instruction. -->

### Goals of the site

### Content and tone of voice

### Projects to feature

### Design preferences

### SEO
See `SEO.md`, a local file that is not in git.

### Settings
- `settings.js`: `snow: true/false` switches the snow effect (`snow.js`, `snow.css`).

### Do not change
- Four languages: `index.html` is Latvian (the default); English, German and Russian are in
  `en/`, `de/` and `ru/`. Give every new text a key in all four `i18n/` files.
- Pages: About (the home page), `projects/`, `certificates/` and `contact/`, each in all four
  languages. New sections get their own page.
