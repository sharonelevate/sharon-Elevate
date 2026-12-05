// Sharon Elevate static site generator. No dependencies. Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const read = (p) => fs.readFileSync(path.join(SRC, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const site = json('data/site.json');
const SITE_URL = (process.env.SITE_URL || site.url).replace(/\/$/, '');
const services = json('data/services.json');

/* ---------- portfolio: one folder per project in src/projects/<slug>/project.json ---------- */
const STATUS = { completed: 'Completed', 'in-progress': 'In progress', ongoing: 'Ongoing support' };
const PROJ_DIR = path.join(SRC, 'projects');
const PALETTES = [['#8B5CF6', '#2563EB', '#131D35'], ['#38BDF8', '#2563EB', '#10172A'], ['#8B5CF6', '#38BDF8', '#10172A'], ['#2563EB', '#8B5CF6', '#131D35']];
const LAYOUTS = ['hero', 'grid', 'split', 'list'];
function loadProjects() {
  const list = [], problems = [];
  for (const e of fs.readdirSync(PROJ_DIR, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('_')) continue;
    const slug = e.name, file = path.join(PROJ_DIR, slug, 'project.json');
    if (!fs.existsSync(file)) { problems.push(`${slug}: project.json is missing`); continue; }
    let p;
    try { p = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { problems.push(`${slug}/project.json is not valid JSON (${err.message})`); continue; }
    if (p.draft) continue;
    for (const k of ['name', 'industry', 'category', 'description']) if (!p[k] || !String(p[k]).trim()) problems.push(`${slug}: "${k}" is required`);
    p.status = p.status || 'completed';
    if (!STATUS[p.status]) problems.push(`${slug}: status must be one of ${Object.keys(STATUS).join(', ')}`);
    p.gallery = (p.gallery || []).map((g) => (typeof g === 'string' ? { file: g, alt: '' } : g)).filter((g) => g.file);
    for (const f of [p.image, ...p.gallery.map((g) => g.file)].filter(Boolean)) if (!fs.existsSync(path.join(PROJ_DIR, slug, f))) problems.push(`${slug}: image file not found: ${f}`);
    if (p.url && !/^https?:\/\//.test(p.url)) problems.push(`${slug}: "url" must start with http:// or https://`);
    const h = [...slug].reduce((a, c) => a + c.charCodeAt(0), 0);
    Object.assign(p, { slug, services: p.services || [], objectives: p.objectives || [], technologies: p.technologies || [], palette: p.palette || PALETTES[h % 4], layout: p.layout || LAYOUTS[h % 4], date: p.date || '' });
    list.push(p);
  }
  if (problems.length) { console.error('\nPortfolio problems, please fix:\n - ' + problems.join('\n - ') + '\n'); process.exit(1); }
  return list.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name));
}
const projects = loadProjects();

const insights = json('data/insights.json');
const layout = read('layout.html');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- testimonials: one folder per client in src/testimonials/<slug>/testimonial.json ----------
   Only entries with "permissionToPublish": true are ever rendered. Placeholders are hidden automatically
   as soon as one real, approved testimonial exists. */
const TDIR = path.join(SRC, 'testimonials');
function loadTestimonials() {
  const all = [], problems = [];
  let awaiting = 0;
  if (fs.existsSync(TDIR)) for (const e of fs.readdirSync(TDIR, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('_')) continue;
    const slug = e.name, file = path.join(TDIR, slug, 'testimonial.json');
    if (!fs.existsSync(file)) { problems.push(`${slug}: testimonial.json is missing`); continue; }
    let t;
    try { t = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { problems.push(`${slug}/testimonial.json is not valid JSON (${err.message})`); continue; }
    if (t.permissionToPublish !== true) { awaiting++; continue; }
    for (const k of ['name', 'text']) if (!t[k] || !String(t[k]).trim()) problems.push(`${slug}: "${k}" is required`);
    const hasRating = !(t.rating === undefined || t.rating === null || t.rating === '');
    if (hasRating && !(Number.isInteger(t.rating) && t.rating >= 1 && t.rating <= 5)) problems.push(`${slug}: "rating" must be a whole number 1-5, or left empty/null`);
    if (t.image && !fs.existsSync(path.join(TDIR, slug, t.image))) problems.push(`${slug}: image file not found: ${t.image}`);
    all.push({ ...t, slug, rating: hasRating ? t.rating : null, business: t.business || '', role: t.role || '', service: t.service || '', date: t.date || '', featured: !!t.featured, placeholder: !!t.placeholder });
  }
  if (problems.length) { console.error('\nTestimonial problems, please fix:\n - ' + problems.join('\n - ') + '\n'); process.exit(1); }
  const real = all.filter((t) => !t.placeholder);
  const shown = (real.length ? real : all).sort((a, b) => Number(b.featured) - Number(a.featured) || (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name));
  console.log(`Testimonials: ${real.length} published, ${awaiting} awaiting permission, ${real.length ? 'placeholders hidden' : shown.length + ' placeholder(s) shown'}`);
  return shown;
}
const testimonials = loadTestimonials();

/* ---------- icons (hand-drawn, 24px grid, stroke) ---------- */
const ICONS = {
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M7.5 7.5l2 2M14.5 14.5l2 2M16.5 7.5l-2 2M9.5 14.5l-2 2"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5L13.5 13.5 8.5 15.5 10.5 10.5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const icon = (n, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- logo ---------- */
const logo = () => `<a class="logo" href="/" aria-label="Sharon Elevate home">
<svg class="logo-mark" viewBox="0 0 48 40" width="38" height="32" fill="none" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="40" x2="48" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#8B5CF6"/><stop offset="1" stop-color="#2563EB"/></linearGradient></defs><path d="M22 9H10v11h12v11H10" stroke="url(#lg)" stroke-width="4.5" stroke-linecap="square"/><path d="M38 9H26v22h12M26 20h10" stroke="currentColor" stroke-width="4.5" stroke-linecap="square"/></svg>
<span class="logo-word"><span>SHARON</span><span class="logo-sub">ELEVATE</span></span></a>`;

/* ---------- shared partials ---------- */
function header(currentPath) {
  const links = site.nav.map((n) => {
    const active = n.href === '/' ? currentPath === '/' : currentPath.startsWith(n.href);
    return `<li><a href="${n.href}"${active ? ' aria-current="page"' : ''}>${n.label}</a></li>`;
  }).join('');
  return `<header class="site-header" id="top">
<div class="wrap bar">
${logo()}
<nav class="nav" id="nav" aria-label="Primary">
<ul>${links}</ul>
<a class="btn btn-primary nav-cta" href="/contact/">Start a Project</a>
</nav>
<button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="Open menu"><span></span><span></span></button>
</div>
</header>`;
}

function footer() {
  const nav = [...site.nav, { label: 'Our Process', href: '/process/' }, { label: 'Testimonials', href: '/testimonials/' }].map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join('');
  const svc = services.map((s) => `<li><a href="/services/#${s.slug}">${esc(s.title)}</a></li>`).join('');
  const soc = site.socials.map((s) => `<li><a href="${s.url}" rel="noopener" target="_blank" data-social="${esc(s.label)}">${esc(s.label)}</a></li>`).join('');
  return `<footer class="site-footer">
<div class="wrap">
<div class="foot-grid">
<div class="foot-brand">
${logo()}
<p>An international digital agency creating websites, AI-powered solutions and digital strategy for ambitious businesses.</p>
<p class="foot-statement">${site.statement}</p>
</div>
<div><h2 class="foot-h">Navigate</h2><ul>${nav}</ul></div>
<div><h2 class="foot-h">Services</h2><ul>${svc}</ul></div>
<div><h2 class="foot-h">Contact</h2><ul>
<li><a href="mailto:${site.contact.email}" data-email>${site.contact.email}</a></li>
<li><span class="muted">Phone: [EDIT: add number]</span></li>
<li><span class="muted">Location: [EDIT: add if applicable]</span></li>
</ul><h2 class="foot-h foot-h2">Follow</h2><ul class="inline">${soc}</ul></div>
</div>
<div class="foot-base">
<p>&copy; <span data-year>2026</span> Sharon Elevate. All rights reserved.</p>
<p><a href="/privacy/">Privacy Policy</a> <span aria-hidden="true">·</span> <a href="/terms/">Terms of Service</a></p>
</div>
</div>
</footer>`;
}

/* ---------- generated blocks ---------- */
const serviceCards = () => services.map((s, i) => `<article class="svc reveal">
<div class="svc-top"><span class="svc-num">0${i + 1}</span>${icon(s.icon, 'svc-icon')}</div>
<h3>${esc(s.title)}</h3>
<p>${esc(s.short)}</p>
<ul class="tick">${s.items.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>
<a class="link-arrow" href="/services/#${s.slug}">Explore Service ${icon('arrow')}</a>
</article>`).join('');

// Generated artwork for project thumbnails: simple browser-frame compositions in each project's palette.
function projectArt(p) {
  const [a, b, bg] = p.palette;
  const id = p.slug.replace(/[^a-z0-9]/g, '');
  const body = {
    hero: `<rect x="40" y="86" width="150" height="14" rx="2" fill="#fff" opacity=".9"/><rect x="40" y="108" width="110" height="14" rx="2" fill="#fff" opacity=".9"/><rect x="40" y="136" width="170" height="6" rx="2" fill="#fff" opacity=".35"/><rect x="40" y="148" width="140" height="6" rx="2" fill="#fff" opacity=".35"/><rect x="40" y="170" width="64" height="20" rx="3" fill="url(#g${id})"/><rect x="250" y="80" width="130" height="120" rx="4" fill="url(#g${id})" opacity=".85"/>`,
    grid: [0, 1, 2].map((i) => `<rect x="${40 + i * 116}" y="86" width="104" height="82" rx="4" fill="url(#g${id})" opacity="${0.9 - i * 0.2}"/><rect x="${40 + i * 116}" y="176" width="70" height="6" rx="2" fill="#fff" opacity=".5"/><rect x="${40 + i * 116}" y="188" width="40" height="6" rx="2" fill="#fff" opacity=".3"/>`).join(''),
    split: `<rect x="40" y="86" width="160" height="108" rx="4" fill="url(#g${id})" opacity=".9"/><rect x="218" y="90" width="150" height="12" rx="2" fill="#fff" opacity=".9"/><rect x="218" y="112" width="120" height="6" rx="2" fill="#fff" opacity=".35"/><rect x="218" y="126" width="140" height="6" rx="2" fill="#fff" opacity=".35"/><rect x="218" y="140" width="100" height="6" rx="2" fill="#fff" opacity=".35"/><rect x="218" y="166" width="60" height="20" rx="3" fill="url(#g${id})"/>`,
    list: [0, 1, 2, 3].map((i) => `<rect x="40" y="${88 + i * 28}" width="22" height="22" rx="3" fill="url(#g${id})"/><rect x="74" y="${92 + i * 28}" width="${180 - i * 20}" height="6" rx="2" fill="#fff" opacity=".7"/><rect x="74" y="${104 + i * 28}" width="${120 - i * 10}" height="5" rx="2" fill="#fff" opacity=".3"/>`).join('') + `<rect x="300" y="88" width="80" height="106" rx="4" fill="url(#g${id})" opacity=".6"/>`
  }[p.layout];
  return `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Placeholder preview for ${esc(p.name)}"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="420" height="260" fill="${bg}"/><rect x="20" y="20" width="380" height="220" rx="6" fill="#080D1C" stroke="#fff" stroke-opacity=".12"/><rect x="20" y="20" width="380" height="30" rx="6" fill="#fff" fill-opacity=".05"/><circle cx="38" cy="35" r="4" fill="#fff" fill-opacity=".25"/><circle cx="52" cy="35" r="4" fill="#fff" fill-opacity=".25"/><circle cx="66" cy="35" r="4" fill="#fff" fill-opacity=".25"/>${body}</svg>`;
}

const imgUrl = (p, f) => `/portfolio/${p.slug}/${encodeURI(f)}`;
const media = (p) => (p.image ? `<img src="${imgUrl(p, p.image)}" alt="${esc(p.imageAlt || p.name)}" loading="lazy" decoding="async">` : projectArt(p));
const excerpt = (p) => { const t = (p.summary || p.description.split(/\n\s*\n/)[0]).trim(); return t.length > 150 ? t.slice(0, 147).replace(/\s+\S*$/, '') + '…' : t; };

const projectCard = (p) => `<article class="proj reveal" data-category="${esc(p.category)}">
<a class="proj-img" href="/portfolio/${p.slug}/" tabindex="-1" aria-hidden="true">${media(p)}<span class="tags">${p.placeholder ? '<span class="tag-ph">Placeholder</span>' : ''}${p.featured ? '<span class="tag-ph tag-feat">Featured</span>' : ''}</span></a>
<div class="proj-meta"><span>${esc(p.industry)}</span><span>${esc(p.category)}</span></div>
<h3><a href="/portfolio/${p.slug}/">${esc(p.name)}</a></h3>
<p>${esc(excerpt(p))}</p>
${p.services.length ? `<ul class="chips sm">${p.services.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<div class="proj-foot"><a class="link-arrow" href="/portfolio/${p.slug}/">View Project ${icon('arrow')}</a><span class="status-pill s-${p.status}">${STATUS[p.status]}</span></div>
</article>`;


const stars = (n) => (n ? `<div class="stars" role="img" aria-label="Rated ${n} out of 5">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></div>` : '');
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const avatar = (t) => (t.image ? `<img class="avatar${t.imageType === 'logo' ? ' logo' : ''}" src="/testimonials/${t.slug}/${encodeURI(t.image)}" alt="" loading="lazy" decoding="async">` : `<span class="avatar ini" aria-hidden="true">${esc(initials(t.name))}</span>`);
const caption = (t) => `<figcaption>${avatar(t)}<span class="who"><strong>${esc(t.name)}</strong><small>${[t.role, t.business].filter(Boolean).map(esc).join(' · ')}</small>${t.service ? `<em>${esc(t.service)}</em>` : ''}</span>${t.placeholder ? '<span class="tag-ph">Placeholder</span>' : ''}</figcaption>`;
const tCard = (t) => `<figure class="tcard reveal">${stars(t.rating)}<blockquote>${esc(t.text)}</blockquote>${caption(t)}</figure>`;
const tSlide = (t) => `<figure class="quote">${stars(t.rating)}<blockquote>${esc(t.text)}</blockquote>${caption(t)}</figure>`;
const emptyTestimonials = `<div class="notice">No client testimonials have been published yet. <a href="/testimonials/#share">Worked with us? Share your experience.</a></div>`;
const testimonialsSlider = () => {
  if (!testimonials.length) return emptyTestimonials;
  const f = testimonials.filter((t) => t.featured), pick = (f.length ? f : testimonials).slice(0, 6);
  return `<div class="testi reveal" role="region" aria-roledescription="carousel" aria-label="Client testimonials"><div class="testi-track" aria-live="polite">${pick.map(tSlide).join('')}</div>${pick.length > 1 ? `<div class="testi-ctl"><button class="prev" type="button" aria-label="Previous testimonial">${icon('arrow')}</button><button class="next" type="button" aria-label="Next testimonial">${icon('arrow')}</button><span class="testi-count" aria-hidden="true"></span></div>` : ''}</div>
<p class="section-foot"><a class="link-arrow" href="/testimonials/">${testimonials.length > pick.length ? 'Read more client feedback' : 'Share your experience'} ${icon('arrow')}</a></p>`;
};

const insightCard = (a) => `<article class="post reveal"><div class="post-meta"><span>${esc(a.category)}</span><time datetime="${a.date}">${a.date}</time></div><h3><a href="/insights/${a.slug}/">${esc(a.title)}</a></h3><p>${esc(a.excerpt)}</p><a class="link-arrow" href="/insights/${a.slug}/">Read article ${icon('arrow')}</a></article>`;

// Dot-matrix world map built from rough continent outlines; arcs link abstract nodes (no office locations implied).
function worldMap() {
  const polys = [
    [[-168,66],[-140,70],[-120,72],[-95,72],[-80,70],[-62,60],[-55,50],[-67,44],[-76,35],[-81,25],[-97,26],[-105,22],[-118,32],[-124,42],[-125,50],[-140,60],[-168,66]],
    [[-105,22],[-97,18],[-88,15],[-80,8],[-78,9],[-92,16],[-105,22]],
    [[-80,8],[-60,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-68,-52],[-74,-50],[-72,-30],[-80,-5],[-80,8]],
    [[-10,36],[-9,43],[-2,48],[5,52],[10,58],[20,70],[30,70],[40,60],[40,45],[28,41],[20,38],[10,38],[-10,36]],
    [[-17,15],[-10,30],[-5,36],[10,37],[32,31],[43,12],[51,11],[40,-12],[35,-25],[20,-35],[12,-17],[8,4],[-8,5],[-17,15]],
    [[40,45],[40,60],[60,72],[100,77],[140,72],[170,68],[160,55],[142,45],[122,30],[120,22],[108,10],[100,2],[95,15],[80,8],[72,20],[58,24],[50,30],[36,36],[28,41],[40,45]],
    [[114,-22],[130,-12],[142,-11],[153,-26],[148,-38],[135,-35],[115,-34],[114,-22]],
    [[-55,60],[-20,70],[-30,82],[-60,80],[-55,60]]
  ];
  const inside = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const W = 1000, H = 500, px = (lon) => ((lon + 180) / 360) * W, py = (lat) => ((90 - lat) / 180) * H;
  let dots = '';
  for (let lat = 80; lat >= -56; lat -= 3.2) for (let lon = -168; lon <= 178; lon += 3.2) if (polys.some((p) => inside(lon, lat, p))) dots += `<circle cx="${px(lon).toFixed(1)}" cy="${py(lat).toFixed(1)}" r="1.9"/>`;
  const nodes = [[-100,40],[-58,-15],[-3,50],[20,5],[78,22],[105,35],[135,-25],[30,50]];
  const arcs = [[0,2],[2,4],[4,5],[5,6],[1,3],[3,2],[0,1],[2,7],[7,4]].map(([a, b], i) => {
    const [x1, y1] = [px(nodes[a][0]), py(nodes[a][1])], [x2, y2] = [px(nodes[b][0]), py(nodes[b][1])];
    const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 55 - ((x2 - x1) ** 2) / 4000;
    return `<path class="arc" style="--d:${i * 0.25}s" d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
  }).join('');
  const pts = nodes.map(([lo, la]) => `<circle class="node" cx="${px(lo).toFixed(1)}" cy="${py(la).toFixed(1)}" r="4"/>`).join('');
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Abstract world map with connecting lines illustrating global reach"><g class="map-dots">${dots}</g><g class="map-arcs">${arcs}</g><g class="map-nodes">${pts}</g></svg>`;
}

const heroVisual = () => `<div class="hero-visual" aria-hidden="true">
<div class="hv-grid"></div>
<div class="hv-win hv-main">
<div class="hv-bar"><i></i><i></i><i></i><span>sharonelevate.com</span></div>
<div class="hv-body">
<div class="hv-line w70"></div><div class="hv-line w50"></div>
<div class="hv-row"><div class="hv-btn"></div><div class="hv-btn ghost"></div></div>
<div class="hv-art"><svg viewBox="0 0 200 100"><defs><linearGradient id="hv1" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8B5CF6"/><stop offset="1" stop-color="#2563EB"/></linearGradient></defs><path d="M0 100V70L50 40 100 60 150 20 200 45V100z" fill="url(#hv1)" opacity=".9"/><path d="M0 100V85L60 62 110 78 160 50 200 70V100z" fill="#080D1C" opacity=".55"/></svg></div>
</div></div>
<div class="hv-win hv-type"><span class="hv-aa">Aa</span><small>Space Grotesk</small><div class="hv-swatches"><i style="background:#8B5CF6"></i><i style="background:#2563EB"></i><i style="background:#38BDF8"></i><i style="background:#131D35"></i></div></div>
<div class="hv-win hv-mobile"><div class="hv-notch"></div><div class="hv-line w70"></div><div class="hv-line w50"></div><div class="hv-card"></div><div class="hv-btn full"></div></div>
<div class="hv-win hv-code"><code><b>const</b> brand = <em>elevate</em>(idea);</code></div>
</div>`;

const serviceDetails = () => services.map((s, i) => `<section class="svc-detail" id="${s.slug}">
<div class="wrap svc-grid">
<div class="svc-head reveal"><p class="eyebrow">0${i + 1} / Service</p>${icon(s.icon, 'svc-icon lg')}<h2>${esc(s.title)}</h2><p class="lead">${esc(s.intro)}</p><a class="btn btn-primary" href="/contact/?service=${encodeURIComponent(s.title)}#form">${esc(s.cta)}</a></div>
<div class="svc-cols reveal">
<div><h3>What it includes</h3><ul class="tick">${s.items.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul></div>
<div><h3>Problems it addresses</h3><ul class="dash">${s.problems.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
<div><h3>Benefits to you</h3><ul class="dash">${s.benefits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
<div><h3>How we deliver</h3><ol class="steps">${s.approach.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
</div></div></section>`).join('');

const serviceOptions = () => services.map((s) => `<option>${esc(s.title)}</option>`).join('') + '<option>Not sure yet</option>';
const categoryFilters = () => { const cats = [...new Set(projects.map((p) => p.category))].sort(); return [['All', projects.length], ...cats.map((c) => [c, projects.filter((p) => p.category === c).length])].map(([c, n], i) => `<button type="button" class="chip" data-filter="${esc(c)}" aria-pressed="${i === 0}">${esc(c)} <span class="chip-n">${n}</span></button>`).join(''); };

const tokens = {
  services_cards: serviceCards,
  projects_featured: () => { const f = projects.filter((p) => p.featured); return (f.length ? f : projects).slice(0, 3).map(projectCard).join(''); },
  placeholder_note: () => (projects.some((p) => p.placeholder) ? 'Some entries below are placeholders. Real projects replace them once clients have approved publication.' : 'A selection of recent projects.'),
  projects_all: () => projects.map(projectCard).join(''),
  insights_all: () => insights.map(insightCard).join(''),
  insights_latest: () => insights.slice(0, 3).map(insightCard).join(''),
  service_details: serviceDetails,
  service_options: serviceOptions,
  category_filters: categoryFilters,
  world_map: worldMap,
  hero_visual: heroVisual,
  testimonials_slider: testimonialsSlider,
  testimonials_grid: () => (testimonials.length ? `<div class="tgrid">${testimonials.map(tCard).join('')}</div>` : emptyTestimonials),
  testimonial_notice: () => (testimonials.some((t) => t.placeholder) ? '<p class="notice">The testimonials shown are placeholders. They disappear automatically once a real, approved testimonial is added.</p>' : ''),
  icon_mail: () => icon('mail'),
  icon_clock: () => icon('clock'),
  email: () => site.contact.email,
  response: () => esc(site.contact.response),
  socials: () => site.socials.map((s) => `<li><a href="${s.url}" rel="noopener" target="_blank">${esc(s.label)}</a></li>`).join('')
};

/* ---------- page rendering ---------- */
function fillTokens(html) {
  return html.replace(/\{\{>\s*(\w+)\s*\}\}/g, (_, k) => (tokens[k] ? tokens[k]() : `<!-- missing ${k} -->`));
}

function render({ url, title, description, content, bodyclass = '', robots = 'index,follow', jsonld = '' }) {
  const canonical = SITE_URL + url;
  const html = layout
    .replace(/\{\{title\}\}/g, esc(title))
    .replace(/\{\{description\}\}/g, esc(description))
    .replace(/\{\{canonical\}\}/g, canonical)
    .replace(/\{\{siteurl\}\}/g, SITE_URL)
    .replace(/\{\{robots\}\}/g, robots)
    .replace(/\{\{bodyclass\}\}/g, bodyclass)
    .replace('{{jsonld}}', jsonld)
    .replace('{{header}}', header(url))
    .replace('{{footer}}', footer())
    .replace('{{content}}', () => fillTokens(content));
  const dir = url === '/404.html' ? OUT : path.join(OUT, url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(url === '/404.html' ? path.join(OUT, '404.html') : path.join(dir, 'index.html'), html);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const orgLd = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Sharon Elevate', url: SITE_URL, logo: SITE_URL + '/assets/logo.svg', description: site.description, slogan: site.tagline, founder: { '@type': 'Person', name: 'Sharon', jobTitle: 'Founder & Creative Director' } })}</script>`;

const sitemap = [];
const pagesDir = path.join(SRC, 'pages');
for (const f of fs.readdirSync(pagesDir).filter((x) => x.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(pagesDir, f), 'utf8');
  const m = raw.match(/^<!--\s*([\s\S]*?)-->\s*/);
  const meta = Object.fromEntries(m[1].trim().split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  const url = meta.url;
  render({ url, title: meta.title, description: meta.description, content: raw.slice(m[0].length), bodyclass: meta.body || '', robots: meta.robots || 'index,follow', jsonld: url === '/' ? orgLd : '' });
  if (url !== '/404.html' && meta.robots !== 'noindex,follow') sitemap.push(url);
}

const visible = projects;
visible.forEach((p, i) => {
  const url = `/portfolio/${p.slug}/`;
  const prev = visible[(i - 1 + visible.length) % visible.length], next = visible[(i + 1) % visible.length];
  const paras = p.description.split(/\n\s*\n/).map((x) => `<p>${esc(x.trim())}</p>`).join('');
  const gallery = p.gallery.length ? `<section class="section alt"><div class="wrap"><h2 class="h3" style="margin-top:0">Gallery</h2><div class="gallery">${p.gallery.map((g, k) => `<button type="button" class="gal-item" data-full="${imgUrl(p, g.file)}" data-alt="${esc(g.alt || `${p.name} image ${k + 1}`)}" aria-label="Open image ${k + 1} of ${p.gallery.length}"><img src="${imgUrl(p, g.file)}" alt="${esc(g.alt || `${p.name} image ${k + 1}`)}" loading="lazy" decoding="async"></button>`).join('')}</div></div></section>
<dialog class="lightbox" aria-label="Image viewer"><button class="lb-close" type="button" aria-label="Close">&times;</button><button class="lb-nav lb-prev" type="button" aria-label="Previous image">&#8249;</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-nav lb-next" type="button" aria-label="Next image">&#8250;</button></dialog>` : '';
  const content = `<section class="page-hero"><div class="wrap"><p class="eyebrow"><a href="/portfolio/">Portfolio</a> / ${esc(p.category)}</p><h1>${esc(p.name)}</h1><div class="hero-badges">${p.placeholder ? '<span class="tag-ph">Placeholder</span>' : ''}${p.featured ? '<span class="tag-ph tag-feat">Featured</span>' : ''}<span class="status-pill s-${p.status}">${STATUS[p.status]}</span></div></div></section>
<section class="section"><div class="wrap detail-grid">
<div class="detail-art reveal">${media(p)}</div>
<div class="detail-copy reveal">
${p.placeholder ? '<p class="notice">Placeholder project. Replace it by editing its <code>project.json</code> once the client has approved publication.</p>' : ''}
<dl class="facts"><div><dt>Industry</dt><dd>${esc(p.industry)}</dd></div><div><dt>Category</dt><dd>${esc(p.category)}</dd></div><div><dt>Status</dt><dd>${STATUS[p.status]}</dd></div></dl>
<div class="prose-sm">${paras}</div>
${p.services.length ? `<h2 class="h3">Services delivered</h2><ul class="tick">${p.services.map((x) => `<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>` : ''}
${p.objectives.length ? `<h2 class="h3">Project objectives</h2><ul class="dash">${p.objectives.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
${p.technologies.length ? `<h2 class="h3">Technologies used</h2><ul class="chips">${p.technologies.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
${p.url ? `<p style="margin-top:2rem"><a class="btn btn-primary" href="${esc(p.url)}" rel="noopener" target="_blank">Visit live website ${icon('arrow')}</a></p>` : ''}
</div></div></section>
${gallery}
${visible.length > 1 ? `<nav class="pager" aria-label="More projects"><div class="wrap"><a href="/portfolio/${prev.slug}/"><small>Previous</small>${esc(prev.name)}</a><a href="/portfolio/${next.slug}/"><small>Next</small>${esc(next.name)}</a></div></nav>` : ''}
<section class="section cta-band"><div class="wrap cta-inner"><h2>Have a project in mind?</h2><a class="btn btn-primary" href="/contact/">Start a Project</a></div></section>`;
  render({ url, title: `${p.name} | ${p.category} Project | Sharon Elevate`, description: excerpt(p), content, robots: p.placeholder ? 'noindex,follow' : 'index,follow' });
  if (!p.placeholder) sitemap.push(url);
});

for (const a of insights) {
  const url = `/insights/${a.slug}/`;
  const content = `<article><section class="page-hero"><div class="wrap narrow"><p class="eyebrow"><a href="/insights/">Insights</a> / ${esc(a.category)}</p><h1>${esc(a.title)}</h1><p class="muted"><time datetime="${a.date}">${a.date}</time></p></div></section>
<section class="section"><div class="wrap narrow prose">${a.sample ? '<p class="notice">Sample article. Edit or replace in <code>src/data/insights.json</code>.</p>' : ''}${a.body.map((x) => `<p>${esc(x)}</p>`).join('')}<p><a class="link-arrow" href="/contact/">Discuss your project ${icon('arrow')}</a></p></div></section></article>`;
  render({ url, title: `${a.title} | Sharon Elevate Insights`, description: a.excerpt, content });
  sitemap.push(url);
}

/* ---------- static files ---------- */
const copyDir = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const s = path.join(from, e.name), d = path.join(to, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } };
for (const d of ['css', 'js', 'assets']) copyDir(path.join(SRC, d), path.join(OUT, d));
for (const p of projects) { const from = path.join(PROJ_DIR, p.slug); for (const f of fs.readdirSync(from, { recursive: true })) { const src = path.join(from, f); if (fs.statSync(src).isFile() && f !== 'project.json') { const dst = path.join(OUT, 'portfolio', p.slug, f); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); } } }
for (const t of testimonials) { if (!t.image) continue; const dst = path.join(OUT, 'testimonials', t.slug, t.image); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(path.join(TDIR, t.slug, t.image), dst); }
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(sitemap)].map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/css/*\n  Cache-Control: public, max-age=3600\n/assets/*\n  Cache-Control: public, max-age=86400\n`);
console.log(`Built ${sitemap.length} indexable URLs into dist/ (SITE_URL=${SITE_URL})`);
