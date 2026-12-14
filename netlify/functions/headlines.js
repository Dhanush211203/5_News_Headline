import { fetchGNewsData } from '../../lib/gnews-proxy.js';

// Netlify serverless function — proxies GNews API to avoid CORS.
// The API key stays server-side; clients only call this endpoint.

export const handler = async (event) => {
    if (event.httpMethod && event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const params = event.queryStringParameters || {};
    const result = await fetchGNewsData({
        category: params.category,
        q: params.q,
        lang: params.lang,
        max: params.max,
        sources: params.sources
    }, process.env.GNEWS_API_KEY);

    return {
        statusCode: result.status,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=3600'
        },
        body: JSON.stringify(result.body)
    };
};
