#!/usr/bin/env python3
"""Writes the pages in every language from templates/ and i18n/.

    python build.py          write the pages
    python build.py --check  only report pages that don't match their sources
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
SITE = 'https://www.dudins.lv/'
LANGUAGES = ['lv', 'en', 'de', 'ru']  # the first is the default and lives at the root
# template: (folder, menu item, the prefix of its title and description keys in i18n/)
PAGES = {
    'index.html': ('', 'about', ''),
    'projects.html': ('projects/', 'work', 'projects_'),
    'certificates.html': ('certificates/', 'certificates', 'certificates_'),
    'contact.html': ('contact/', 'contact', 'contact_'),
}
PARTIALS = ['head', 'navbar']  # templates/<name>.html, placed where a page has {{name}}


def fill(template, values):
    source = (ROOT / 'templates' / template).read_text(encoding='utf-8')
    # An unknown {{name}} stops the build with a KeyError that names it.
    return re.sub(r'\{\{(\w+)\}\}', lambda match: values[match[1]], source)


def escape(text):
    """Makes a text safe inside an element or a double-quoted attribute."""
    return text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def render(template, language):
    page, menu_item, prefix = PAGES[template]
    home = '' if language == LANGUAGES[0] else language + '/'
    folder = home + page
    values = json.loads((ROOT / 'i18n' / f'{language}.json').read_text(encoding='utf-8'))
    terminal = values.pop('terminal')
    # inside <script> the text is JSON, not HTML
    job_title_json = json.dumps(values['job_title'], ensure_ascii=False)[1:-1].replace('<', '\\u003c')
    values = {key: escape(text) for key, text in values.items()}
    values.update(
        job_title_json=job_title_json,
        lang=language,
        lang_code=language.upper(),
        url=SITE + folder,
        page=page,
        home='/' + home,
        title=values[prefix + 'title'],
        description=values[prefix + 'description'],
        # Only the home page has a separate, shorter text for link previews.
        social_description=values['social_description' if not prefix else prefix + 'description'],
        root='../' * folder.count('/'),
        terminal_json=json.dumps(terminal, ensure_ascii=False).replace('<', '\\u003c'),
        **{f'current_{code}': ' aria-current="page"' if code == language else '' for code in LANGUAGES},
        **{f'current_{item}': ' aria-current="page"' if item == menu_item else '' for _, item, _ in PAGES.values()},
    )
    for name in PARTIALS:
        values[name] = fill(f'{name}.html', values)
    return ROOT / folder / 'index.html', fill(template, values)


def main():
    check = '--check' in sys.argv
    stale = []
    for template in PAGES:
        for language in LANGUAGES:
            path, page = render(template, language)
            if path.exists() and path.read_text(encoding='utf-8') == page:
                continue
            stale.append(path.relative_to(ROOT).as_posix())
            if not check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(page, encoding='utf-8', newline='\n')
    print(('Out of date: ' if check else 'Written: ') + (', '.join(stale) or 'nothing'))
    sys.exit(1 if check and stale else 0)


if __name__ == '__main__':
    main()
