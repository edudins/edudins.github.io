# Site map: www.dudins.lv

Find the file here, then open only that file. Names in `code` under "Search for" are text to grep.

## Projects

```mermaid
graph LR
    P["portfolio<br/>www.dudins.lv"]
    T["talent-application<br/>/talent-application/"]
    B["bubble-fix<br/>/bubble-fix/"]
    C["technical-documentation<br/>/technical-documentation/"]
    P -- card 1 --> B
    P -- card 2 --> T
    P -- card 3 --> C
    Y["control-your-time-2<br/>GitHub README"]
    P -- card 4 --> Y
    B -- back button --> P
    C -- back button --> P
```

| Project | Map | Folder beside this one | Repo |
|---|---|---|---|
| portfolio | this file | `.` | [edudins.github.io](https://github.com/edudins/edudins.github.io) |
| talent-application | [MAP.md](https://github.com/edudins/talent-application/blob/master/MAP.md) | `../talent-application/MAP.md` | [talent-application](https://github.com/edudins/talent-application) |
| bubble-fix | [MAP.md](https://github.com/edudins/bubble-fix/blob/main/MAP.md) | `../bubble-fix/MAP.md` | [bubble-fix](https://github.com/edudins/bubble-fix) |
| technical-documentation | [MAP.md](https://github.com/edudins/technical-documentation/blob/master/MAP.md) | `../technical-documentation/MAP.md` | [technical-documentation](https://github.com/edudins/technical-documentation) |
| control-your-time-2 (desktop app, no Pages) | [MAP.md](https://github.com/edudins/control-your-time-2/blob/master/MAP.md) | `../control-your-time-2/MAP.md` | [control-your-time-2](https://github.com/edudins/control-your-time-2) |

A change inside a subproject is made and committed in its own repo, never here.

## How this repo fits together

```mermaid
graph LR
    I["i18n/{lv,en,de,ru}.json<br/>texts"] --> BU[build.py]
    SH["templates/head.html, navbar.html<br/>(shared)"] --> BU
    TI[templates/index.html] --> BU
    TP["templates/projects.html, contact.html"] --> BU
    TC[templates/certificates.html] --> BU
    BU --> HOME["index.html<br/>{en,de,ru}/index.html<br/>(generated)"]
    BU --> PC["projects/, contact/<br/>and in {en,de,ru}/<br/>(generated)"]
    BU --> CERT["certificates/index.html<br/>{en,de,ru}/certificates/index.html<br/>(generated)"]
    PC --> S
    PC --> SN
    HOME --> S[stylesheet.css]
    HOME --> SN["snow.css, settings.js, snow.js"]
    HOME --> TM[terminal/main.js]
    HOME --> M[menu.js]
    PC --> M
    CERT --> M
    CERT --> S
    CERT --> SN
    CERT --> CJ["image-loader.css, image-loader.js"]
    PC -- projects, contact --> CJ
    TM --> TF["files.js (data)"]
    TM --> TCH["charts.js (graphs)"]
    TM --> TS["screen.js (typing)"]
    TM --> TMA["mail.js, markup.js"]
    TF --> EU[(Eurostat API)]
```

## Where to make a change

After editing `templates/` or `i18n/`, run `python build.py` and commit the pages it writes.

| Change | File | Search for |
|---|---|---|
| Any visible text, page title, description | [i18n/](i18n/) (all four files) | the English wording in [en.json](i18n/en.json), then its key |
| Meta tags of every page | [templates/head.html](templates/head.html) | |
| Navbar, language menu | [templates/navbar.html](templates/navbar.html); closing the menu: [menu.js](menu.js) | `class="navbar"` |
| Home page (About) markup, JSON-LD | [templates/index.html](templates/index.html) | `<head>` |
| Hero heading | [templates/index.html](templates/index.html) | `<!-- Hero -->` |
| Project cards, "More" button | [templates/projects.html](templates/projects.html) | `<!-- Project tiles -->` |
| Card pictures | `img/screen1.png`, `screen2.png`, `screen4.png`, `screen5.png`, in card order | |
| Contact links, portrait | [templates/contact.html](templates/contact.html) | `<!-- Contact links -->` |
| Certificate cards and course names | [templates/certificates.html](templates/certificates.html); images in `img/<month>/` | `card--certificate` |
| Loading effect of pictures (project and certificate cards, portrait) | [image-loader.js](image-loader.js), [image-loader.css](image-loader.css) | `PASSES` |
| Snow on/off | [settings.js](settings.js) | `snow` |
| Snow behaviour / look | [snow.js](snow.js) / [snow.css](snow.css) | |
| New page or language | [build.py](build.py), [sitemap.xml](sitemap.xml), [templates/head.html](templates/head.html) (`hreflang`), [templates/navbar.html](templates/navbar.html) (menu); flag in [stylesheet.css](stylesheet.css) | `PAGES`, `LANGUAGES` |
| What is not served on the site | [_config.yml](_config.yml) | `exclude` |
| SEO decisions and to-dos (local file, not in git) | `SEO.md` | |

### Styles: [stylesheet.css](stylesheet.css)

Search for the comment, not a line number.

| Part | Search for |
|---|---|
| Colours, spacing, fonts | `1. tokens` |
| Page background, general elements | `2. base` |
| Section layout | `3. layout` |
| Navbar / language menu | `- navbar -` / `- lang-menu` |
| Headings, `{ }` decorations | `- section-title` / `- snippet` |
| Terminal window | `- terminal:` |
| Glass material (terminal and cards) | `- glass:` |
| Cards, certificate cards | `- card:`, `a certificate card` |
| Buttons | `- button:` |
| Hero, projects, contact | `- hero`, `- projects -`, `- contact` |
| Reduced motion | `6. utilities` |

### Terminal window in the hero: [terminal/](terminal/)

| Change | File | Search for |
|---|---|---|
| Data files and folders, Eurostat queries | [files.js](terminal/files.js) (names and headings in `i18n/*.json`) | `FOLDERS`, `FILES` |
| Graph types | [charts.js](terminal/charts.js) | `compare`, `ranking`, `waffle`, `columns`, `history` |
| Window, menu, keyboard, start-up bar | [main.js](terminal/main.js) | `menu bar`, `keyboard`, `function boot` |
| Typing effect | [screen.js](terminal/screen.js) | `TYPING` |
| Mail program | [mail.js](terminal/mail.js); messages in `i18n/*.json` | `createMail`; `"mail"` |
| E-mail text formatting | [markup.js](terminal/markup.js) | `MARKS` |

## Keeping the maps true

When a file, section or name listed here is added, moved or renamed, update the map in the same commit.
