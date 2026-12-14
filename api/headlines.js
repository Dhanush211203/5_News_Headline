import { fetchGNewsData } from '../lib/gnews-proxy.js';

// Vercel serverless function — proxies GNews API to avoid CORS.
// The API key stays server-side; clients only call this endpoint.

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const result = await fetchGNewsData({
        category: req.query.category,
        q: req.query.q,
        lang: req.query.lang,
        max: req.query.max,
        sources: req.query.sources
    }, process.env.GNEWS_API_KEY);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(result.status).json(result.body);
}
