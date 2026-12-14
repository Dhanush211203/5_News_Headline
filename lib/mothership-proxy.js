const DEFAULT_PER_PAGE = 20;
const MAX_PER_PAGE = 100;
const MAX_SEARCH_LENGTH = 100;

function first(value) {
    return Array.isArray(value) ? value[0] : value;
}

function parsePerPage(value) {
    const parsed = Number.parseInt(first(value) ?? '', 10);
    if (!Number.isInteger(parsed)) return DEFAULT_PER_PAGE;
    return Math.min(MAX_PER_PAGE, Math.max(1, parsed));
}

/**
 * Read published posts from the Mothership site's WordPress-compatible API.
 * The API key is only used server-side and is never returned to the browser.
 */
export async function fetchMothershipPosts(params, env = process.env, fetchImpl = fetch) {
    const apiBase = String(env.MOTHERSHIP_API_URL || '').trim();
    const apiKey = String(env.MOTHERSHIP_API_KEY || '').trim();

    if (!apiBase || !apiKey) {
        return { status: 200, body: { configured: false, posts: [] } };
    }

    let endpoint;
    try {
        endpoint = new URL(apiBase);
        if (!['https:', 'http:'].includes(endpoint.protocol)) throw new Error('Unsupported protocol');
        if (endpoint.username || endpoint.password) throw new Error('Credentials are not allowed in the API URL');
        endpoint.pathname = '/api/wp/v2/posts';
        endpoint.search = '';
        endpoint.hash = '';
    } catch {
        return { status: 500, body: { configured: true, error: 'Mothership API URL is invalid.' } };
    }

    const slug = String(first(params?.slug) || '').trim();
    const search = String(first(params?.search) || '').trim();
    if (slug.length > 200 || slug.includes('/') || slug.includes('\\')) {
        return { status: 400, body: { configured: true, error: 'Invalid article slug.' } };
    }
    if (search.length > MAX_SEARCH_LENGTH) {
        return { status: 400, body: { configured: true, error: 'Search query is too long.' } };
    }

    endpoint.searchParams.set('status', 'publish');
    endpoint.searchParams.set('per_page', slug ? '1' : String(parsePerPage(params?.per_page)));
    endpoint.searchParams.set('orderby', 'date');
    endpoint.searchParams.set('order', 'desc');
    endpoint.searchParams.set('_embed', '1');
    // The upstream API uses a 30-minute response cache. A minute bucket allows
    // newly published test content to appear promptly while sharing cache hits.
    endpoint.searchParams.set('_feed_refresh', String(Math.floor(Date.now() / 60_000)));
    if (slug) endpoint.searchParams.set('slug', slug);
    if (search) endpoint.searchParams.set('search', search);

    try {
        const response = await fetchImpl(endpoint, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${apiKey}`
            },
            cache: 'no-store'
        });

        if (!response.ok) {
            return {
                status: 502,
                body: {
                    configured: true,
                    error: `Mothership API request failed (${response.status}). Check the API URL and read access key.`
                }
            };
        }

        const posts = await response.json();
        if (!Array.isArray(posts)) {
            return { status: 502, body: { configured: true, error: 'Mothership API returned an unexpected response.' } };
        }

        return { status: 200, body: { configured: true, posts } };
    } catch {
        return { status: 502, body: { configured: true, error: 'Could not reach the Mothership API.' } };
    }
}
