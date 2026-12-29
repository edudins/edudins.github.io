// The files on the machine. Each one is a single Eurostat query and the kind of graph that shows it.
// Nothing is hard-coded, so new figures show up by themselves.
//
// To add a file: add it here and to a folder, then its name and heading in all of i18n/*.json.

export const FOLDERS = {
    it: ['it-jobs', 'it-history', 'women-in-it', 'young-in-it'],
    internet: ['internet-users', 'social-media', 'online-shopping', 'digital-skills'],
    ai: ['ai-companies', 'ai-growth', 'ai-people', 'cloud'],
    latvia: ['population', 'renewables', 'research']
};

// Companies with 10 or more staff, all business sectors.
const COMPANIES = 'unit=PC_ENT&size_emp=GE10&nace_r2=C10-S951_X_K';
const PEOPLE = 'unit=PC_IND&ind_type=IND_TOTAL';
const LV_AND_EU = 'geo=LV&geo=EU27_2020';

// chart: a function in charts.js. unit: what follows a figure. years: how many to ask for.
export const FILES = {
    'it-jobs': { chart: 'compare', dataset: 'isoc_sks_itspt', query: 'unit=PC_EMP' },
    'it-history': { chart: 'history', dataset: 'isoc_sks_itspt', query: `unit=PC_EMP&${LV_AND_EU}`, years: 12 },
    'women-in-it': { chart: 'waffle', dataset: 'isoc_sks_itsps', query: 'unit=PC&sex=F' },
    'young-in-it': { chart: 'compare', dataset: 'isoc_sks_itspa', query: 'unit=PC&age=Y15-34' },

    'internet-users': { chart: 'history', dataset: 'isoc_ci_ifp_iu', query: `indic_is=I_IU3&${PEOPLE}&${LV_AND_EU}`, years: 12 },
    'social-media': { chart: 'ranking', dataset: 'tin00127', query: 'indic_is=I_IUSNET' },
    'online-shopping': { chart: 'ranking', dataset: 'isoc_ec_ib20', query: `indic_is=I_BLT12&${PEOPLE}` },
    'digital-skills': { chart: 'waffle', dataset: 'isoc_sk_dskl_i21', query: `indic_is=I_DSK2_BAB&${PEOPLE}` },

    'ai-companies': { chart: 'compare', dataset: 'isoc_eb_ai', query: `indic_is=E_AI_TANY&${COMPANIES}` },
    'ai-growth': { chart: 'columns', dataset: 'isoc_eb_ai', query: `indic_is=E_AI_TANY&${COMPANIES}&geo=LV`, years: 6 },
    'ai-people': { chart: 'ranking', dataset: 'isoc_ai_iaiu', query: `indic_is=I_IUAI&${PEOPLE}` },
    'cloud': { chart: 'compare', dataset: 'isoc_cicce_use', query: `indic_is=E_CC&${COMPANIES}` },

    'population': { chart: 'history', dataset: 'demo_gind', query: 'indic_de=JAN&geo=LV', years: 12, unit: '' },
    'renewables': { chart: 'ranking', dataset: 'nrg_ind_ren', query: 'nrg_bal=REN&unit=PC' },
    'research': { chart: 'ranking', dataset: 'rd_e_gerdtot', query: 'sectperf=TOTAL&unit=PC_GDP' }
};

const SPARE_YEARS = 2; // asked for on top, in case the newest ones are only partly published

const API = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/';
const cache = new Map();

// Eurostat answers in JSON-stat: one flat list of values. Our queries fix every
// dimension except country and year, so a value's position is easy to work out.
export function load(name) {
    // The request is what's kept, so asking again while it runs doesn't send another.
    if (!cache.has(name)) {
        const request = fetchFile(name);
        request.catch(() => cache.delete(name)); // a failed one is tried again next time
        cache.set(name, request);
    }
    return cache.get(name);
}

async function fetchFile(name) {
    const { dataset, query, years: count = 1, unit = '%' } = FILES[name];
    const response = await fetch(`${API}${dataset}?${query}&lastTimePeriod=${count + SPARE_YEARS}`,
        { signal: AbortSignal.timeout?.(10000) }); // give up, rather than load for ever
    if (!response.ok) throw new Error(`Eurostat answered ${response.status}`);
    const data = await response.json();
    const places = data.dimension.geo.category.index;
    const all = Object.keys(data.dimension.time.category.index).sort();
    const at = (geo, year) => data.value[places[geo] * all.length + year];
    // End at the newest year that has Latvia's figure and, if the query has it, the EU's.
    const needed = ['LV', 'EU27_2020'].filter(geo => all.some((_, year) => at(geo, year) !== undefined));
    let end = all.length;
    while (end > 0 && !needed.every(geo => at(geo, end - 1) !== undefined)) end--;
    const first = Math.max(0, end - count);
    const years = all.slice(first, end);
    return {
        dataset,
        unit,
        years,
        value: (geo, year = years.length - 1) => at(geo, first + year)
    };
}
