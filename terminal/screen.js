// The text screen: types lines out, keeping their colours and formatting.

const TYPING = { characters: 3, every: 20, steps: 150 }; // at least this fast, and done in this many steps

export function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
}

// view: the box that scrolls. screen: where the text goes. spoken: for screen readers.
export function createScreen(view, screen, spoken) {
    let timer;

    function stop() {
        clearInterval(timer);
    }

    // Shows lines at once (the loading messages).
    function show(lines) {
        stop();
        screen.replaceChildren(lines.join('\n'));
    }

    // Writes the lines out as if typed. The first `from` characters are there already.
    // The whole content is put on the screen first, emptied, and then filled in letter by letter.
    // quiet: not read out, as nobody asked for this text.
    function type(lines, { from = 0, follow = false, quiet = false, done } = {}) {
        stop();
        screen.replaceChildren(...lines.flatMap((line, i) => [i ? '\n' : '', ...[line].flat()]));
        const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
        const pieces = [];
        while (walker.nextNode()) pieces.push([walker.currentNode, walker.currentNode.data]);
        const content = screen.textContent;
        // Screen readers get the whole answer at once, not the typing.
        screen.setAttribute('aria-hidden', 'true');
        view.scrollTop = 0;

        let shown = from;
        const step = () => {
            let left = shown;
            for (const [node, full] of pieces) {
                node.data = full.slice(0, Math.max(0, left));
                left -= full.length;
            }
            if (follow) view.scrollTop = view.scrollHeight;
            if (shown >= content.length) {
                stop();
                screen.removeAttribute('aria-hidden');
                // without the characters the graphs are drawn with
                spoken.textContent = quiet ? '' : content.replace(/[█░■□─└┤]+/g, ' ');
                done?.();
            }
            shown += Math.max(TYPING.characters, Math.ceil(content.length / TYPING.steps));
        };
        timer = setInterval(step, TYPING.every);
        step();
    }

    return { show, type, stop };
}
