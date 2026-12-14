import { defineConfig } from 'astro/config';
import { fetchGNewsData } from './lib/gnews-proxy.js';
import { fetchMothershipPosts } from './lib/mothership-proxy.js';

// Local dev proxy so `npm run dev` works without exposing the GNews key.
const gnewsDevProxy = {
    name: 'gnews-dev-proxy',
    configureServer(server) {
        server.middlewares.use((req, res, next) => {
            if (!req.url || !req.url.startsWith('/api/headlines')) return next();
            if (req.method !== 'GET') {
                res.statusCode = 405;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Method not allowed' }));
                return;
            }

            const url = new URL(req.url, 'http://localhost');
            fetchGNewsData({
                category: url.searchParams.get('category'),
                q: url.searchParams.get('q'),
                lang: url.searchParams.get('lang'),
                max: url.searchParams.get('max'),
                sources: url.searchParams.get('sources')
            }, process.env.GNEWS_API_KEY).then((result) => {
                res.statusCode = result.status;
                res.setHeader('Content-Type', 'application/json');
                res.setHeader('Cache-Control', 'public, max-age=3600');
                res.end(JSON.stringify(result.body));
            }).catch(() => {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Proxy failed' }));
            });
        });

        server.middlewares.use((req, res, next) => {
            if (!req.url || !req.url.startsWith('/api/mothership-posts')) return next();
            if (req.method !== 'GET') {
                res.statusCode = 405;
                res.setHeader('Allow', 'GET');
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Method not allowed' }));
                return;
            }

            const url = new URL(req.url, 'http://localhost');
            fetchMothershipPosts(Object.fromEntries(url.searchParams.entries()), {
                MOTHERSHIP_API_URL: process.env.MOTHERSHIP_API_URL,
                MOTHERSHIP_API_KEY: process.env.MOTHERSHIP_API_KEY
            }).then((result) => {
                res.statusCode = result.status;
                res.setHeader('Content-Type', 'application/json');
                res.setHeader('Cache-Control', 'private, no-store');
                res.end(JSON.stringify(result.body));
            }).catch(() => {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: 'Mothership proxy failed' }));
            });
        });
    }
};

// https://astro.build/config
export default defineConfig({
    vite: {
        plugins: [gnewsDevProxy]
    }
});
