// Basic text formatting for the e-mails in i18n/*.json:
//   **bold**   *italic*   __underline__   ~~struck out~~   `code`   [link](https://…)
// A line may start with "# " (heading) or "- " (list item).
import { element } from './screen.js';

const MARKS = [
    { pattern: /\*\*(.+?)\*\*/, tag: 'strong' },
    { pattern: /\*(.+?)\*/, tag: 'em' },
    { pattern: /__(.+?)__/, tag: 'u' },
    { pattern: /~~(.+?)~~/, tag: 's' },
    { pattern: /`(.+?)`/, tag: 'code' },
    { pattern: /\[(.+?)\]\(((?:https:|mailto:)[^\s)]+)\)/, tag: 'a' }
];

// The text as a list of strings and elements; marks may sit inside one another.
function inline(text) {
    let first;
    for (const mark of MARKS) {
        const match = mark.pattern.exec(text);
        if (match && (!first || match.index < first.match.index)) first = { ...mark, match };
    }
    if (!first) return [text];
    const { tag, match } = first;
    const node = element(tag);
    node.append(...inline(match[1]));
    if (tag === 'a') Object.assign(node, { href: match[2], target: '_blank', rel: 'noopener' });
    return [text.slice(0, match.index), node, ...inline(text.slice(match.index + match[0].length))];
}

export function format(line) {
    if (line.startsWith('# ')) {
        const heading = element('span', 'terminal__heading');
        heading.append(...inline(line.slice(2)));
        return [heading];
    }
    return line.startsWith('- ') ? ['  • ', ...inline(line.slice(2))] : inline(line);
}
