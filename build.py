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
PAGES = {'index.html': '', 'certificates.html': 'certificates/'}  # template: folder


def render(template, language):
    folder = ('' if language == LANGUAGES[0] else language + '/') + PAGES[template]
    values = json.loads((ROOT / 'i18n' / f'{language}.json').read_text(encoding='utf-8'))
    terminal = values.pop('terminal')
    values.update(
        lang=language,
        lang_code=language.upper(),
        url=SITE + folder,
        root='../' * folder.count('/'),
        terminal_json=json.dumps(terminal, ensure_ascii=False).replace('<', '\\u003c'),
        **{f'current_{code}': ' aria-current="page"' if code == language else '' for code in LANGUAGES},
    )
    source = (ROOT / 'templates' / template).read_text(encoding='utf-8')
    # An unknown {{name}} stops the build with a KeyError that names it.
    return ROOT / folder / 'index.html', re.sub(r'\{\{(\w+)\}\}', lambda match: values[match[1]], source)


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
