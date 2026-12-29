// Text graphs. Each takes the data of one file and returns the lines to type; a line is a string,
// or a list of strings and elements where part of it is coloured.
import { element } from './screen.js';

const EU = 'AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');
const narrow = matchMedia('(max-width: 600px)').matches; // shorter graphs on phones
const BAR_LENGTH = narrow ? 8 : 16;

export function bar(value, max, length = BAR_LENGTH) {
    const filled = Math.round(value / max * length);
    return '█'.repeat(filled) + '░'.repeat(length - filled);
}

const mark = content => element('span', 'terminal__mark', content); // Latvia's colour

// Words and number formats in the page's language.
export function charts(text, lang) {
    const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
    const country = new Intl.DisplayNames([lang], { type: 'region' });
    const countryName = geo => country.of(geo === 'EL' ? 'GR' : geo); // Eurostat's own code for Greece

    // Latvia's latest figure, and its place among the EU countries (best first).
    function standing(data) {
        const latvia = data.value('LV');
        if (latvia === undefined) throw new Error('No figure for Latvia');
        const ranked = EU.filter(geo => data.value(geo) !== undefined)
            .sort((a, b) => data.value(b) - data.value(a));
        const place = 1 + ranked.filter(geo => data.value(geo) > latvia).length;
        const rank = text.rank.replace('{place}', place).replace('{total}', ranked.length);
        return { latvia, ranked, rank };
    }

    // One bar per [label, value], Latvia's coloured.
    function bars(rows, unit) {
        rows = rows.filter(([, value]) => value !== undefined);
        const max = Math.max(...rows.map(([, value]) => value));
        const width = Math.max(...rows.map(([label]) => label.length));
        return rows.map(([label, value, latvia]) => {
            const line = `${label.padEnd(width)}  ${bar(value, max)}  ${number.format(value)}${unit}`;
            return latvia ? [mark(line)] : line;
        });
    }

    return {
        // Latvia against the EU average and the leading country.
        compare(data) {
            const { latvia, ranked, rank } = standing(data);
            const rows = [['LV', latvia, true], [text.eu, data.value('EU27_2020')]];
            if (ranked[0] !== 'LV') rows.push([`${text.top}: ${countryName(ranked[0])}`, data.value(ranked[0])]);
            return [...bars(rows, data.unit), '', rank];
        },

        // Every EU country, with the average in its place among them.
        ranking(data) {
            const { rank } = standing(data);
            const rows = EU.filter(geo => data.value(geo) !== undefined)
                .map(geo => [countryName(geo), data.value(geo), geo === 'LV']);
            rows.push([`» ${text.eu}`, data.value('EU27_2020')]);
            rows.sort((a, b) => b[1] - a[1]);
            return [rank, '', ...bars(rows, data.unit)];
        },

        // A hundred squares, filled for Latvia's share.
        waffle(data) {
            const { latvia, rank } = standing(data);
            const filled = Math.round(latvia);
            const squares = Array.from({ length: 5 }, (_, row) => {
                const on = Math.max(0, Math.min(20, filled - row * 20));
                return [mark('■ '.repeat(on)), '□ '.repeat(20 - on)];
            });
            return [
                ...squares,
                '',
                [mark(`■ LV ${number.format(latvia)}${data.unit}`), ` · ${text.of100.replace('{value}', filled)}`],
                `${text.eu}: ${number.format(data.value('EU27_2020'))}${data.unit}`,
                rank
            ];
        },

        // Upright columns, one per year.
        columns(data) {
            const height = 7;
            const values = data.years.map((_, year) => data.value('LV', year));
            const max = Math.max(...values);
            const rows = Array.from({ length: height }, (_, i) => values.map(value =>
                Math.round(value / max * height) >= height - i ? ' ████ ' : '      '
            ).join(''));
            return [
                values.map(value => `${number.format(value)}${data.unit}`.padStart(5).padEnd(6)).join(''),
                ...rows.map(row => [mark(row)]),
                '──────'.repeat(values.length),
                data.years.map(year => ` ${year} `).join('')
            ];
        },

        // A line per year for Latvia (●) and, if the data has it, the EU average (○).
        history(data) {
            const height = 8;
            const first = Math.max(0, data.years.length - (narrow ? 8 : 12));
            const years = data.years.slice(first);
            const series = ['LV', 'EU27_2020']
                .map(geo => years.map((_, i) => data.value(geo, first + i)));
            const hasEu = series[1].some(value => value !== undefined);
            const all = series.flat().filter(value => value !== undefined);
            const min = Math.min(...all);
            const step = (Math.max(...all) - min) / (height - 1) || 1;
            const row = value => value === undefined ? -1 : Math.round((value - min) / step);
            const labels = Array.from({ length: height }, (_, i) => number.format(min + i * step));
            const width = Math.max(...labels.map(label => label.length));

            const lines = [];
            for (let y = height - 1; y >= 0; y--) {
                const cells = years.map((_, i) => {
                    const [latvia, eu] = series.map(values => row(values[i]) === y);
                    if (latvia) return mark(eu ? ' ◉ ' : ' ● ');
                    return eu ? ' ○ ' : '   ';
                });
                lines.push([`${labels[y].padStart(width)} ┤`, ...cells]);
            }
            const last = values => `${number.format(values.at(-1))}${data.unit}`;
            lines.push(`${' '.repeat(width)} └${'───'.repeat(years.length)}`);
            lines.push(`${' '.repeat(width)}  ${years.map(year => `'${year.slice(2)}`).join('')}`);
            lines.push('', [mark(`● LV ${last(series[0])}`), hasEu ? `   ○ ${text.eu} ${last(series[1])}` : '']);
            return lines;
        }
    };
}
