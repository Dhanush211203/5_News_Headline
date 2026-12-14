import { fetchMothershipPosts } from '../../lib/mothership-proxy.js';

// Netlify equivalent of api/mothership-posts.js. Keep the API key in the
// function environment; never expose it to the browser.
export const handler = async (event) => {
    if (event.httpMethod && event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: { Allow: 'GET', 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const result = await fetchMothershipPosts(event.queryStringParameters || {}, {
        MOTHERSHIP_API_URL: process.env.MOTHERSHIP_API_URL,
        MOTHERSHIP_API_KEY: process.env.MOTHERSHIP_API_KEY
    });

    return {
        statusCode: result.status,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'private, no-store'
        },
        body: JSON.stringify(result.body)
    };
};
