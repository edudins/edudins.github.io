// The terminal window in the hero: an old machine with a menu bar, whose folders hold text files
// with live open data about Latvia from Eurostat, and a mail program.
import { FOLDERS, FILES, load } from './files.js';
import { charts, bar } from './charts.js';
import { createScreen, element } from './screen.js';
import { createMail } from './mail.js';

const BOOT = { steps: 24, every: 60 }; // the loading bar: how many steps, milliseconds each

const lang = document.documentElement.lang;
// The page carries its language's texts (from i18n/).
const text = JSON.parse(document.getElementById('terminal-text').textContent);
const chart = charts(text, lang);

const terminal = element('div', 'terminal');
// The bar asks to be clicked; once the window is in use it names the program. CSS picks one.
const titleBar = element('div', 'terminal__bar');
titleBar.append(element('span', 'terminal__idle', text.idle), element('span', 'terminal__name', text.title));
const body = element('div', 'terminal__body');
const menu = element('div', 'terminal__menu');
const view = element('div', 'terminal__view'); // what scrolls
const output = element('pre', 'terminal__output');
const content = element('span', 'terminal__screen');
const spoken = element('p', 'terminal__spoken');
spoken.setAttribute('aria-live', 'polite');
const source = element('a', 'terminal__source');
source.target = '_blank';
source.rel = 'noopener';
output.append(content);
view.append(output);

const screen = createScreen(view, content, spoken);
const mail = createMail(text.mail, screen);
let latest; // the file or program last asked for, so a slow answer can't overwrite a newer one
let booting; // the loading bar's timer

function button(className, label, action) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
}

// Stops what is running and marks what is now open.
function start(name) {
    latest = name;
    clearInterval(booting);
    screen.stop();
    source.style.visibility = 'hidden';
    source.hidden = name === 'mail'; // the mail has no source line to keep room for
    menu.querySelectorAll('[data-file]').forEach(node => {
        node.setAttribute('aria-pressed', node.dataset.file === name);
        node.closest('.terminal__folder')?.classList.toggle('terminal__folder--current',
            !!node.closest('.terminal__folder').querySelector('[aria-pressed="true"]'));
    });
}

// quiet: opened by the program itself, so screen readers aren't interrupted with it.
async function open(name, { quiet = false } = {}) {
    start(name);
    const [file, heading] = text.files[name];
    const folder = Object.keys(FOLDERS).find(key => FOLDERS[key].includes(name));
    const command = `$ cat ${text.folders[folder]}/${file}`;
    screen.show([command, text.loading]);
    try {
        const data = await load(name);
        if (latest !== name) return;
        const kind = FILES[name].chart;
        const year = kind === 'history' || kind === 'columns' ? '' : ` (${data.years.at(-1)})`;
        const lines = chart[kind](data);
        source.href = `https://ec.europa.eu/eurostat/databrowser/view/${data.dataset}/default/table`;
        source.textContent = `${text.source}: Eurostat, ${data.dataset}`;
        screen.type([command, `# ${heading}${year}`, '', ...lines], {
            from: command.length,
            quiet,
            done: () => { source.style.visibility = 'visible'; }
        });
    } catch (error) {
        console.warn(error);
        if (latest === name) screen.type([command, text.error, `# ${error.name}: ${error.message}`]);
    }
}

// ----- the menu bar -----

// Opens one folder's list of files (or none), and puts the cursor on an entry if asked.
function unfold(folder) {
    menu.querySelectorAll('.terminal__folder').forEach(node => {
        const expanded = node === folder;
        node.firstChild.setAttribute('aria-expanded', expanded);
        node.lastChild.hidden = !expanded;
    });
}

Object.entries(FOLDERS).forEach(([key, names]) => {
    const folder = element('div', 'terminal__folder');
    const list = element('div', 'terminal__dropdown');
    const title = button('terminal__title', `${text.folders[key]}/`, () => {
        const opening = list.hidden;
        unfold(opening ? folder : null);
        if (opening) (list.querySelector('[aria-pressed="true"]') || list.firstChild).focus();
    });
    title.setAttribute('aria-expanded', false);
    list.hidden = true;
    names.forEach(name => {
        const item = button('terminal__item', text.files[name][0], () => {
            unfold(null);
            title.focus();
            open(name);
        });
        item.dataset.file = name;
        list.append(item);
    });
    // Tabbing on to another button folds the list up.
    folder.addEventListener('focusout', event => {
        if (event.relatedTarget?.matches('button') && !folder.contains(event.relatedTarget)) unfold(null);
    });
    folder.append(title, list);
    menu.append(folder);
});

const mailButton = button('terminal__title', mail.label(), () => {
    unfold(null);
    start('mail');
    mail.inbox(() => { mailButton.textContent = mail.label(); });
});
mailButton.dataset.file = 'mail';
menu.append(mailButton);

document.addEventListener('click', event => {
    if (!event.target.closest('.terminal__folder')) unfold(null);
});

// ----- the keyboard -----

const hint = element('p', 'terminal__hint', text.keys); // shown while the window is in use
body.append(menu, view, source, hint, spoken);
terminal.append(titleBar, body);

// While the window has focus (clicked or tabbed into), these keys work the program instead of
// scrolling the page. Clicking outside, or Esc, gives the keyboard back to the page.
terminal.tabIndex = 0;
terminal.setAttribute('role', 'group');
terminal.setAttribute('aria-label', `${text.title}. ${text.keys}`);
terminal.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return; // leave browser shortcuts alone
    const { key, target } = event;
    const titles = [...menu.querySelectorAll('.terminal__title')];
    const folder = target.closest('.terminal__folder');
    const unfolded = menu.querySelector('.terminal__dropdown:not([hidden])');
    // where the cursor is in the bar: the focused entry, otherwise the one that is open
    let index = titles.indexOf(folder ? folder.firstChild : target);
    if (index < 0) {
        index = titles.findIndex(node => node === mailButton
            ? latest === 'mail'
            : node.parentNode.classList.contains('terminal__folder--current'));
    }
    index = Math.max(index, 0);

    // Moves through a list of buttons, round and round.
    const move = (buttons, by) => {
        const from = buttons.indexOf(document.activeElement);
        const to = from < 0 ? (by > 0 ? 0 : -1) : from + by;
        buttons.at(to % buttons.length).focus();
    };
    const goTo = to => {
        const title = titles.at(to % titles.length);
        title.focus();
        if (unfolded) unfold(title.parentNode.matches('.terminal__folder') ? title.parentNode : null);
    };
    const vertical = by => {
        const rows = [...content.querySelectorAll('[data-row]')]; // the inbox
        if (folder && unfolded) move([...unfolded.children], by);
        else if (folder && by > 0) target.closest('.terminal__folder').firstChild.click();
        else if (rows.length) move(rows, by);
        else view.scrollBy({ top: by * view.clientHeight / 4 });
    };
    const digit = Number(key); // 1, 2, 3… open that entry of the bar straight away

    if (key === 'ArrowLeft') goTo(index - 1);
    else if (key === 'ArrowRight') goTo(index + 1);
    else if (key === 'ArrowUp') vertical(-1);
    else if (key === 'ArrowDown') vertical(1);
    else if (key === 'PageUp') view.scrollBy({ top: -view.clientHeight });
    else if (key === 'PageDown') view.scrollBy({ top: view.clientHeight });
    else if (digit >= 1 && digit <= titles.length) {
        unfold(null);
        titles[digit - 1].focus();
        titles[digit - 1].click();
    } else if (key === 'Escape' && unfolded) {
        unfolded.parentNode.firstChild.focus();
        unfold(null);
    } else if (key === 'Escape') {
        document.activeElement.blur();
    } else if (target === terminal && (key === 'Enter' || key === ' ')) {
        titles[index].focus();
        titles[index].click();
    } else {
        return;
    }
    event.preventDefault();
});
// Some browsers don't focus a button on click, and a button that was clicked may be gone.
terminal.addEventListener('click', () => {
    if (!terminal.contains(document.activeElement)) terminal.focus({ preventScroll: true });
});
const slot = element('div', 'terminal-slot'); // holds the window's place on the page
slot.append(terminal);
document.querySelector('.hero').append(slot);

// The machine "starting up": a loading bar, while the first figures are really being fetched.
// Choosing anything cuts it short.
function boot(name) {
    let step = 0;
    let arrived = false;
    load(name).catch(() => {}).finally(() => { arrived = true; }); // open() reports a failure
    source.style.visibility = 'hidden';
    booting = setInterval(() => {
        const done = step / BOOT.steps;
        screen.show([
            '$ ./eurostat',
            '',
            `== ${text.title.toUpperCase()} ==`,
            '',
            `${text.connecting}…`,
            `${bar(done, 1)}  ${Math.round(done * 100)}%`
        ]);
        if (step < BOOT.steps) step++;
        else if (arrived) open(name, { quiet: true }); // open() stops this timer
    }, BOOT.every);
}

boot('it-jobs');
