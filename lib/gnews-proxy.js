const CATEGORIES = new Set([
    'general', 'world', 'nation', 'business', 'technology',
    'entertainment', 'sports', 'science', 'health'
]);

const MAX_SOURCES = 5;
const MAX_QUERY_LENGTH = 100;
const SOURCE_PATTERN = /^[a-z0-9.-]{1,100}$/;
const LANG_PATTERN = /^[a-z]{2,3}$/i;

function first(value) {
    return Array.isArray(value) ? value[0] : value;
}

function parseMax(value, fallback, min, max) {
    const parsed = Number.parseInt(first(value) ?? '', 10);
    if (!Number.isInteger(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
}

/**
 * Build a GNews request URL with validation.
 * Returns { url } on success or { error } when the request is invalid.
 */
export function buildGNewsUrl(params, apiKey) {
    const category = first(params.category) ?? 'general';
    const query = first(params.q) ?? '';
    const lang = first(params.lang) ?? 'en';
    const max = first(params.max) ?? '5';
    const sources = first(params.sources) ?? '';

    if (String(query).length > MAX_QUERY_LENGTH) {
        return { error: 'Search query is too long.' };
    }
    if (!LANG_PATTERN.test(String(lang))) {
        return { error: 'Unsupported language.' };
    }

    const sourceList = String(sources)
        .split(',')
        .map((source) => source.trim().toLowerCase())
        .filter(Boolean);

    if (sourceList.length > MAX_SOURCES || !sourceList.every((source) => SOURCE_PATTERN.test(source))) {
        return { error: 'Invalid sources.' };
    }

    let categoryParam = '';
    if (!query && sourceList.length === 0) {
        const normalizedCategory = String(category).toLowerCase();
        if (!CATEGORIES.has(normalizedCategory)) {
            return { error: 'Invalid category.' };
        }
        categoryParam = normalizedCategory;
    }

    const searchParams = new URLSearchParams();
    if (query) searchParams.set('q', String(query).slice(0, MAX_QUERY_LENGTH));
    if (sourceList.length > 0) searchParams.set('sources', sourceList.join(','));
    if (categoryParam) searchParams.set('category', categoryParam);
    searchParams.set('lang', String(lang).toLowerCase());
    searchParams.set('max', String(parseMax(max, 5, 1, 10)));
    searchParams.set('apikey', apiKey);

    const endpoint = query ? 'search' : 'top-headlines';
    return { url: `https://gnews.io/api/v4/${endpoint}?${searchParams.toString()}` };
}

/**
 * Fetch from GNews through the server-side proxy.
 * Returns a platform-agnostic { status, body } result.
 */
export async function fetchGNewsData(params, apiKey, fetchImpl = fetch) {
    if (!apiKey) {
        return { status: 500, body: { error: 'GNews API key is not configured.' } };
    }

    const built = buildGNewsUrl(params, apiKey);
    if (built.error) {
        return { status: 400, body: { error: built.error } };
    }

    try {
        const response = await fetchImpl(built.url);
        const data = await response.json().catch(() => null);

        if (!response.ok || !data) {
            return { status: 502, body: { error: 'Upstream news service unavailable.' } };
        }
        if (data.errors) {
            return { status: 502, body: { error: 'Upstream news service returned an error.' } };
        }
        if (data.error) {
            return { status: 502, body: { error: 'Upstream news service returned an error.' } };
        }
        if (!Array.isArray(data.articles)) {
            return { status: 502, body: { error: 'Unexpected upstream response.' } };
        }

        return { status: 200, body: data };
    } catch (error) {
        return { status: 502, body: { error: 'Failed to fetch from GNews API.' } };
    }
}