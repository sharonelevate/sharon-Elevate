// Usage: npm run new-project -- "Client name"      or      npm run new-testimonial -- "Client full name"
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const [kind, ...rest] = process.argv.slice(2); const name = rest.join(' ').trim();
const cfg = { project: ['projects', 'project.json'], testimonial: ['testimonials', 'testimonial.json'] }[kind];
if (!cfg || !name) { console.error('Usage: node scripts/new-item.mjs <project|testimonial> "Name"'); process.exit(1); }
const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const dir = path.join(root, cfg[0], slug);
if (fs.existsSync(dir)) { console.error(`Already exists: src/${cfg[0]}/${slug}`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
const t = JSON.parse(fs.readFileSync(path.join(root, cfg[0], '_template', cfg[1]), 'utf8'));
t.name = name; if (kind === 'project') { t.image = ''; t.gallery = []; t.url = ''; t.draft = true; }
if (kind === 'testimonial') { t.image = ''; t.permissionToPublish = false; }
fs.writeFileSync(path.join(dir, cfg[1]), JSON.stringify(t, null, 2) + '\n');
console.log(`Created src/${cfg[0]}/${slug}/${cfg[1]}\n` + (kind === 'project' ? 'It is a draft (hidden). Fill it in, add images, then set "draft": false.' : 'It is NOT published. After the client has given permission, set "permissionToPublish": true.'));
