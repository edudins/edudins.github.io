# My Portfolio

Welcome. My name is **Edgars Dūdiņš**, and I am a professional **agentic solutions engineer**.

In 2019 I decided to return to Latvia and begin studies at university. I chose IT (Information Technologies), as I felt it would be the ultimate challenge for me, considering my passion for technology.

This is the source of my portfolio, live at [www.dudins.lv](https://www.dudins.lv). I hope you enjoy exploring it.

I love talking about programming. If you do too, [get in touch](https://www.dudins.lv/contact/).

## Running it locally

The site is plain HTML, CSS and JavaScript, with no libraries of its own to install. The terminal window on the home page (`terminal/`) shows live Eurostat data. The pages in each language are written from shared templates:

- `templates/` holds the markup of each page, once.
- `i18n/` holds the texts, one file per language.
- `python build.py` puts them together. Commit the pages it writes; GitHub Pages serves them as they are.

To see it, from the project folder:

```
python -m http.server 8000
```

Then open http://localhost:8000.
