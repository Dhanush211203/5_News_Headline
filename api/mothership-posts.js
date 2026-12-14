import { fetchMothershipPosts } from '../lib/mothership-proxy.js';

// Mothership credentials stay on the server. The browser only calls this
// same-origin endpoint, so the API key is never bundled into the Astro site.
export default async function handler(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const result = await fetchMothershipPosts(req.query, {
        MOTHERSHIP_API_URL: process.env.MOTHERSHIP_API_URL,
        MOTHERSHIP_API_KEY: process.env.MOTHERSHIP_API_KEY
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(result.status).json(result.body);
}
