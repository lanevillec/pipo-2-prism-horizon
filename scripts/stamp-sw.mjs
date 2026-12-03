import fs from 'node:fs';
import path from 'node:path';

const swPath = path.resolve('dist/sw.js');
if (fs.existsSync(swPath)) {
  const stamp = (process.env.COMMIT_REF || process.env.GITHUB_SHA || Date.now().toString(36)).slice(0, 12);
  const src = fs.readFileSync(swPath, 'utf8');
  const next = src.replace(/pipo2-prism-horizon-[^'"]+/, `pipo2-prism-horizon-${stamp}`);
  fs.writeFileSync(swPath, next, 'utf8');
  console.log(`[stamp-sw] Stamped dist/sw.js cache version -> pipo2-prism-horizon-${stamp}`);
}
