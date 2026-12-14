import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const results = [];
let failed = false;

async function exists(path) {
    try {
        await access(join(root, path));
        return true;
    } catch {
        return false;
    }
}

async function check(name, condition) {
    results.push({ name, ok: Boolean(condition) });
    if (!condition) failed = true;
}

const routes = [
    'dist/index.html',
    'dist/article/index.html',
    'dist/bbc/index.html',
    'dist/cnn/index.html'
];

for (const route of routes) {
    await check(`build output exists: ${route}`, await exists(route));
}

const read = async (path) => readFile(join(root, path), 'utf8').catch(() => '');
const index = await read('dist/index.html');
const article = await read('dist/article/index.html');
const bbc = await read('dist/bbc/index.html');
const cnn = await read('dist/cnn/index.html');

check('home links to article pages with /article/', index.includes('/article/?cat='));
check('home uses trailing-slash BBC/CNN routes', index.includes('href="/bbc/"') && index.includes('href="/cnn/"'));
check('home does not reference client config.js', !index.includes('/config.js'));
check('home has no placeholder API key', !index.includes('YOUR_API_KEY_HERE'));
check('BBC page initializes BBC', bbc.includes('data-initial-category="bbc"'));
check('CNN page initializes CNN', cnn.includes('data-initial-category="cnn"'));
check('article page has the article container', article.includes('id="articleContainer"'));
check('article page includes the article renderer', article.includes('renderArticle') || article.includes('loadArticle'));
check('related article links use /article/', article.includes('/article/?cat='));
check('no client config.js in build output', !(await exists('dist/config.js')));
check('no legacy article.html links', !index.includes('article.html') && !article.includes('article.html'));
check('no dev/tunnel URL in built HTML', !index.includes('ngrok-free.app') && !article.includes('ngrok-free.app'));

const failures = results.filter((result) => !result.ok);
for (const result of results) {
    console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${result.name}`);
}

if (failures.length > 0) {
    console.error(`\n${failures.length} smoke check(s) failed.`);
    process.exitCode = 1;
} else {
    console.log(`\nAll ${results.length} smoke checks passed.`);
}