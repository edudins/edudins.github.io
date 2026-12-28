// The terminal window in the hero: live open data about Latvia from Eurostat.
// Each command is one API query. Nothing is hard-coded, so new figures show up by themselves.
(function () {
    const API = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
    const EU = 'AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');
    const BAR_LENGTH = matchMedia('(max-width: 600px)').matches ? 8 : 16; // shorter on phones
    const TYPING = { characters: 2, every: 20 }; // characters per step, milliseconds between steps

    // To add a command: add its query here and its two texts to TEXT below.
    const COMMANDS = {
        'it-jobs': { dataset: 'isoc_sks_itspt', query: 'unit=PC_EMP&lastTimePeriod=1' },
        'women-in-it': { dataset: 'isoc_sks_itsps', query: 'unit=PC&sex=F&lastTimePeriod=1' },
        'ai-adoption': {
            dataset: 'isoc_eb_ai',
            query: 'indic_is=E_AI_TANY&unit=PC_ENT&size_emp=GE10&nace_r2=C10-S951_X_K&lastTimePeriod=1'
        },
        'population': { dataset: 'demo_gind', query: 'indic_de=JAN&geo=LV&lastTimePeriod=5', trend: true }
    };

    const TEXT = {
        lv: {
            idle: 'klikšķini šeit, lai lietotu tastatūru',
            keys: '←→ izvēlēties · Enter palaist · Esc iziet',
            connecting: 'savienojas ar Eurostat',
            title: 'Latvija skaitļos',
            'it-jobs': ['IT darbavietas', 'IT speciālisti, % no visiem nodarbinātajiem'],
            'women-in-it': ['sievietes IT', 'Sievietes starp IT speciālistiem'],
            'ai-adoption': ['MI uzņēmumos', 'Uzņēmumi (10+ darbinieki), kas izmanto MI'],
            'population': ['iedzīvotāji', 'Latvijas iedzīvotāji gada sākumā'],
            eu: 'ES vidēji', top: 'Līderis', loading: 'ielādē…', source: 'Avots',
            error: 'Neizdevās ielādēt datus. Mēģiniet vēlreiz.',
            rank: (place, total) => `Latvija: ${place}. vieta no ${total} ES valstīm`
        },
        en: {
            idle: 'click here to use the keyboard',
            keys: '←→ choose · Enter run · Esc leave',
            connecting: 'connecting to Eurostat',
            title: 'Latvia in numbers',
            'it-jobs': ['IT jobs', 'IT specialists, % of all employed people'],
            'women-in-it': ['women in IT', 'Women among IT specialists'],
            'ai-adoption': ['AI adoption', 'Companies (10+ staff) using AI'],
            'population': ['population', 'Population of Latvia at the start of the year'],
            eu: 'EU average', top: 'Leader', loading: 'loading…', source: 'Source',
            error: 'Could not load the data. Please try again.',
            rank: (place, total) => `Latvia ranks ${place} of ${total} EU countries`
        },
        de: {
            idle: 'hier klicken, um die Tastatur zu nutzen',
            keys: '←→ wählen · Enter starten · Esc verlassen',
            connecting: 'Verbindung zu Eurostat',
            title: 'Lettland in Zahlen',
            'it-jobs': ['IT-Jobs', 'IT-Fachkräfte, Anteil aller Erwerbstätigen'],
            'women-in-it': ['Frauen in der IT', 'Frauenanteil unter IT-Fachkräften'],
            'ai-adoption': ['KI-Nutzung', 'Unternehmen (ab 10 Beschäftigten), die KI nutzen'],
            'population': ['Bevölkerung', 'Einwohner Lettlands zum Jahresbeginn'],
            eu: 'EU-Schnitt', top: 'Spitze', loading: 'lädt…', source: 'Quelle',
            error: 'Daten konnten nicht geladen werden. Bitte erneut versuchen.',
            rank: (place, total) => `Lettland: Platz ${place} von ${total} EU-Ländern`
        },
        ru: {
            idle: 'нажмите здесь, чтобы управлять с клавиатуры',
            keys: '←→ выбор · Enter запуск · Esc выход',
            connecting: 'соединение с Eurostat',
            title: 'Латвия в цифрах',
            'it-jobs': ['работа в ИТ', 'ИТ-специалисты, доля всех занятых'],
            'women-in-it': ['женщины в ИТ', 'Женщины среди ИТ-специалистов'],
            'ai-adoption': ['ИИ в компаниях', 'Компании (от 10 сотрудников), использующие ИИ'],
            'population': ['население', 'Население Латвии на начало года'],
            eu: 'в среднем по ЕС', top: 'Лидер', loading: 'загрузка…', source: 'Источник',
            error: 'Не удалось загрузить данные. Попробуйте ещё раз.',
            rank: (place, total) => `Латвия: ${place}-е место из ${total} стран ЕС`
        }
    };

    const lang = document.documentElement.lang;
    const text = TEXT[lang];
    const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
    const country = new Intl.DisplayNames([lang], { type: 'region' });
    const cache = new Map();

    function element(tag, className, content) {
        const node = document.createElement(tag);
        node.className = className;
        if (content) node.textContent = content;
        return node;
    }

    // Eurostat answers in JSON-stat: one flat list of values. Our queries fix every
    // dimension except country and year, so a value's position is easy to work out.
    async function load(name) {
        if (cache.has(name)) return cache.get(name);
        const { dataset, query } = COMMANDS[name];
        const response = await fetch(`${API}${dataset}?${query}`);
        if (!response.ok) throw new Error(`Eurostat answered ${response.status}`);
        const data = await response.json();
        const places = data.dimension.geo.category.index;
        const years = Object.keys(data.dimension.time.category.index).sort();
        const result = {
            dataset,
            years,
            value: (geo, year = years.length - 1) => data.value[places[geo] * years.length + year]
        };
        cache.set(name, result);
        return result;
    }

    function bar(value, max) {
        const filled = Math.round(value / max * BAR_LENGTH);
        return '█'.repeat(filled) + '░'.repeat(BAR_LENGTH - filled);
    }

    // One chart row per [label, value, shown text].
    function chart(rows) {
        const max = Math.max(...rows.map(([, value]) => value));
        const width = Math.max(...rows.map(([label]) => label.length));
        return rows.map(([label, value, shown]) => `${label.padEnd(width)}  ${bar(value, max)}  ${shown}`);
    }

    // Latvia against the EU average and the leading country.
    function comparison(data) {
        const latvia = data.value('LV');
        if (latvia === undefined) throw new Error('No figure for Latvia');
        const ranked = EU.filter(geo => data.value(geo) !== undefined)
            .sort((a, b) => data.value(b) - data.value(a));
        const place = 1 + ranked.filter(geo => data.value(geo) > latvia).length;
        const rows = [['LV', latvia], [text.eu, data.value('EU27_2020')]];
        if (ranked[0] !== 'LV') {
            const geo = ranked[0] === 'EL' ? 'GR' : ranked[0]; // Eurostat's own code for Greece
            rows.push([`${text.top}: ${country.of(geo)}`, data.value(ranked[0])]);
        }
        return [
            ...chart(rows.map(([label, value]) => [label, value, `${number.format(value)}%`])),
            '',
            text.rank(place, ranked.length)
        ];
    }

    function trend(data) {
        return chart(data.years.map((year, i) => [year, data.value('LV', i), number.format(data.value('LV', i))]));
    }

    const terminal = element('div', 'terminal');
    const titleBar = element('div', 'terminal__bar', `eurostat: ${text.title}`);
    const body = element('div', 'terminal__body');
    const menu = element('div', 'terminal__menu');
    const output = element('pre', 'terminal__output');
    const source = element('a', 'terminal__source');
    // The typing is only for the eyes: screen readers get each whole answer at once.
    const screen = element('span', 'terminal__screen');
    const spoken = element('p', 'terminal__spoken');
    screen.setAttribute('aria-hidden', 'true');
    spoken.setAttribute('aria-live', 'polite');
    output.append(screen);
    source.target = '_blank';
    source.rel = 'noopener';

    let timer;

    // Writes the lines out as if typed, starting after the first `from` characters.
    function type(lines, from, done) {
        const content = lines.join('\n');
        let shown = from;
        clearInterval(timer);
        const step = () => {
            screen.textContent = content.slice(0, shown);
            if (shown >= content.length) {
                clearInterval(timer);
                spoken.textContent = content;
                done?.();
            }
            shown += TYPING.characters;
        };
        timer = setInterval(step, TYPING.every);
        step();
    }

    let latest; // the last command asked for, so a slow answer can't overwrite a newer one
    const BOOT = { steps: 24, every: 60 }; // the loading bar: how many steps, milliseconds each
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The program "starting up": a loading bar, while the first figures are really being fetched.
    // Choosing a command cuts it short.
    function boot(name) {
        if (calm) return run(name);
        let step = 0;
        let arrived = false;
        load(name).catch(() => {}).finally(() => { arrived = true; }); // run() reports a failure
        source.style.visibility = 'hidden';
        timer = setInterval(() => {
            const done = step / BOOT.steps;
            screen.textContent = [
                '$ ./eurostat',
                '',
                `== ${text.title.toUpperCase()} ==`,
                '',
                `${text.connecting}…`,
                `${bar(done, 1)}  ${Math.round(done * 100)}%`
            ].join('\n');
            if (step < BOOT.steps) step++;
            else if (arrived) run(name); // run() stops this timer
        }, BOOT.every);
    }

    async function run(name) {
        latest = name;
        menu.querySelectorAll('button').forEach(button => {
            button.setAttribute('aria-pressed', button.value === name);
        });
        const header = [`$ ${name}`, `# ${text[name][1]}`];
        clearInterval(timer);
        screen.textContent = [header[0], text.loading].join('\n');
        source.style.visibility = 'hidden';
        try {
            const data = await load(name);
            if (latest !== name) return;
            const year = COMMANDS[name].trend ? '' : ` (${data.years.at(-1)})`;
            const lines = COMMANDS[name].trend ? trend(data) : comparison(data);
            source.href = `https://ec.europa.eu/eurostat/databrowser/view/${data.dataset}/default/table`;
            source.textContent = `${text.source}: Eurostat, ${data.dataset}`;
            type([header[0], header[1] + year, '', ...lines], header[0].length,
                () => { source.style.visibility = 'visible'; });
        } catch (error) {
            console.warn(error);
            if (latest === name) type([header[0], text.error, `# ${error.name}: ${error.message}`], header[0].length);
        }
    }

    Object.keys(COMMANDS).forEach(name => {
        const button = element('button', 'terminal__command', text[name][0]);
        button.type = 'button';
        button.value = name;
        button.addEventListener('click', () => run(name));
        menu.append(button);
    });
    // Which keys work. CSS shows the one that fits: window in use or not.
    const hint = element('p', 'terminal__hint');
    hint.append(element('span', 'terminal__idle', text.idle), element('span', 'terminal__keys', text.keys));
    body.append(menu, output, source, hint, spoken);
    terminal.append(titleBar, body);

    // While the window has focus (clicked or tabbed into), these keys work the program instead of
    // scrolling the page. Clicking outside, or Esc, gives the keyboard back to the page.
    terminal.tabIndex = 0;
    terminal.setAttribute('role', 'group');
    terminal.setAttribute('aria-label', `${text.title}. ${text.keys}`);
    terminal.addEventListener('keydown', event => {
        if (event.ctrlKey || event.altKey || event.metaKey) return; // leave browser shortcuts alone
        const buttons = [...menu.children];
        // where the cursor is: the focused command, otherwise the one on screen
        let index = buttons.indexOf(document.activeElement);
        if (index < 0) index = buttons.findIndex(button => button.value === latest);
        index = Math.max(index, 0);
        const moves = {
            ArrowLeft: index - 1, ArrowUp: index - 1,
            ArrowRight: index + 1, ArrowDown: index + 1,
            Home: 0, End: buttons.length - 1
        };
        const digit = Number(event.key); // 1, 2, 3… run that command straight away
        if (event.key in moves) {
            buttons[(moves[event.key] + buttons.length) % buttons.length].focus();
        } else if (digit >= 1 && digit <= buttons.length) {
            buttons[digit - 1].focus();
            buttons[digit - 1].click();
        } else if (event.key === 'Escape') {
            document.activeElement.blur();
        } else if (event.target === terminal && (event.key === 'Enter' || event.key === ' ')) {
            buttons[index].click();
        } else {
            return;
        }
        event.preventDefault();
    });
    // Some browsers don't focus a button on click, so do it for them.
    terminal.addEventListener('click', () => {
        if (!terminal.contains(document.activeElement)) terminal.focus({ preventScroll: true });
    });
    document.querySelector('.hero').append(terminal);

    boot('it-jobs');
})();
