/**
 * Új és használt árak automatikus frissítése.
 *
 * Futtatás:  npm run db:sync-prices
 *            npm run db:sync-prices -- --dry-run   (csak kiírja, nem ír az adatbázisba)
 *            npm run db:sync-prices -- --only=gpu,ram   (csak a megadott táblák)
 *
 * Működés minden nem törölt alkatrészre:
 *   1. Új ár:     iPon, PCLand és Konzolvilág keresés (név alapján) → bolti árak összevonva
 *                 (az Árukereső/ÁrGép/Alza Cloudflare-védelem miatt nem érhető el scriptből)
 *   2. Használt:  HardverApró keresés (név alapján, típus-kategórián belül) → hirdetési árak;
 *                 ha nincs adat, csoportos becslés (pl. minden B550 / Micro-ATX alaplap)
 *   3. Szűrés:    csak releváns című találatok, kizáró kulcsszavak
 *                 (keresek, hibás, alkatrésznek, doboz, ...), kiugró értékek
 *                 (IQR + new_price-hoz viszonyított arány)
 *   4. Frissítés: a megmaradt árak MEDIÁNA, 100 Ft-ra kerekítve.
 *
 * Ha egy forrásnál nincs használható találat vagy hiba történik,
 * a meglévő érték változatlan marad (soha nem írunk NULL-t).
 *
 * Környezeti változók:
 *   DATABASE_URL             (kötelező)
 *   SYNC_DELAY_MS            kérések közti várakozás, alapértelmezés: 2500
 *   NEW_PRICE_SOURCES        új ár forrásai vesszővel (alapból mind: iPon,PCLand,Konzolvilág)
 *   HARDVERAPRO_SEARCH_URL   keresési URL-sablon, {q} helyére kerül a keresett név
 *   HARDVERAPRO_SESSION_WAIT_MS  várakozás, amíg a friss HardverApró munkamenet keresni enged (15000)
 */
import 'dotenv/config';
import * as cheerio from 'cheerio';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// ---------------------------------------------------------------------------
// Beállítások
// ---------------------------------------------------------------------------

const DRY_RUN = process.argv.includes('--dry-run');
/** --only=cpu,gpu → csak a felsorolt táblák (case, cpu, cpu_cooler, fan, gpu, mobo, psu, ram, storage). */
const ONLY = (process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length) ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const DELAY_MS = Number(process.env.SYNC_DELAY_MS ?? 2500);
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_LISTINGS = 40;

// __buying=0: "Keresem" (vételi) hirdetések nélkül; noiced=1: jegelt hirdetések nélkül;
// search_title=1: csak a hirdetés címében keres.
// {cat}: az alkatrész-típus HardverApró-kategóriája (lásd HARDVERAPRO_CATEGORIES).
const HARDVERAPRO_SEARCH_URL =
    process.env.HARDVERAPRO_SEARCH_URL ??
    'https://hardverapro.hu/aprok/hardver/{cat}/keres.php?stext={q}&search_exac=0&search_title=1&__buying=0&noiced=1';

/** Táblánként a HardverApró /aprok/hardver/<kategória>/ útvonala. */
const HARDVERAPRO_CATEGORIES: Record<string, string> = {
    case: 'haz_tapegyseg',
    psu: 'haz_tapegyseg',
    cpu: 'processzor',
    cpu_cooler: 'hutes',
    fan: 'hutes',
    gpu: 'videokartya',
    mobo: 'alaplap',
    ram: 'memoria',
    storage: 'merevlemez_ssd',
};

/** Csoportos becslésnél ennyi ár kell legalább az alcsoportban, különben a teljes csoportot használjuk. */
const MIN_SUBGROUP_SIZE = 3;

/**
 * A HardverApró egy friss munkamenetet (sid/vid süti) kb. 10–15 mp-ig nem enged keresni,
 * addig a keres.php a szűretlen listára irányít át. Ilyenkor ennyit várunk és újrapróbáljuk.
 */
const HARDVERAPRO_SESSION_WAIT_MS = Number(process.env.HARDVERAPRO_SESSION_WAIT_MS ?? 15_000);
const HARDVERAPRO_MAX_ATTEMPTS = 4;

const USER_AGENT =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

/**
 * Ezeket tartalmazó hirdetéseket/ajánlatokat eldobjuk (ékezet nélkül, kisbetűvel).
 * Teljes szavas egyezés, így pl. a "dobozos" (bolti dobozos) hirdetés NEM esik ki,
 * a "csak doboz" viszont igen.
 */
const EXCLUDED_KEYWORDS = [
    'keresek',
    'keresem',
    'keresunk',
    'veszek',
    'felvasarlas',
    'csere',
    'cserelnem',
    'hibas',
    'hibasan',
    'alkatresznek',
    'doboz',
    'dobozt',
    'dobozat',
    'ures doboz',
    'hutoborda',
    'hutobordat',
    'serult',
    'serulten',
    'torott',
    'javitasra',
    'nem mukodik',
    'nem mukodo',
    'defektes',
    'artifactol',
];

/** A használt ár ennyiszerese lehet a new_price-nak (ezen kívül kiugrónak tekintjük). */
const USED_RATIO_MIN = 0.2;
const USED_RATIO_MAX = 1.1;
/** Ha csak egyetlen használt hirdetés van, az legfeljebb az új ár ennyiszerese lehet. */
const USED_SINGLE_RATIO_MAX = 0.9;
/** A használt ár végső felső korlátja az (aktuális) új ár arányában – használt ne legyen drágább az újnál. */
const USED_FINAL_RATIO_MAX = 0.95;
/**
 * Kifutott termék: ha boltban nincs új ár, de legalább ennyi hirdetésből számolt használt ár
 * az új ár 90%-a fölé megy, a régi új ár elavult → új ár = használt ár / USED_TO_NEW_RATIO.
 */
const STALE_NEW_MIN_LISTINGS = 2;
const USED_TO_NEW_RATIO = 0.75;
/** Az új ár ennyiszerese lehet a korábbi new_price-nak. */
const NEW_RATIO_MIN = 0.3;
const NEW_RATIO_MAX = 3;
/** Ennél olcsóbb árat (Ft) nem tekintünk valósnak. */
const MIN_PRICE = 500;

// ---------------------------------------------------------------------------
// Segédfüggvények
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Kisbetű, ékezetek nélkül, csak betű/szám/szóköz. */
export function normalize(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/** "15 990 Ft", "59.990 Ft-tól", "45 000,- Ft" → szám; ha nincs ár: null. */
export function parsePrice(text: string): number | null {
    const match = text.replace(/[  ]/g, ' ').match(/(\d{1,3}(?:[ .]\d{3})+|\d+)\s*(?:,-)?\s*Ft/i);
    if (!match) return null;
    const value = Number(match[1].replace(/[ .]/g, ''));
    return Number.isFinite(value) && value >= MIN_PRICE ? value : null;
}

/** Többdarabos csomag ("3 darabos szett", "3db/cs", "Value Pack") – a csomagár nem darabár. */
export function isMultiPack(title: string): boolean {
    return / ([2-9] ?db|[2-9] darabos|value pack|[2-9] ?pack|[2-9]x ventilator|szett) /.test(` ${normalize(title)} `);
}

export function containsExcludedKeyword(title: string): boolean {
    const t = ` ${normalize(title)} `;
    return EXCLUDED_KEYWORDS.some((kw) => t.includes(` ${kw} `));
}

/**
 * Releváns-e a találat címe az alkatrész nevére:
 * minden számot tartalmazó token (típusszám, pl. "5600x", "3060") szerepeljen,
 * a többi (szöveges) tokennek legalább a fele (lefelé kerekítve) szerepeljen.
 * A gyártó neve opcionális. Pl. "Intel Core i5-12400F" ↔ "i5-12400F eladó" egyezik.
 * További szabályok:
 *  - `requiredTokens` (pl. RAM-nál "ddr4") mindegyikének szerepelnie kell,
 *  - ha a címben olyan változatjelző van (Ti, Super, XT…), ami a névben nincs, az más termék
 *    (pl. "RTX 3060" ≠ "RTX 3060 Ti").
 */
/**
 * Változatjelzők: ha a név és a cím közül csak az egyikben szerepel, az más termék
 * (pl. "RTX 3060" ≠ "RTX 3060 Ti", "980 Pro" ≠ "980", "Pure Rock 2" ≠ "Pure Rock Slim 2",
 * "Arctic P12" ≠ "Arctic P12 A-RGB").
 */
/** Típusszám után külön szóként is előforduló végződések ("5600 X", "3060 Ti"). */
const SPACED_MODEL_SUFFIXES = ['x', 'xt', 'xtx', 'x3d', 'g', 'gt', 'f', 'k', 'kf', 'ks', 'ti'];

const VARIANT_SUFFIXES = [
    'ti', 'super', 'xt', 'xtx', 'gre',
    'pro', 'plus', 'evo', 'max', 'ultra', 'elite', 'slim', 'mini', 'lite', 'rgb', 'argb',
];

export function isRelevant(
    title: string,
    name: string,
    manufacturer: string,
    requiredTokens: string[] = [],
): boolean {
    const rawTokens = normalize(title).split(' ');
    const titleTokens = new Set(rawTokens);
    // Egybeírt típusszámokhoz a szomszédos tokenpárok is (pl. "rm 650x" → "rm650x").
    // Teljes tokenegyezés kell, így az "5600xt" NEM egyezik az "5600x"-szel.
    const matchable = new Set(rawTokens);
    for (let i = 0; i + 1 < rawTokens.length; i++) matchable.add(rawTokens[i] + rawTokens[i + 1]);
    const maker = new Set(normalize(manufacturer).split(' '));
    const nameTokens = new Set(normalize(name).split(' '));
    const tokens = [...nameTokens].filter((t) => t && !maker.has(t));

    // "a-rgb" → "a rgb" normalizálás után; az "argb"-t és az "rgb"-t egy jelzőnek vesszük.
    const hasVariant = (set: Set<string>, v: string) =>
        v === 'rgb' || v === 'argb' ? set.has('rgb') || set.has('argb') : set.has(v);
    if (VARIANT_SUFFIXES.some((v) => hasVariant(titleTokens, v) !== hasVariant(nameTokens, v))) return false;
    // Kötelező tokenek; "a|b" alakban alternatívák is megadhatók (pl. "3200|3200mhz").
    if (!requiredTokens.every((t) => t.split('|').some((alt) => matchable.has(alt)))) return false;

    const modelTokens = tokens.filter((t) => /\d/.test(t));
    const wordTokens = tokens.filter((t) => !/\d/.test(t));

    // Külön szóba írt típusvégződés: az "5600 X" / "5600 G" NEM egyezik az "5600"-zal.
    for (let i = 0; i + 1 < rawTokens.length; i++) {
        const [t, s] = [rawTokens[i], rawTokens[i + 1]];
        if (/\d$/.test(t) && modelTokens.includes(t) && SPACED_MODEL_SUFFIXES.includes(s) && !nameTokens.has(s)) {
            return false;
        }
    }

    // A típusszám lehet egybeírva is (pl. "i5 12400f" vs "i5-12400F").
    const modelOk = modelTokens.every((t) => matchable.has(t));
    if (!modelOk) return false;
    if (modelTokens.length === 0 && wordTokens.length === 0) return false;
    const hits = wordTokens.filter((t) => titleTokens.has(t)).length;
    // Típusszám nélküli névnél minden szónak szerepelnie kell.
    const required = modelTokens.length > 0 ? Math.floor(wordTokens.length / 2) : wordTokens.length;
    return hits >= required;
}

/** Van-e a névben (gyártón kívül) számot tartalmazó típusjel, pl. "5600X", "B550M", "4000D". */
export const hasModelNumber = (name: string) => /\d/.test(name);

/**
 * A bolti cím tartalmazza-e a gyártó nevét. Típusszám nélküli neveknél (pl. "Fractal Design Terra")
 * a gyártónév nélküli keresés különben más termékeket is elfogadna (pl. a "Terra Mystica" társasjátékot).
 */
export function mentionsManufacturer(title: string, manufacturer: string): boolean {
    const titleTokens = new Set(normalize(title).split(' '));
    return normalize(manufacturer)
        .split(' ')
        .filter(Boolean)
        .some((t) => titleTokens.has(t));
}

export function quantile(sorted: number[], q: number): number {
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** IQR alapú kiugróérték-szűrés (legalább 4 elemnél). */
export function removeOutliersIqr(values: number[]): number[] {
    if (values.length < 4) return values;
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const low = q1 - 1.5 * iqr;
    const high = q3 + 1.5 * iqr;
    return sorted.filter((v) => v >= low && v <= high);
}

export function median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return quantile(sorted, 0.5);
}

export const roundTo100 = (value: number) => Math.round(value / 100) * 100;

// ---------------------------------------------------------------------------
// Lekérés és HTML feldolgozás
// ---------------------------------------------------------------------------

interface Listing {
    title: string;
    price: number;
}

/**
 * Egyszerű, domainenkénti süti-tároló. A HardverApró keresése csak érvényes munkamenettel
 * működik, amit egy hardverapro.hu → auth.rios.hu → hardverapro.hu átirányítási lánc állít be,
 * ezért a sütiket a redirectek között is kezelni kell.
 */
export class CookieJar {
    private readonly store = new Map<string, Map<string, string>>();

    update(requestUrl: URL, headers: Headers): void {
        for (const raw of headers.getSetCookie()) {
            const [pair, ...attrs] = raw.split(';').map((s) => s.trim());
            const eqIdx = pair.indexOf('=');
            if (eqIdx <= 0) continue;
            const name = pair.slice(0, eqIdx);
            const value = pair.slice(eqIdx + 1);

            let domain = requestUrl.hostname;
            let expired = value === '';
            for (const attr of attrs) {
                const [key, val = ''] = attr.split('=');
                const k = key.toLowerCase();
                if (k === 'domain' && val) domain = val.replace(/^\./, '').toLowerCase();
                if (k === 'expires' && Date.parse(val) < Date.now()) expired = true;
                if (k === 'max-age' && Number(val) <= 0) expired = true;
            }

            const cookies = this.store.get(domain) ?? new Map<string, string>();
            if (expired) cookies.delete(name);
            else cookies.set(name, value);
            this.store.set(domain, cookies);
        }
    }

    header(url: URL): string {
        const host = url.hostname.toLowerCase();
        const parts: string[] = [];
        for (const [domain, cookies] of this.store) {
            if (host === domain || host.endsWith(`.${domain}`)) {
                for (const [name, value] of cookies) parts.push(`${name}=${value}`);
            }
        }
        return parts.join('; ');
    }
}

const cookieJar = new CookieJar();

/** HTML lekérése sütikezeléssel és kézi redirect-követéssel; visszaadja a végső URL-t is. */
async function fetchHtml(url: string): Promise<{ html: string; finalUrl: URL }> {
    let current = new URL(url);
    for (let hop = 0; hop < 10; hop++) {
        const cookie = cookieJar.header(current);
        const doFetch = () =>
            fetch(current, {
                headers: {
                    'User-Agent': USER_AGENT,
                    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'Accept-Language': 'hu-HU,hu;q=0.9,en;q=0.8',
                    ...(cookie ? { Cookie: cookie } : {}),
                },
                redirect: 'manual',
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });
        let res: Response;
        try {
            res = await doFetch();
        } catch {
            // Átmeneti hálózati hiba (pl. "fetch failed", időtúllépés): egyszer újrapróbáljuk.
            await sleep(3000);
            res = await doFetch();
        }
        cookieJar.update(current, res.headers);

        const location = res.headers.get('location');
        if (res.status >= 300 && res.status < 400 && location) {
            await res.body?.cancel();
            current = new URL(location, current);
            continue;
        }
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} (${current.origin}${current.pathname})`);
        }
        return { html: await res.text(), finalUrl: current };
    }
    throw new Error(`Túl sok átirányítás (${url})`);
}

const buildUrl = (template: string, query: string, category = '') =>
    template.replace('{q}', encodeURIComponent(query)).replace('{cat}/', category ? `${category}/` : '');

// ---------------------------------------------------------------------------
// Új árak forrásai (webáruházak keresési találatai)
// ---------------------------------------------------------------------------

/** Az elem szövegében lévő összes Ft-ár közül a legkisebb (akciós ár esetén az akciós). */
function lowestPrice(text: string): number | null {
    const prices = [...text.replace(/[  ]/g, ' ').matchAll(/(\d{1,3}(?:[ .]\d{3})+|\d+)\s*Ft/gi)]
        .map((m) => Number(m[1].replace(/[ .]/g, '')))
        .filter((p) => p >= MIN_PRICE);
    return prices.length ? Math.min(...prices) : null;
}

/**
 * iPon: a keresési oldal (Next.js) a találatokat JSON-ként beágyazza:
 * initialData → items[] → { name, price }.
 */
export function parseIpon(html: string): Listing[] {
    const listings: Listing[] = [];
    // A JSON egy JS-sztringben van, ezért az idézőjelek \" alakban szerepelnek.
    const re = /\\"id\\":\d+,\\"name\\":\\"((?:[^"\\]|\\\\.)*?)\\",\\"price\\":(\d+)/g;
    for (const m of html.matchAll(re)) {
        const title = m[1].replace(/\\\\(.)/g, '$1').trim();
        const price = Number(m[2]);
        if (title && price >= MIN_PRICE) listings.push({ title, price });
    }
    return dedupe(listings).slice(0, MAX_LISTINGS);
}

/** A kártya leghosszabb szövegű linkje a terméknév (a "Kedvencekbe" stb. gombok rövidek). */
function longestLinkText($: cheerio.CheerioAPI, card: ReturnType<cheerio.CheerioAPI>): string {
    return card
        .find('a')
        .toArray()
        .map((a) => $(a).text().replace(/\s+/g, ' ').trim())
        .reduce((best, t) => (t.length > best.length ? t : best), '');
}

/** PCLand (ShopRenter): .product-card-body → termék link + .product-price. */
export function parsePcland(html: string): Listing[] {
    const $ = cheerio.load(html);
    const listings: Listing[] = [];
    $('.product-card-body').each((_, el) => {
        const card = $(el);
        const title = longestLinkText($, card);
        const price = lowestPrice(card.find('.product-price').text());
        if (title && price) listings.push({ title, price });
    });
    return dedupe(listings).slice(0, MAX_LISTINGS);
}

/** Konzolvilág: article.card → termék link + .now (bruttó ár). */
export function parseKonzolvilag(html: string): Listing[] {
    const $ = cheerio.load(html);
    const listings: Listing[] = [];
    $('article.card').each((_, el) => {
        const card = $(el);
        const title = longestLinkText($, card);
        const price = lowestPrice(`${card.find('.now').first().text()} Ft`);
        if (title && price) listings.push({ title, price });
    });
    return dedupe(listings).slice(0, MAX_LISTINGS);
}

/** Komplett gép / laptop, amelynek a nevében csak alkatrészként szerepel a keresett típus. */
export const isCompleteSystem = (title: string) =>
    / (gamer pc|gaming pc|pc konfiguracio|konfiguracio|szamitogep|notebook|laptop|asztali gep) /.test(
        ` ${normalize(title)} `,
    );

interface NewPriceSource {
    name: string;
    url: (query: string) => string;
    parse: (html: string) => Listing[];
}

/** Árukereső/ÁrGép/Alza Cloudflare-védelem miatt nem használható, ezek a boltok sima HTTP-vel elérhetők. */
const ALL_NEW_PRICE_SOURCES: NewPriceSource[] = [
    {
        name: 'iPon',
        url: (q) => `https://ipon.hu/kereses/shop?keyword=${encodeURIComponent(q)}`,
        parse: parseIpon,
    },
    {
        name: 'PCLand',
        url: (q) => `https://pcland.hu/index.php?route=product/list&keyword=${encodeURIComponent(q)}`,
        parse: parsePcland,
    },
    {
        name: 'Konzolvilág',
        url: (q) => `https://www.konzolvilag.hu/mind/keres/${encodeURIComponent(q).replace(/%20/g, '+')}`,
        parse: parseKonzolvilag,
    },
];

/** NEW_PRICE_SOURCES=iPon,PCLand formában szűkíthető (alapból mind). */
const enabledSources = (process.env.NEW_PRICE_SOURCES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const NEW_PRICE_SOURCES = enabledSources.length
    ? ALL_NEW_PRICE_SOURCES.filter((s) => enabledSources.includes(s.name))
    : ALL_NEW_PRICE_SOURCES;

/** HardverApró hirdetéslista: li.media elemek, cím + ár. */
export function parseHardverapro(html: string): Listing[] {
    const $ = cheerio.load(html);
    const listings: Listing[] = [];
    $('li.media').each((_, el) => {
        const item = $(el);
        const title = item.find('.uad-col-title h1 a, .uad-title a').first().text().trim();
        const price = parsePrice(item.find('.uad-col-price .uad-price, .uad-price').first().text());
        if (title && price) listings.push({ title, price });
    });
    return dedupe(listings).slice(0, MAX_LISTINGS);
}

function dedupe(listings: Listing[]): Listing[] {
    const seen = new Set<string>();
    return listings.filter((l) => {
        const key = `${l.title}|${l.price}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

// ---------------------------------------------------------------------------
// Árszámítás
// ---------------------------------------------------------------------------

interface Component {
    id: number;
    name: string;
    manufacturer: string;
    newPrice: number | null;
    usedPrice: number | null;
    /** Kategóriafüggő kötelező tokenek a találat címében (pl. RAM: "ddr4"). */
    requiredTokens?: string[];
    /** HardverApró kategória (pl. "alaplap"). */
    category: string;
    /** Csoportos használtár-becsléshez (ha a konkrét típusra nincs adat). */
    group: UsedGroup | null;
}

/**
 * Releváns, kizáró kulcsszó nélküli találatok → arány- és IQR-szűrés → medián.
 * `reference` megadása esetén csak a [minRatio, maxRatio] × reference közé eső árak maradnak.
 */
export function computePrice(
    listings: Listing[],
    component: Pick<Component, 'name' | 'manufacturer' | 'requiredTokens'>,
    reference: number | null,
    minRatio: number,
    maxRatio: number,
    singleMaxRatio = maxRatio,
): number | null {
    return computePriceDetailed(listings, component, reference, minRatio, maxRatio, singleMaxRatio).price;
}

/**
 * Mint a computePrice, de a felhasznált árak számát is visszaadja.
 * `singleMaxRatio`: ha csak EGY ár marad, annak szigorúbb felső korlátja (egyetlen hirdetés
 * könnyen félrevezető, pl. több terméket együtt áruló hirdetés).
 */
export function computePriceDetailed(
    listings: Listing[],
    component: Pick<Component, 'name' | 'manufacturer' | 'requiredTokens'>,
    reference: number | null,
    minRatio: number,
    maxRatio: number,
    singleMaxRatio = maxRatio,
): { price: number | null; count: number } {
    let prices = listings
        .filter((l) => isRelevant(l.title, component.name, component.manufacturer, component.requiredTokens))
        .filter((l) => !containsExcludedKeyword(l.title) && !isMultiPack(l.title))
        .map((l) => l.price);

    if (reference && reference > 0) {
        prices = prices.filter((p) => p >= reference * minRatio && p <= reference * maxRatio);
        if (prices.length === 1 && prices[0] > reference * singleMaxRatio) prices = [];
    }
    prices = removeOutliersIqr(prices);

    const m = median(prices);
    return { price: m === null ? null : roundTo100(m), count: prices.length };
}

/**
 * Új ár: minden boltban rákeres a névre, a releváns találatok árait összevonja, majd medián.
 * Egy bolt hibája nem állítja meg a többit; ha egyik sem ad használható árat, null (a régi ár marad).
 */
async function fetchNewPrice(component: Component): Promise<{ price: number | null; errors: number }> {
    const all: Listing[] = [];
    const perSource: string[] = [];
    let errors = 0;

    // A boltok keresője is minden szót megkövetel; ha a teljes névre nincs releváns találat,
    // gyártónév nélkül is keresünk (pl. "NVIDIA GeForce RTX 3060" → "GeForce RTX 3060").
    const queries = [...new Set([component.name, nameWithoutManufacturer(component)])].filter(Boolean);

    for (const [i, source] of NEW_PRICE_SOURCES.entries()) {
        if (i > 0) await sleep(DELAY_MS);
        try {
            let relevant: Listing[] = [];
            let listings: Listing[] = [];
            for (const [qi, query] of queries.entries()) {
                if (qi > 0) await sleep(DELAY_MS);
                const { html } = await fetchHtml(source.url(query));
                listings = source.parse(html);
                relevant = listings.filter(
                    (l) =>
                        isRelevant(l.title, component.name, component.manufacturer, component.requiredTokens) &&
                        !isCompleteSystem(l.title) &&
                        (hasModelNumber(component.name) || mentionsManufacturer(l.title, component.manufacturer)),
                );
                if (relevant.length > 0) break;
            }
            all.push(...relevant);
            perSource.push(`${source.name} ${relevant.length}/${listings.length}`);
        } catch (err) {
            errors++;
            perSource.push(`${source.name} hiba`);
            console.warn(`    ! ${source.name}: ${(err as Error).message}`);
        }
    }

    const price = computePrice(all, component, component.newPrice, NEW_RATIO_MIN, NEW_RATIO_MAX);
    console.log(`    Boltok (${perSource.join(', ')}) → medián ${fmt(price)}`);
    return { price, errors };
}

/**
 * HardverApró keresés. Ha a szerver a keresés helyett a hirdetéslistára irányít át
 * (még nem "érett" munkamenet), vár és újrapróbálja; a szűretlen listát soha nem dolgozzuk fel.
 */
export async function fetchHardveraproListings(query: string, category: string): Promise<Listing[]> {
    const url = buildUrl(HARDVERAPRO_SEARCH_URL, query, category);
    for (let attempt = 1; attempt <= HARDVERAPRO_MAX_ATTEMPTS; attempt++) {
        const { html, finalUrl } = await fetchHtml(url);
        if (finalUrl.pathname.endsWith('/keres.php')) {
            return parseHardverapro(html);
        }
        if (attempt < HARDVERAPRO_MAX_ATTEMPTS) {
            console.log(
                `    (HardverApró: a munkamenet még nem keres, ${HARDVERAPRO_SESSION_WAIT_MS / 1000} mp várakozás – ${attempt}. próbálkozás)`,
            );
            await sleep(HARDVERAPRO_SESSION_WAIT_MS);
        }
    }
    throw new Error('a HardverApró keresés a hirdetéslistára irányított át (nincs érvényes munkamenet)');
}

/** A név a gyártó nélkül (pl. "NVIDIA GeForce RTX 3060" → "GeForce RTX 3060"). */
function nameWithoutManufacturer(component: Component): string {
    const maker = new Set(normalize(component.manufacturer).split(' '));
    return component.name
        .split(/\s+/)
        .filter((word) => !maker.has(normalize(word)))
        .join(' ');
}

// ---------------------------------------------------------------------------
// Csoportos használt ár (ha a konkrét típusra nincs használható hirdetés)
// ---------------------------------------------------------------------------

/**
 * Hasonló alkatrészek csoportja, pl. "minden B550 alaplap", azon belül "Micro-ATX".
 * - `query`: HardverApró keresőkifejezés
 * - `matches`: a hirdetés a csoportba tartozik-e
 * - `subgroup`: szűkebb alcsoport; csak akkor használjuk, ha legalább MIN_SUBGROUP_SIZE ár van benne
 */
export interface UsedGroup {
    label: string;
    query: string;
    matches: (title: string) => boolean;
    /** `required`: ha az alcsoportban kevés az adat, NEM esünk vissza a teljes csoportra (pl. táp: noname vs. Gold). */
    subgroup?: { label: string; matches: (title: string) => boolean; required?: boolean };
}

/**
 * Csoportos becslésnél a használt ár legfeljebb a new_price ennyiszerese lehet: a csoportban
 * drágább/prémium típusok is vannak, ezek ne húzzák a használt árat az új ár fölé.
 */
const GROUP_USED_RATIO_MAX = 0.9;
/**
 * A csoportos becslés alsó korlátja az új ár arányában: a csoport (pl. minden B650 alaplap)
 * mediánja a prémium típusokat (pl. ROG STRIX ITX) alulbecsülné.
 */
const GROUP_USED_RATIO_FLOOR = 0.5;

type FormFactor = 'atx' | 'matx' | 'itx' | 'eatx';

/** Formátum felismerése szövegből ("Micro-ATX", "mATX", "B550M", "Mini-ITX", "B550I"...). */
export function detectFormFactor(text: string, chipset?: string): FormFactor | null {
    const t = ` ${normalize(text)} `;
    if (/ (mini itx|itx|mitx) /.test(t)) return 'itx';
    if (/ (micro atx|matx|m atx|uatx) /.test(t)) return 'matx';
    if (/ (e atx|eatx) /.test(t)) return 'eatx';
    if (/ atx /.test(t)) return 'atx';
    if (chipset) {
        // A lapkakészlet utótagja is jelzi a formátumot: B550M → mATX, B550I → ITX, B550 → ATX.
        const m = t.match(new RegExp(` ${chipset.toLowerCase()}([a-z]?) `));
        if (m) return m[1] === 'm' ? 'matx' : m[1] === 'i' ? 'itx' : 'atx';
    }
    return null;
}

const FORM_FACTOR_LABEL: Record<FormFactor, string> = { atx: 'ATX', matx: 'Micro-ATX', itx: 'Mini-ITX', eatx: 'E-ATX' };

/** A címben szereplő memória-kapacitások GB-ban ("16GB", "2x8GB", "32 GB", "2x16GB" → 32). */
export function capacitiesGb(title: string): number[] {
    const t = normalize(title);
    const result: number[] = [];
    for (const m of t.matchAll(/(?:(\d+) ?x ?)?(\d+) ?gb\b/g)) {
        result.push((m[1] ? Number(m[1]) : 1) * Number(m[2]));
    }
    return result;
}

/** Szett/csomag hirdetés ("5600X + B550M"); a "80+ Gold" vagy "(+gari)" NEM szett. */
export const isBundle = (title: string) =>
    /\s\+\s/.test(title) || / (szett|combo|csomag) /.test(` ${normalize(title)} `);

/** A címben említett különböző tárhely-kapacitások ("1TB", "512 GB", "1.5TB"). */
function storageCapacities(title: string): Set<string> {
    const t = title.toLowerCase().replace(',', '.');
    return new Set([...t.matchAll(/(\d+(?:\.\d+)?)\s?(tb|gb)\b/g)].map((m) => `${m[1]}${m[2]}`));
}

/** A tábla sora alapján a csoport meghatározása; ahol nincs értelmes csoport, null. */
export function buildUsedGroup(label: string, row: Record<string, unknown>): UsedGroup | null {
    const name = String(row.name ?? '');
    const joined = (title: string) => normalize(title).replace(/ /g, '');

    switch (label) {
        case 'mobo': {
            const chipset = name.match(/\b([ABHXZ]\d{3})[A-Z]?\b/i)?.[1]?.toUpperCase();
            if (!chipset) return null;
            const ff = detectFormFactor(String(row.formFactor ?? ''));
            const chip = chipset.toLowerCase();
            return {
                label: chipset,
                query: chipset,
                matches: (title) => new RegExp(`(^| )${chip}[a-z]?( |$)`).test(normalize(title)),
                subgroup: ff
                    ? { label: FORM_FACTOR_LABEL[ff], matches: (title) => detectFormFactor(title, chipset) === ff }
                    : undefined,
            };
        }
        case 'ram': {
            const gen = Number(row.ddrGeneration);
            const total = Number(row.moduleCapacityGb) * Number(row.moduleCount);
            if (!gen || !total) return null;
            return {
                label: `DDR${gen} ${total}GB`,
                query: `DDR${gen} ${total}GB`,
                // A legnagyobb kapacitás a címben pontosan a keresett legyen (a 2x16GB kit ≠ 16GB).
                matches: (title) =>
                    joined(title).includes(`ddr${gen}`) && Math.max(0, ...capacitiesGb(title)) === total,
            };
        }
        case 'storage': {
            const cap = Number(row.capacityGb);
            if (!cap) return null;
            const capLabel = cap >= 1000 ? `${Math.round(cap / 100) / 10}TB` : `${cap}GB`;
            const iface = normalize(String(row.interfaceType ?? ''));
            const kind = /pcie|nvme/.test(iface) ? 'NVMe' : String(row.type ?? 'SSD');
            return {
                label: `${capLabel} ${kind}`,
                query: `${capLabel} ${kind}`,
                matches: (title) => {
                    const t = ` ${normalize(title)} `;
                    const caps = storageCapacities(title);
                    // Pontosan egy kapacitás szerepeljen, és az a keresett legyen
                    // (a "128gb 256gb 1tb 2tb" gyűjtőhirdetés kiesik).
                    return caps.size === 1 && caps.has(capLabel.toLowerCase()) && t.includes(` ${kind.toLowerCase()} `);
                },
            };
        }
        case 'psu': {
            const watt = Number(row.wattage);
            if (!watt) return null;
            const rating = normalize(String(row.efficiencyRating ?? '')).match(/titanium|platinum|gold|silver|bronze/)?.[0];
            return {
                label: `${watt}W`,
                query: `${watt}W`,
                matches: (title) => ` ${normalize(title)} `.includes(` ${watt}w `),
                // Tápnál a minőség miatt kötelező az azonos hatásfok-besorolás.
                subgroup: rating
                    ? { label: `80+ ${rating}`, matches: (title) => normalize(title).includes(rating), required: true }
                    : undefined,
            };
        }
        case 'gpu': {
            const series = String(row.series ?? '');
            if (!/\d/.test(series)) return null;
            return {
                label: series,
                query: series,
                matches: (title) => isRelevant(title, series, ''),
            };
        }
        default:
            // CPU-nál a konkrét típus számít; ház/hűtő/ventilátor túl vegyes a csoportosításhoz.
            return null;
    }
}

/** Csoportos medián: csoport → szettek/kizáró szavak ki → arányszűrés → (alcsoport) → IQR → medián. */
export function computeGroupPrice(
    listings: Listing[],
    group: UsedGroup,
    reference: number | null,
): { price: number | null; scope: string; count: number } {
    const candidates = listings.filter(
        (l) =>
            group.matches(l.title) &&
            !isBundle(l.title) &&
            !containsExcludedKeyword(l.title) &&
            (!reference || (l.price >= reference * USED_RATIO_MIN && l.price <= reference * GROUP_USED_RATIO_MAX)),
    );

    let chosen = candidates;
    let scope = group.label;
    if (group.subgroup) {
        const sub = candidates.filter((l) => group.subgroup!.matches(l.title));
        if (sub.length >= MIN_SUBGROUP_SIZE) {
            chosen = sub;
            scope = `${group.label} / ${group.subgroup.label}`;
        } else if (group.subgroup.required) {
            return { price: null, scope: `${group.label} / ${group.subgroup.label} (kevés adat)`, count: sub.length };
        }
    }

    const prices = removeOutliersIqr(chosen.map((l) => l.price));
    let m = median(prices);
    if (m !== null && reference && m < reference * GROUP_USED_RATIO_FLOOR) {
        m = reference * GROUP_USED_RATIO_FLOOR;
        scope += ` (az új ár ${GROUP_USED_RATIO_FLOOR * 100}%-ára emelve)`;
    }
    return { price: m === null ? null : roundTo100(m), scope, count: prices.length };
}

async function fetchUsedPrice(
    component: Component,
    newPrice: number | null,
): Promise<{ price: number | null; count: number; specific: boolean }> {
    // 1) Konkrét típus. A HardverApró a kifejezés minden szavát megköveteli a címben;
    //    a gyártót a hirdetők gyakran elhagyják, ezért találat nélkül gyártónév nélkül is megpróbáljuk.
    let listings = await fetchHardveraproListings(component.name, component.category);
    const shortQuery = nameWithoutManufacturer(component);
    if (listings.length === 0 && shortQuery && shortQuery !== component.name) {
        await sleep(DELAY_MS);
        listings = await fetchHardveraproListings(shortQuery, component.category);
    }
    const { price, count } = computePriceDetailed(
        listings, component, newPrice, USED_RATIO_MIN, USED_RATIO_MAX, USED_SINGLE_RATIO_MAX,
    );
    console.log(`    HardverApró: ${listings.length} hirdetés → medián ${fmt(price)}`);
    if (price !== null || !component.group) return { price, count, specific: true };

    // 2) Csoportos becslés (pl. minden B550 alaplap, azon belül azonos formátum).
    await sleep(DELAY_MS);
    const groupListings = await fetchHardveraproListings(component.group.query, component.category);
    const result = computeGroupPrice(groupListings, component.group, newPrice);
    console.log(
        `    HardverApró csoport "${result.scope}": ${result.count} ár (${groupListings.length} hirdetésből) → medián ${fmt(result.price)}`,
    );
    return { price: result.price, count: result.count, specific: false };
}

// ---------------------------------------------------------------------------
// Fő folyamat
// ---------------------------------------------------------------------------

const componentTables = [
    ['case', schema.pcCase],
    ['cpu', schema.cpu],
    ['cpu_cooler', schema.cpuCooler],
    ['fan', schema.fan],
    ['gpu', schema.gpu],
    ['mobo', schema.mobo],
    ['psu', schema.psu],
    ['ram', schema.ram],
    ['storage', schema.storage],
] as const;

type ComponentTable = (typeof componentTables)[number][1];

async function main() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
        throw new Error('A DATABASE_URL környezeti változó nincs beállítva (lásd .env).');
    }

    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzle({ client: pool });

    const stats = { checked: 0, newUpdated: 0, usedUpdated: 0, errors: 0 };
    let firstRequest = true;
    const politeDelay = async () => {
        if (!firstRequest) await sleep(DELAY_MS);
        firstRequest = false;
    };

    try {
        const unknown = ONLY.filter((o) => !componentTables.some(([label]) => label === o));
        if (unknown.length) throw new Error(`Ismeretlen tábla a --only kapcsolóban: ${unknown.join(', ')}`);

        for (const [label, t] of componentTables) {
            if (ONLY.length && !ONLY.includes(label)) continue;
            const table = t as ComponentTable;
            const rows = await db
                .select()
                .from(table)
                // deleted = false (a NULL-t is nem töröltnek tekintjük)
                .where(sql`${table.deleted} is not true`)
                .orderBy(table.id);
            const components: Component[] = rows.map((row) => ({
                id: row.id,
                name: row.name,
                manufacturer: row.manufacturer,
                newPrice: row.newPrice,
                usedPrice: row.usedPrice,
                // RAM-nál a DDR-generációnak és a sebességnek is egyeznie kell (DDR4 ≠ DDR5, 3200 ≠ 3600).
                // (Csak a ram táblában van speedMhz; a mobo táblában is van ddrGeneration, ott nem kell.)
                requiredTokens:
                    'speedMhz' in row
                        ? [
                              `ddr${row.ddrGeneration}`,
                              `${row.speedMhz}|${row.speedMhz}mhz|ddr${row.ddrGeneration}${row.speedMhz}`,
                              // Több modulos kitnél a kit jelölése is kell (2x8GB kit ≠ 1x16GB modul).
                              ...(row.moduleCount > 1
                                  ? [`kit|${row.moduleCount}x${row.moduleCapacityGb}gb|${row.moduleCount}x${row.moduleCapacityGb}`]
                                  : []),
                          ]
                        : [],
                category: HARDVERAPRO_CATEGORIES[label] ?? '',
                group: buildUsedGroup(label, row),
            }));

            console.log(`\n[${label}] ${components.length} alkatrész`);

            for (const component of components) {
                stats.checked++;
                let newPrice: number | null = null;
                let usedPrice: number | null = null;

                await politeDelay();
                const newResult = await fetchNewPrice(component);
                newPrice = newResult.price;
                stats.errors += newResult.errors;

                await politeDelay();
                try {
                    const used = await fetchUsedPrice(component, newPrice ?? component.newPrice);
                    usedPrice = used.price;
                    // Boltban már nem kapható (kifutott) termék elavult új ára: a biztos használt árhoz igazítjuk.
                    if (
                        newPrice === null &&
                        used.price !== null &&
                        used.specific &&
                        used.count >= STALE_NEW_MIN_LISTINGS &&
                        component.newPrice !== null &&
                        used.price > component.newPrice * 0.9
                    ) {
                        newPrice = roundTo100(used.price / USED_TO_NEW_RATIO);
                        console.log(`    Új ár a használt piaci árból becsülve (nincs bolti ajánlat): ${fmt(newPrice)}`);
                    }
                    const newRef = newPrice ?? component.newPrice;
                    if (usedPrice !== null && newRef !== null && usedPrice > newRef * USED_FINAL_RATIO_MAX) {
                        usedPrice = roundTo100(newRef * USED_FINAL_RATIO_MAX);
                        console.log(`    Használt ár az új ár ${USED_FINAL_RATIO_MAX * 100}%-ára korlátozva: ${fmt(usedPrice)}`);
                    }
                } catch (err) {
                    stats.errors++;
                    console.warn(`  ! ${component.name}: használt ár lekérése sikertelen – ${(err as Error).message}`);
                }

                // Csak a talált értékeket írjuk be, a többi marad a régi.
                const update: { newPrice?: number; usedPrice?: number } = {};
                if (newPrice !== null && newPrice !== component.newPrice) update.newPrice = newPrice;
                if (usedPrice !== null && usedPrice !== component.usedPrice) update.usedPrice = usedPrice;

                console.log(
                    `  ${component.name}: új ${fmt(component.newPrice)} → ${fmt(newPrice ?? component.newPrice)}` +
                        `, használt ${fmt(component.usedPrice)} → ${fmt(usedPrice ?? component.usedPrice)}` +
                        (Object.keys(update).length === 0 ? ' (nincs változás)' : ''),
                );

                if (Object.keys(update).length > 0 && !DRY_RUN) {
                    await db.update(table).set(update).where(eq(table.id, component.id));
                }
                if (update.newPrice !== undefined) stats.newUpdated++;
                if (update.usedPrice !== undefined) stats.usedUpdated++;
            }
        }
    } finally {
        await pool.end();
    }

    console.log(
        `\nKész${DRY_RUN ? ' (dry-run, adatbázis nem módosult)' : ''}: ${stats.checked} alkatrész, ` +
            `${stats.newUpdated} új ár és ${stats.usedUpdated} használt ár frissítve, ${stats.errors} lekérési hiba.`,
    );
}

const fmt = (v: number | null) => (v === null ? '–' : `${v.toLocaleString('hu-HU')} Ft`);

// Csak közvetlen futtatáskor indul (a segédfüggvények így importálhatók/tesztelhetők).
if (require.main === module) {
    main().catch((err) => {
        console.error('Árfrissítési hiba:', err);
        process.exit(1);
    });
}
