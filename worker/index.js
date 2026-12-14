import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Resend } from 'resend';

const app = new Hono();
app.use('*', cors({ origin: '*', allowHeaders: ['content-type', 'authorization'], allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));

const ADMIN_PASSWORD_KEY = 'admin:password';
const PRODUCTS_KEY = 'products:v1';
const SUBSCRIBERS_KEY = 'subscribers:v1';
const SETTINGS_KEY = 'settings:v1';
const OFFERS_KEY = 'offers:v1';
const FAQ_KEY = 'faq:v1';
const REVIEWS_KEY = 'reviews:v1';
const IMAGES_KEY = 'images:v1';
const IMAGES_INDEX_KEY = 'images:index';
const SKIN_KEY = 'skin:v1';

const DEFAULT_FAQ = [
  { id: 'f1', q: 'How do I download a pack?', a: 'Open a card, tick the files you want, then press Download selected. The files download straight to your device.' },
  { id: 'f2', q: 'Is everything free?', a: 'Yes. Every pack in the vault is free. Some tool links are affiliate links — a small commission, never an extra cost to you.' },
  { id: 'f3', q: 'Where do the packs come from?', a: 'They are the assets used in the ZainVerse Minecraft videos. The same files, in one place.' },
  { id: 'f4', q: 'Can I use these in my own videos?', a: 'Yes. Use them in your edits. Do not resell or redistribute them as your own pack.' },
];

const DEFAULT_REVIEWS = [
  { id: 'r1', name: 'Aarav', text: 'The 1K pack saved me hours. Clean presets, easy to drop in.', stars: 5, visible: true, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'r2', name: 'Priya', text: 'Best free Minecraft asset vault I have found. Looks pro.', stars: 5, visible: true, createdAt: '2026-01-02T00:00:00.000Z' },
  { id: 'r3', name: 'Karan', text: 'Vault is super easy to use. Downloads work every time.', stars: 4, visible: true, createdAt: '2026-01-03T00:00:00.000Z' },
];

const DEFAULT_SETTINGS = {
  heroTitle1: 'MINECRAFT', heroTitle2: 'ASSETS,', heroAccent: 'LOADED.', heroLede: 'Every pack I use in my videos, in one place. Hear me say "grab the asset" in a video? Open the vault below and hit download. No sign-up, no maze.',
  bannerTitle: 'BUILD\nSOMETHING\nBLOCKY.', bannerText: 'Take every pack, every preset, every overlay. No sign-up, no maze.', bannerCta: 'GRAB THE FOLDER', bannerUrl: 'https://drive.google.com/drive/folders/1hQW_j1q9KRS_XHMsi3ll_9Akj5-GcbKC', bannerImage: '',
  sceneSky: 'day', sceneWater: 'blue', characterOn: '1', animSections: '1', animTransitions: '1', cursorStyle: 'pickaxe', cursorImage: '', subscribePopup: '1', subscribeText: 'New Minecraft edits every week. Subscribe on YouTube, and get an email when a new pack drops in the vault.', lowFx: '0', mailOnProduct: '1', skinUrl: '', discordUrl: 'https://discord.gg/8nf4r9HZM',
};

const DEFAULT_PRODUCTS = [
  { id: 'seed-1k', title: '1K Special Preset Pack', tagline: 'Celebration presets for milestone edits.', description: 'Presets made for 1K edits. Drop them on your timeline, add your clips, done.', price: 0, currency: 'USD', exclusive: false, image: '', tags: ['Premiere Pro', 'Presets', 'Milestone'], files: [{ label: '1K preset pack', url: 'https://srnky.com/1kzainpreset', note: 'Open link' }], createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'seed-adobe', title: 'Adobe Stuff', tagline: 'The working folder behind the edits.', description: 'Premiere Pro assets and After Effects bits used in the videos.', price: 0, currency: 'USD', exclusive: false, image: '', tags: ['Premiere', 'After Effects', 'Folder'], files: [{ label: 'Adobe asset folder', url: 'https://drive.google.com/drive/folders/1hQW_j1q9KRS_XHMsi3ll_9Akj5-GcbKC', note: 'Google Drive' }], createdAt: '2026-01-01T00:00:00.000Z' },
];

const DEFAULT_OFFERS = [];

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } }); }
function err(message, status = 400) { return json({ error: message }, status); }

async function readKV(env, key, fallback) { try { const raw = await env.ZAINVERSE_KV.get(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; } }
async function writeKV(env, key, value) { await env.ZAINVERSE_KV.put(key, JSON.stringify(value)); }

async function sha256Hex(text) { const data = new TextEncoder().encode(text); const hash = await crypto.subtle.digest('SHA-256', data); return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join(''); }

const TOKEN_SECRET = (env) => env.TOKEN_SECRET || 'zainverse-dev-secret-change-me';
async function signToken(payload, env) { const body = btoa(JSON.stringify(payload)); const sig = await sha256Hex(body + '.' + TOKEN_SECRET(env)); return body + '.' + sig; }
async function verifyToken(token, env) { try { const [body, sig] = token.split('.'); if (!body || !sig) return null; const expected = await sha256Hex(body + '.' + TOKEN_SECRET(env)); if (sig !== expected) return null; const payload = JSON.parse(atob(body)); if (payload.exp && Date.now() > payload.exp) return null; return payload; } catch (e) { return null; } }

function getToken(request) { const auth = request.headers.get('authorization') || ''; const match = auth.match(/^Bearer\s+(.+)$/i); return match ? match[1] : null; }
async function isAdmin(request, env) { const token = getToken(request); if (!token) return false; const payload = await verifyToken(token, env); return !!payload && payload.role === 'admin'; }

async function ensureSeed(env) {
  const existing = await env.ZAINVERSE_KV.get(PRODUCTS_KEY);
  if (existing) return;
  await writeKV(env, PRODUCTS_KEY, DEFAULT_PRODUCTS);
  await writeKV(env, SETTINGS_KEY, DEFAULT_SETTINGS);
  await writeKV(env, FAQ_KEY, DEFAULT_FAQ);
  await writeKV(env, REVIEWS_KEY, DEFAULT_REVIEWS);
  await writeKV(env, OFFERS_KEY, DEFAULT_OFFERS);
}

app.get('/api/health', (c) => c.json({ ok: true }));

app.get('/api/products', async (c) => {
  await ensureSeed(c.env);
  const products = await readKV(c.env, PRODUCTS_KEY, DEFAULT_PRODUCTS);
  const freshRaw = await c.env.ZAINVERSE_KV.get('fresh:v1');
  const fresh = freshRaw ? JSON.parse(freshRaw) : [];
  return c.json({ products, fresh });
});

app.get('/api/settings', async (c) => {
  await ensureSeed(c.env);
  const settings = await readKV(c.env, SETTINGS_KEY, DEFAULT_SETTINGS);
  return c.json({ settings });
});

app.get('/api/offers', async (c) => { await ensureSeed(c.env); const offers = await readKV(c.env, OFFERS_KEY, []); const now = Date.now(); const active = offers.filter((o) => o.active && (!o.startsAt || new Date(o.startsAt).getTime() <= now) && (!o.endsAt || new Date(o.endsAt).getTime() >= now)); return c.json({ offers: active }); });

app.get('/api/faq', async (c) => { await ensureSeed(c.env); const faq = await readKV(c.env, FAQ_KEY, DEFAULT_FAQ); return c.json({ faq }); });

app.get('/api/reviews', async (c) => { await ensureSeed(c.env); const all = await readKV(c.env, REVIEWS_KEY, DEFAULT_REVIEWS); return c.json({ reviews: all.filter((r) => r.visible) }); });

app.post('/api/reviews', async (c) => {
  await ensureSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 40);
  const text = String(body.text || '').trim().slice(0, 600);
  const stars = Math.max(1, Math.min(5, Number(body.stars) || 5));
  if (!name || !text) return err('Name and review are required.');
  const reviews = await readKV(c.env, REVIEWS_KEY, DEFAULT_REVIEWS);
  reviews.unshift({ id: 'rev-' + Date.now(), name, text, stars, visible: false, createdAt: new Date().toISOString() });
  await writeKV(c.env, REVIEWS_KEY, reviews);
  return c.json({ ok: true });
});

app.post('/api/subscribe', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('Enter a valid email.');
  const list = await readKV(c.env, SUBSCRIBERS_KEY, []);
  if (!list.includes(email)) { list.push(email); await writeKV(c.env, SUBSCRIBERS_KEY, list); }
  return c.json({ ok: true });
});

app.post('/api/help', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const question = String(body.question || '').trim().slice(0, 500);
  if (!question) return err('Ask a question.');
  const apiKey = c.env.OPENAI_API_KEY;
  if (!apiKey) { return c.json({ answer: 'I cannot answer right now. Try the Discord: https://discord.gg/8nf4r9HZM' }); }
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'system', content: 'You are a helpful Minecraft and editing assistant for ZainVerse. Keep answers short and friendly.' }, { role: 'user', content: question }], max_tokens: 200 }) });
    const data = await res.json();
    const answer = data?.choices?.[0]?.message?.content || 'I cannot answer right now. Try the Discord.';
    return c.json({ answer });
  } catch (e) { return c.json({ answer: 'I cannot answer right now. Try the Discord: https://discord.gg/8nf4r9HZM' }); }
});

app.get('/api/admin/status', async (c) => {
  await ensureSeed(c.env);
  const hasPassword = !!(await c.env.ZAINVERSE_KV.get(ADMIN_PASSWORD_KEY));
  const signedIn = await isAdmin(c.req.raw, c.env);
  return c.json({ hasPassword, signedIn });
});

app.post('/api/admin/setup', async (c) => {
  const hasPassword = !!(await c.env.ZAINVERSE_KV.get(ADMIN_PASSWORD_KEY));
  if (hasPassword) return err('Password already set.', 409);
  const body = await c.req.json().catch(() => ({}));
  const password = String(body.password || '');
  if (password.length < 6) return err('Password must be at least 6 characters.');
  await c.env.ZAINVERSE_KV.put(ADMIN_PASSWORD_KEY, await sha256Hex(password + ':' + TOKEN_SECRET(c.env)));
  return c.json({ ok: true });
});

app.post('/api/admin/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const password = String(body.password || '');
  const stored = await c.env.ZAINVERSE_KV.get(ADMIN_PASSWORD_KEY);
  if (!stored) return err('No password set yet.', 404);
  if (stored !== await sha256Hex(password + ':' + TOKEN_SECRET(c.env))) return err('Wrong password.', 401);
  const token = await signToken({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }, c.env);
  return c.json({ token });
});

app.post('/api/admin/logout', async (c) => c.json({ ok: true }));

app.get('/api/admin/products', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const products = await readKV(c.env, PRODUCTS_KEY, DEFAULT_PRODUCTS);
  return c.json({ products });
});

app.post('/api/admin/products', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const products = await readKV(c.env, PRODUCTS_KEY, DEFAULT_PRODUCTS);
  const product = { id: 'p-' + Date.now(), title: String(body.title || '').trim(), tagline: String(body.tagline || '').trim(), description: String(body.description || '').trim(), price: Number(body.price) || 0, currency: body.currency || 'USD', exclusive: !!body.exclusive, image: String(body.image || ''), tags: Array.isArray(body.tags) ? body.tags : [], files: Array.isArray(body.files) ? body.files : [], createdAt: new Date().toISOString() };
  products.unshift(product);
  await writeKV(c.env, PRODUCTS_KEY, products);
  if (body.mailOnProduct !== false) { await c.env.ZAINVERSE_KV.put('fresh:v1', JSON.stringify([product.id])); }
  return c.json({ product });
});

app.put('/api/admin/products/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const products = await readKV(c.env, PRODUCTS_KEY, DEFAULT_PRODUCTS);
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return err('Not found.', 404);
  products[index] = { ...products[index], ...body, id };
  await writeKV(c.env, PRODUCTS_KEY, products);
  return c.json({ product: products[index] });
});

app.delete('/api/admin/products/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const products = (await readKV(c.env, PRODUCTS_KEY, DEFAULT_PRODUCTS)).filter((p) => p.id !== id);
  await writeKV(c.env, PRODUCTS_KEY, products);
  return c.json({ ok: true });
});

app.get('/api/admin/settings', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const settings = await readKV(c.env, SETTINGS_KEY, DEFAULT_SETTINGS);
  return c.json({ settings });
});

app.put('/api/admin/settings', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const settings = await readKV(c.env, SETTINGS_KEY, DEFAULT_SETTINGS);
  const next = { ...settings, ...body };
  await writeKV(c.env, SETTINGS_KEY, next);
  return c.json({ settings: next });
});

app.post('/api/admin/images', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  const body = await c.req.json().catch(() => ({}));
  const dataUrl = String(body.dataUrl || '');
  if (!dataUrl.startsWith('data:image/')) return err('Invalid image.');
  const id = 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  await c.env.ZAINVERSE_KV.put('image:' + id, dataUrl);
  const index = await readKV(c.env, IMAGES_INDEX_KEY, []);
  index.unshift(id);
  await writeKV(c.env, IMAGES_INDEX_KEY, index);
  return c.json({ url: '/api/images/' + id });
});

app.get('/api/images/:id', async (c) => {
  const id = c.req.param('id');
  const dataUrl = await c.env.ZAINVERSE_KV.get('image:' + id);
  if (!dataUrl) return err('Not found.', 404);
  const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
  if (!match) return err('Bad image.', 400);
  const bytes = Uint8Array.from(atob(match[2]), (ch) => ch.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': match[1], 'cache-control': 'public, max-age=31536000' } });
});

app.post('/api/admin/skin', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  const body = await c.req.json().catch(() => ({}));
  const dataUrl = String(body.dataUrl || '');
  if (!dataUrl.startsWith('data:image/')) return err('Invalid image.');
  await c.env.ZAINVERSE_KV.put(SKIN_KEY, dataUrl);
  return c.json({ skinUrl: '/api/skin' });
});

app.get('/api/skin', async (c) => {
  const dataUrl = await c.env.ZAINVERSE_KV.get(SKIN_KEY);
  if (!dataUrl) return err('Not found.', 404);
  const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
  if (!match) return err('Bad image.', 400);
  const bytes = Uint8Array.from(atob(match[2]), (ch) => ch.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': match[1], 'cache-control': 'public, max-age=31536000' } });
});

app.get('/api/admin/subscribers', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  const list = await readKV(c.env, SUBSCRIBERS_KEY, []);
  return c.json({ count: list.length, mailReady: !!c.env.RESEND_API_KEY });
});

app.post('/api/admin/broadcast', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  const body = await c.req.json().catch(() => ({}));
  const subject = String(body.subject || '').trim();
  const message = String(body.message || '').trim();
  const link = String(body.link || '').trim();
  if (!subject || !message) return err('Subject and message are required.');
  const list = await readKV(c.env, SUBSCRIBERS_KEY, []);
  if (!list.length) return err('No subscribers yet.');
  const apiKey = c.env.RESEND_API_KEY;
  if (!apiKey) return err('Email is not configured. Add RESEND_API_KEY in Sites → Secrets.');
  const resend = new Resend(apiKey);
  let sent = 0; let failed = 0;
  for (const email of list) {
    try { await resend.emails.send({ from: c.env.MAIL_FROM || 'ZainVerse <onboarding@resend.dev>', to: email, subject, html: `<div style="font-family:sans-serif"><h2>${escapeHtml(subject)}</h2><p style="white-space:pre-wrap">${escapeHtml(message)}</p>${link ? `<p><a href="${escapeAttr(link)}">Open the vault</a></p>` : ''}<p style="color:#888;font-size:12px">You are getting this because you subscribed on ZainVerse.</p></div>` }); sent++; } catch (e) { failed++; }
  }
  return c.json({ sent, failed });
});

app.get('/api/admin/offers', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const offers = await readKV(c.env, OFFERS_KEY, []);
  return c.json({ offers });
});

app.post('/api/admin/offers', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const offers = await readKV(c.env, OFFERS_KEY, []);
  const offer = { id: 'o-' + Date.now(), title: String(body.title || '').trim(), percent: Number(body.percent) || 0, text: String(body.text || '').trim(), code: String(body.code || '').trim(), startsAt: body.startsAt || '', endsAt: body.endsAt || '', active: body.active !== false, createdAt: new Date().toISOString() };
  offers.unshift(offer);
  await writeKV(c.env, OFFERS_KEY, offers);
  return c.json({ offer });
});

app.put('/api/admin/offers/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const offers = await readKV(c.env, OFFERS_KEY, []);
  const index = offers.findIndex((o) => o.id === id);
  if (index === -1) return err('Not found.', 404);
  offers[index] = { ...offers[index], ...body, id };
  await writeKV(c.env, OFFERS_KEY, offers);
  return c.json({ offer: offers[index] });
});

app.delete('/api/admin/offers/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const offers = (await readKV(c.env, OFFERS_KEY, [])).filter((o) => o.id !== id);
  await writeKV(c.env, OFFERS_KEY, offers);
  return c.json({ ok: true });
});

app.get('/api/admin/faq', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const faq = await readKV(c.env, FAQ_KEY, DEFAULT_FAQ);
  return c.json({ faq });
});

app.post('/api/admin/faq', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const faq = await readKV(c.env, FAQ_KEY, DEFAULT_FAQ);
  const item = { id: 'fq-' + Date.now(), q: String(body.q || '').trim(), a: String(body.a || '').trim() };
  if (!item.q || !item.a) return err('Question and answer are required.');
  faq.unshift(item);
  await writeKV(c.env, FAQ_KEY, faq);
  return c.json({ item });
});

app.delete('/api/admin/faq/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const faq = (await readKV(c.env, FAQ_KEY, DEFAULT_FAQ)).filter((f) => f.id !== id);
  await writeKV(c.env, FAQ_KEY, faq);
  return c.json({ ok: true });
});

app.get('/api/admin/reviews', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const reviews = await readKV(c.env, REVIEWS_KEY, DEFAULT_REVIEWS);
  return c.json({ reviews });
});

app.put('/api/admin/reviews/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  const reviews = await readKV(c.env, REVIEWS_KEY, DEFAULT_REVIEWS);
  const index = reviews.findIndex((r) => r.id === id);
  if (index === -1) return err('Not found.', 404);
  reviews[index] = { ...reviews[index], ...body, id };
  await writeKV(c.env, REVIEWS_KEY, reviews);
  return c.json({ review: reviews[index] });
});

app.delete('/api/admin/reviews/:id', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  await ensureSeed(c.env);
  const id = c.req.param('id');
  const reviews = (await readKV(c.env, REVIEWS_KEY, DEFAULT_REVIEWS)).filter((r) => r.id !== id);
  await writeKV(c.env, REVIEWS_KEY, reviews);
  return c.json({ ok: true });
});

app.post('/api/admin/ai', async (c) => {
  if (!(await isAdmin(c.req.raw, c.env))) return err('Unauthorized.', 401);
  const body = await c.req.json().catch(() => ({}));
  const prompt = String(body.prompt || '').trim();
  if (!prompt) return err('Prompt is required.');
  const apiKey = c.env.OPENAI_API_KEY;
  let reply = 'Done.';
  const lower = prompt.toLowerCase();
  if (lower.startsWith('faq:')) {
    const parts = prompt.slice(4).split('|');
    const q = (parts[0] || '').trim();
    const a = (parts[1] || '').trim();
    if (q && a) {
      const faq = await readKV(c.env, FAQ_KEY, DEFAULT_FAQ);
      faq.unshift({ id: 'fq-' + Date.now(), q, a });
      await writeKV(c.env, FAQ_KEY, faq);
      reply = `Added FAQ: “${q}”.`;
    } else { reply = 'Use: faq: Question | Answer'; }
  } else if (lower.includes('offer') || lower.includes('sale')) {
    const days = parseInt((prompt.match(/(\d+)\s*day/i) || [])[1] || '5', 10);
    const start = new Date(); const end = new Date(start.getTime() + days * 86400000);
    const title = (prompt.match(/offer\s+(?:for\s+)?([a-z0-9 ]+?)(?:\s+for|\s+\d|$)/i) || [])[1]?.trim().toUpperCase() || 'SPECIAL OFFER';
    const offers = await readKV(c.env, OFFERS_KEY, []);
    offers.unshift({ id: 'o-' + Date.now(), title, percent: 20, text: prompt, code: '', startsAt: start.toISOString().slice(0, 10), endsAt: end.toISOString().slice(0, 10), active: true, createdAt: new Date().toISOString() });
    await writeKV(c.env, OFFERS_KEY, offers);
    reply = `Added offer “${title}” for ${days} days.`;
  } else if (apiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'system', content: 'You are an admin assistant for a Minecraft asset vault site. Reply briefly.' }, { role: 'user', content: prompt }], max_tokens: 120 }) });
      const data = await res.json();
      reply = data?.choices?.[0]?.message?.content || 'Done.';
    } catch (e) { reply = 'Done.'; }
  }
  return c.json({ reply });
});

function escapeHtml(value = '') { return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function escapeAttr(value = '') { return escapeHtml(value); }

export default app;
