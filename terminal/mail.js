// The mail program. The messages are in i18n/*.json, under "terminal" → "mail": to add one,
// add it to all four files. markup.js lists the formatting a message's lines may use.
import { element } from './screen.js';
import { format } from './markup.js';

export function createMail(text, screen) {
    const { messages } = text;
    const unread = new Set(messages.keys());

    // The app's name, with the number of unread messages.
    const label = () => unread.size ? `${text.app} (${unread.size})` : text.app;

    function button(content, action) {
        const node = element('button', 'terminal__action', content);
        node.type = 'button';
        node.addEventListener('click', action);
        return node;
    }

    // A line of the inbox: the arrow keys move between these.
    function row(content, action) {
        const node = button(content, action);
        node.dataset.row = '';
        return node;
    }

    function inbox(changed) {
        const rows = messages.map((message, i) => [
            row(`${unread.has(i) ? '●' : ' '} ${message.date}  ${message.subject}`, () => open(i, changed))
        ]);
        screen.type([`$ ./${text.app}`, text.inbox.replace('{count}', messages.length), '', ...rows]);
    }

    function open(i, changed) {
        const { from, to, date, subject, body } = messages[i];
        unread.delete(i);
        changed();
        const back = button(text.back, () => inbox(changed));
        const terminal = document.activeElement?.closest('.terminal'); // had the cursor
        screen.type([
            [back],
            '',
            `${text.from}: ${from}`,
            `${text.to}: ${to}`,
            `${text.date}: ${date}`,
            `${text.subject}: ${subject}`,
            '─'.repeat(24),
            ...body.map(format)
        ], {
            // The focused row is gone: move the cursor on to the way back.
            done: () => { if (terminal && document.activeElement === terminal) back.focus({ preventScroll: true }); }
        });
    }

    return { label, inbox };
}
