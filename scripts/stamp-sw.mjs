// Run after the build: gives the service worker's cache a name unique to this deploy, so a
// phone that has the game installed fetches the new files instead of serving its old cache.
// It fails the build rather than ship a worker that would keep serving the old game.
import fs from 'node:fs';

const CACHE_NAME = /pipo2-prism-horizon-[^'"]+/;
const stamp = (process.env.COMMIT_REF || process.env.GITHUB_SHA || Date.now().toString(36)).slice(0, 12);
const src = fs.readFileSync('dist/sw.js', 'utf8');
if (!CACHE_NAME.test(src)) throw new Error('[stamp-sw] dist/sw.js has no cache name to stamp');
fs.writeFileSync('dist/sw.js', src.replace(CACHE_NAME, `pipo2-prism-horizon-${stamp}`));
console.log(`[stamp-sw] cache version -> pipo2-prism-horizon-${stamp}`);
