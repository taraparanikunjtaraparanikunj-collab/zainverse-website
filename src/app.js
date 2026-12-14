/* Product vault: public list, product sheet, admin dashboard */

const money = (cents, currency = 'USD') => {
  if (!cents) return 'FREE';
  const value = (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2);
  return `$${value} ${currency}`;
};

const SEED = [
  {
    id: 'seed-1k',
    title: '1K Special Preset Pack',
    tagline: 'Celebration presets for milestone edits.',
    description: 'Presets made for 1K edits. Drop them on your timeline, add your clips, done.',
    price: 0,
    currency: 'USD',
    exclusive: false,
    image: '/thumbs/xchFvLChZFc.jpg',
    tags: ['Premiere Pro', 'Presets', 'Milestone'],
    files: [{ label: '1K preset pack', url: 'https://srnky.com/1kzainpreset', note: 'Open link' }],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'seed-adobe',
    title: 'Adobe Stuff',
    tagline: 'The working folder behind the edits.',
    description: 'Premiere Pro assets and After Effects bits used in the videos.',
    price: 0,
    currency: 'USD',
    exclusive: false,
    image: '/thumbs/bITLZky3WVI.jpg',
    tags: ['Premiere', 'After Effects', 'Folder'],
    files: [{ label: 'Adobe asset folder', url: 'https://drive.google.com/drive/folders/1hQW_j1q9KRS_XHMsi3ll_9Akj5-GcbKC', note: 'Google Drive' }],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const SETTING_DEFAULTS = {
  heroTitle1: 'MINECRAFT',
  heroTitle2: 'ASSETS,',
  heroAccent: 'LOADED.',
  heroLede: 'Every pack I use in my videos, in one place. Hear me say "grab the asset" in a video? Open the vault below and hit download. No sign-up, no maze.',
  bannerTitle: 'BUILD\nSOMETHING\nBLOCKY.',
  bannerText: 'Take every pack, every preset, every overlay. No sign-up, no maze.',
  bannerCta: 'GRAB THE FOLDER',
  bannerUrl: 'https://drive.google.com/drive/folders/1hQW_j1q9KRS_XHMsi3ll_9Akj5-GcbKC',
  bannerImage: '/thumbs/xchFvLChZFc.jpg',
  sceneSky: 'day',
  sceneWater: 'blue',
  characterOn: '1',
  animSections: '1',
  animTransitions: '1',
  cursorStyle: 'pickaxe',
  cursorImage: '',
  subscribePopup: '1',
  subscribeText: 'New Minecraft edits every week. Subscribe on YouTube, and get an email when a new pack drops in the vault.',
  lowFx: '0',
  mailOnProduct: '1',
  skinUrl: '',
  discordUrl: 'https://discord.gg/8nf4r9HZM',
};

const DISCORD = 'https://discord.gg/8nf4r9HZM';

const CURSOR_LOGOS = {
  pickaxe: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><g transform="rotate(45 16 16)"><rect x="14" y="12" width="4" height="17" fill="#8a5a2b"/><rect x="14" y="12" width="2" height="17" fill="#6d4520"/><rect x="6" y="5" width="20" height="5" fill="#cfd6dd"/><rect x="6" y="5" width="20" height="2" fill="#eef3f7"/><rect x="4" y="6" width="3" height="3" fill="#aab3bc"/><rect x="25" y="6" width="3" height="3" fill="#aab3bc"/></g></svg>'),
  sword: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><g transform="rotate(45 16 16)"><rect x="14" y="2" width="4" height="18" fill="#d7dee6"/><rect x="14" y="2" width="2" height="18" fill="#f2f7fb"/><rect x="10" y="20" width="12" height="3" fill="#8a5a2b"/><rect x="14" y="23" width="4" height="7" fill="#5b3a19"/></g></svg>'),
  block: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect x="3" y="3" width="26" height="26" fill="#8a5a2b"/><rect x="3" y="3" width="26" height="9" fill="#57a83a"/><rect x="4" y="11" width="25" height="3" fill="#3f7d2a"/><rect x="7" y="17" width="4" height="4" fill="#6d4520"/><rect x="19" y="21" width="5" height="4" fill="#6d4520"/></svg>'),
};

function applyCursor(style, image) {
  const root = document.documentElement;
  if (image) { root.style.setProperty('--cursor-logo', `url("${image}")`); root.dataset.cursor = 'custom'; return; }
  const logo = CURSOR_LOGOS[style];
  if (!logo || style === 'none') { root.dataset.cursor = 'off'; root.style.removeProperty('--cursor-logo'); return; }
  root.style.setProperty('--cursor-logo', `url("${logo}")`);
  root.dataset.cursor = style;
}

let popupWired = false;
function setupPopup(enabled, text) {
  const popup = document.getElementById('subpop');
  if (!popup) return;
  const line = document.getElementById('subpop-text');
  if (line && text) line.textContent = text;
  if (!popupWired) {
    popupWired = true;
    popup.addEventListener('click', (event) => { if (event.target.closest('[data-sub-close]')) closePopup(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closePopup(); });
    document.getElementById('subpop-form')?.addEventListener('submit', submitSubscribe);
    document.getElementById('footer-sub')?.addEventListener('click', () => openPopup(true));
  }
  if (!enabled) { closePopup(); return; }
  if (sessionStorage.getItem('zv_sub_seen')) return;
  window.clearTimeout(setupPopup.timer);
  setupPopup.timer = window.setTimeout(() => openPopup(false), 11000);
}

function openPopup(force) {
  const popup = document.getElementById('subpop');
  if (!popup) return;
  if (!force && state.settings.subscribePopup === '0') return;
  if (otherPopupOpen('offerpop')) { window.setTimeout(() => openPopup(force), 12000); return; }
  popup.hidden = false;
  requestAnimationFrame(() => popup.classList.add('is-in'));
  document.body.classList.add('is-locked');
  window.clearTimeout(popup.timer);
  popup.timer = window.setTimeout(() => closePopup(), 5000);
  const email = document.getElementById('subpop-email');
  if (email && !email.dataset.wired) { email.dataset.wired = '1'; email.addEventListener('focus', () => window.clearTimeout(popup.timer)); }
}

function closePopup() {
  const popup = document.getElementById('subpop');
  if (!popup || popup.hidden) return;
  window.clearTimeout(popup.timer);
  popup.classList.remove('is-in');
  popup.hidden = true;
  document.body.classList.remove('is-locked');
  sessionStorage.setItem('zv_sub_seen', '1');
}

async function submitSubscribe(event) {
  event.preventDefault();
  const input = document.getElementById('subpop-email');
  const msg = document.getElementById('subpop-msg');
  const email = (input?.value || '').trim();
  if (!email) return;
  msg.textContent = 'Sending…';
  try {
    await api('/api/subscribe', { method: 'POST', body: JSON.stringify({ email, source: 'site' }) });
    msg.textContent = 'You are in. Watch your inbox for new drops.';
    if (input) input.value = '';
  } catch (error) { msg.textContent = error.message; }
}

function deviceIsWeak() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const small = window.matchMedia('(max-width: 760px)').matches;
  return cores <= 4 || mem <= 4 || (small && window.devicePixelRatio > 2);
}

function applyEffects(settings) {
  const root = document.documentElement;
  if (settings.lowFx !== '1' && deviceIsWeak()) root.dataset.lowfx = 'on';
  const sections = settings.animSections !== '0';
  root.dataset.anim = sections ? 'on' : 'off';
  root.dataset.trans = settings.animTransitions !== '0' ? 'on' : 'off';
  if (settings.lowFx === '1') root.dataset.lowfx = 'on';
  if (!sections) $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  applyCursor(settings.cursorStyle || 'pickaxe', settings.cursorImage || '');
  setupPopup(settings.subscribePopup !== '0', settings.subscribeText);
}

const state = { products: [], fresh: [], product: null, signedIn: false, editing: null, settings: { ...SETTING_DEFAULTS } };
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function applySettings(settings) {
  state.settings = settings;
  const set = (id, text) => { const el = document.getElementById(id); if (el && text !== undefined) el.textContent = text; };
  set('hero-line1', settings.heroTitle1);
  set('hero-line2', settings.heroTitle2);
  set('hero-accent', settings.heroAccent);
  set('hero-lede', settings.heroLede);
  const bannerTitle = document.getElementById('banner-title');
  if (bannerTitle) {
    const rawTitle = String(settings.bannerTitle || '');
    bannerTitle.innerHTML = rawTitle.split(String.fromCharCode(92) + 'n').join('|').split('|').map((line) => escapeHtml(line.trim())).filter(Boolean).join('<br />');
  }
  set('banner-text', settings.bannerText);
  const cta = document.getElementById('banner-cta');
  if (cta) { cta.innerHTML = `${escapeHtml(settings.bannerCta || 'OPEN')} <span aria-hidden="true">↓</span>`; cta.href = settings.bannerUrl || '#'; }
  const bannerImg = document.getElementById('banner-img');
  if (bannerImg) { if (settings.bannerImage) { bannerImg.src = settings.bannerImage; bannerImg.hidden = false; } else { bannerImg.hidden = true; } }
  applyEffects(settings);
  $$('a[href*="discord.gg"]').forEach((link) => { link.href = settings.discordUrl || DISCORD; });
  window.__zvSettings = { sky: settings.sceneSky, water: settings.sceneWater, character: settings.characterOn !== '0', lowFx: settings.lowFx === '1', skin: settings.skinUrl || '' };
  window.dispatchEvent(new CustomEvent('zv:settings', { detail: { sky: settings.sceneSky, water: settings.sceneWater, character: settings.characterOn !== '0', lowFx: settings.lowFx === '1', skin: settings.skinUrl || '' } }));
}

function fillSettingsForm(settings) {
  const val = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.value = v; };
  val('s-hero1', settings.heroTitle1); val('s-hero2', settings.heroTitle2); val('s-hero3', settings.heroAccent); val('s-lede', settings.heroLede);
  val('s-banner-title', String(settings.bannerTitle || '').split('|').join('\n'));
  val('s-banner-text', settings.bannerText); val('s-banner-cta', settings.bannerCta); val('s-banner-url', settings.bannerUrl); val('s-banner-image', settings.bannerImage);
  val('s-sky', settings.sceneSky); val('s-water', settings.sceneWater);
  const chk = document.getElementById('s-character'); if (chk) chk.checked = settings.characterOn !== '0';
  const chk2 = (id, v) => { const el = document.getElementById(id); if (el) el.checked = v; };
  chk2('s-anim-sections', settings.animSections !== '0'); chk2('s-anim-transitions', settings.animTransitions !== '0');
  chk2('s-popup', settings.subscribePopup !== '0'); chk2('s-lowfx', settings.lowFx === '1'); chk2('s-mail-product', settings.mailOnProduct !== '0');
  val('s-popup-text', settings.subscribeText); val('s-cursor-image', settings.cursorImage); val('s-cursor', settings.cursorStyle || 'pickaxe'); val('s-discord', settings.discordUrl || DISCORD);
  const skinPreview = document.getElementById('s-skin-preview'); if (skinPreview) skinPreview.src = settings.skinUrl || '/brand/skin.png';
  const preview = document.getElementById('s-banner-preview'); if (preview && settings.bannerImage) { preview.src = settings.bannerImage; preview.hidden = false; }
}

async function loadSettings() {
  try { const data = await api('/api/settings'); state.settings = { ...SETTING_DEFAULTS, ...(data.settings || {}) }; } catch (error) { state.settings = { ...SETTING_DEFAULTS }; }
  applySettings(state.settings);
  fillSettingsForm(state.settings);
}

async function saveSettings() {
  const message = document.getElementById('admin-settings-message');
  const body = {
    heroTitle1: document.getElementById('s-hero1').value,
    heroTitle2: document.getElementById('s-hero2').value,
    heroAccent: document.getElementById('s-hero3').value,
    heroLede: document.getElementById('s-lede').value,
    bannerTitle: document.getElementById('s-banner-title').value.replace(/\n/g, '|'),
    bannerText: document.getElementById('s-banner-text').value,
    bannerCta: document.getElementById('s-banner-cta').value,
    bannerUrl: document.getElementById('s-banner-url').value,
    bannerImage: document.getElementById('s-banner-image').value,
    sceneSky: document.getElementById('s-sky').value,
    sceneWater: document.getElementById('s-water').value,
    characterOn: document.getElementById('s-character').checked ? '1' : '0',
    animSections: document.getElementById('s-anim-sections').checked ? '1' : '0',
    animTransitions: document.getElementById('s-anim-transitions').checked ? '1' : '0',
    subscribePopup: document.getElementById('s-popup').checked ? '1' : '0',
    lowFx: document.getElementById('s-lowfx').checked ? '1' : '0',
    subscribeText: document.getElementById('s-popup-text').value,
    cursorStyle: document.getElementById('s-cursor').value,
    cursorImage: document.getElementById('s-cursor-image').value.trim(),
    discordUrl: document.getElementById('s-discord').value.trim() || DISCORD,
  };
  try { await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) }); state.settings = { ...state.settings, ...body }; applySettings(state.settings); message.textContent = 'Saved. The site is updated.'; } catch (error) { message.textContent = error.message; }
}

function cardMarkup(p, index) {
  const price = money(p.price, p.currency);
  const free = !p.price;
  return `
    <article class="card product" data-id="${p.id}" data-reveal>
      <div class="product__media">
        ${p.image ? `<img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)}" loading="lazy" />` : `<span class="product__placeholder">${escapeHtml(p.title.slice(0, 1))}</span>`}
        <span class="product__badge ${free ? 'is-free' : ''}">${price}</span>
        ${p.exclusive ? '<span class="product__exclusive">EXCLUSIVE</span>' : ''}
      </div>
      <div class="product__body">
        <span class="card__index">/${String(index + 1).padStart(2, '0')}</span>
        <h3 class="card__title">${escapeHtml(p.title)}</h3>
        <p class="card__text">${escapeHtml(p.tagline || p.description || '')}</p>
        <ul class="tags">${(p.tags || []).slice(0, 3).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
        <button class="btn btn--dl product__open" data-id="${p.id}">
          <span class="btn__label">${p.files.length > 1 ? `OPEN PACK · ${p.files.length} FILES` : 'OPEN PACK'}</span>
          <span class="btn__arrow" aria-hidden="true">↓</span>
        </button>
      </div>
    </article>`;
}

function escapeHtml(value = '') { return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const escapeAttr = escapeHtml;

function renderGrid() {
  const grid = $('#product-grid');
  if (!grid) return;
  const products = state.products;
  grid.innerHTML = products.map((p, i) => cardMarkup(p, i)).join('');
  const request = document.createElement('article');
  request.className = 'card card--request';
  request.dataset.reveal = '';
  request.innerHTML = `
    <div class="card__request-inner">
      <span class="card__index">/ASK</span>
      <div>
        <h3 class="card__title card__title--sm">CAN'T FIND<br />AN ASSET?</h3>
        <p class="card__text">If a video says “link in the description” and it is not here yet, ask in the comments and I will upload it to the vault.</p>
      </div>
      <a class="btn btn--ghost btn--ghost-dark" href="https://www.youtube.com/@zainverse0/videos" target="_blank" rel="noopener">REQUEST ON YOUTUBE <span aria-hidden="true">↗</span></a>
    </div>`;
  grid.appendChild(request);
  observeReveals(grid);
}

function renderFeatured() {
  const section = $('#feature');
  if (!section) return;
  const featured = state.products.find((p) => p.exclusive) || state.products.find((p) => p.files.length > 1) || state.products[0];
  if (!featured) { section.hidden = true; return; }
  section.hidden = false;
  const img = $('#feature-img');
  if (featured.image) { img.src = featured.image; img.alt = featured.title; img.hidden = false; } else { img.hidden = true; }
  $('#feature-title').textContent = featured.title;
  $('#feature-tagline').textContent = featured.tagline || '';
  $('#feature-desc').textContent = featured.description || '';
  $('#feature-price').textContent = money(featured.price, featured.currency);
  $('#feature-price').classList.toggle('is-free', !featured.price);
  $('#feature-files').textContent = `${featured.files.length} file${featured.files.length === 1 ? '' : 's'} inside`;
  $('#feature-tags').innerHTML = (featured.tags || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  $('#feature-open').dataset.id = featured.id;
}

function renderDropbar() {
  const bar = $('#dropbar');
  if (!bar) return;
  const fresh = state.products.filter((p) => state.fresh.includes(p.id));
  if (!fresh.length) { bar.hidden = true; return; }
  bar.hidden = false;
  $('#dropbar-title').textContent = fresh[0].title;
  $('#dropbar-go').dataset.id = fresh[0].id;
}

function openSheet(id) {
  const p = state.products.find((x) => x.id === id);
  if (!p) return;
  state.product = p;
  const modal = $('#modal');
  $('#modal-title').textContent = p.title;
  $('#modal-desc').textContent = p.description || p.tagline || '';
  $('#modal-badge').textContent = p.exclusive ? 'EXCLUSIVE DROP' : 'IN THE VAULT';
  $('#modal-price').textContent = money(p.price, p.currency);
  $('#modal-price').classList.toggle('is-free', !p.price);
  const subStrip = $('#modal-sub');
  if (subStrip) subStrip.hidden = !!p.price;
  const img = $('#modal-img');
  if (p.image) { img.src = p.image; img.alt = p.title; img.hidden = false; } else { img.hidden = true; }
  const list = $('#modal-files');
  list.innerHTML = p.files.length ? p.files.map((f, i) => `
      <label class="file">
        <input type="checkbox" checked data-url="${escapeAttr(f.url)}" />
        <span class="file__box" aria-hidden="true"></span>
        <span class="file__body">
          <span class="file__name">${escapeHtml(f.label)}</span>
          <span class="file__note">${escapeHtml(f.note || 'Ready to download')}</span>
        </span>
        <a class="file__link" href="${escapeAttr(f.url)}" target="_blank" rel="noopener" aria-label="Open ${escapeAttr(f.label)}">↗</a>
      </label>`).join('') : '<p class="file__empty">No files in this pack yet.</p>';
  const all = $('#modal-dlall');
  all.hidden = p.files.length < 2;
  $('#modal-dl').disabled = !p.files.length;
  updateCount();
  modal.hidden = false;
  document.body.classList.add('is-locked');
  $('#modal-close')?.focus();
}

function closeSheet() { const modal = $('#modal'); if (!modal) return; modal.hidden = true; document.body.classList.remove('is-locked'); state.product = null; }
function updateCount() {
  const boxes = $$('#modal-files input[type="checkbox"]');
  const checked = boxes.filter((b) => b.checked).length;
  const label = $('#modal-count');
  if (label) label.textContent = `${checked} of ${boxes.length} selected`;
  const btn = $('#modal-dl');
  if (btn) btn.disabled = checked === 0;
}
function downloadUrls(urls) {
  if (!urls.length) return;
  urls.forEach((url, i) => { window.setTimeout(() => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }, i * 160); });
}

async function api(path, options = {}) {
  const res = await fetch(path, { credentials: 'same-origin', headers: { 'content-type': 'application/json' }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function showAdmin(on) { const section = $('#admin'); if (!section) return; section.hidden = !on; $('.nav')?.classList.toggle('is-hidden', on); const bar = $('#dropbar'); if (bar) bar.hidden = on || bar.hidden; }

async function bootAdmin() {
  const status = await api('/api/admin/status').catch(() => ({ hasPassword: false }));
  state.signedIn = status.signedIn;
  $('#admin-auth').hidden = status.signedIn;
  $('#admin-logout').hidden = !status.signedIn;
  $('#admin-app').hidden = !status.signedIn;
  const mode = status.hasPassword ? 'login' : 'setup';
  $('#admin-mode').textContent = mode;
  $('#admin-auth-title').textContent = mode === 'login' ? 'SIGN IN' : 'CREATE YOUR PASSWORD';
  $('#admin-auth-note').textContent = mode === 'login' ? 'Only you can add or change products.' : 'First visit. Pick a password for the dashboard. It is stored on the server, not in the browser.';
  $('#admin-submit').textContent = mode === 'login' ? 'SIGN IN' : 'SAVE PASSWORD';
  if (status.signedIn) { await loadAdminList(); loadSubscribers(); loadOffersAdmin(); loadFaqAdmin(); loadReviewsAdmin(); if (!$('.filerow')) newForm(); fillSettingsForm(state.settings); }
}

async function adminAuth(event) {
  event.preventDefault();
  const password = $('#admin-password').value;
  const message = $('#admin-message');
  const mode = $('#admin-mode').textContent;
  try {
    if (mode === 'setup') { await api('/api/admin/setup', { method: 'POST', body: JSON.stringify({ password }) }); await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }); }
    else { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }); }
    message.textContent = '';
    $('#admin-password').value = '';
    await bootAdmin();
  } catch (error) { message.textContent = error.message; }
}

async function loadSubscribers() {
  const count = document.getElementById('news-count');
  const stateLine = document.getElementById('news-state');
  try {
    const data = await api('/api/admin/subscribers');
    if (count) count.textContent = `${data.count} ${data.count === 1 ? 'person' : 'people'} on the list`;
    if (stateLine) stateLine.textContent = data.mailReady ? 'Email is ready. Press send when you want to write to the list.' : 'Email is not set up yet. Add a RESEND_API_KEY secret in Sites → Secrets, then reload this page.';
  } catch (error) { if (stateLine) stateLine.textContent = error.message; }
}

async function sendMail() {
  const message = document.getElementById('news-message');
  const subject = document.getElementById('n-subject').value.trim();
  const body = document.getElementById('n-message').value.trim();
  const link = document.getElementById('n-link').value.trim();
  if (!subject || !body) { message.textContent = 'Write a subject and a message first.'; return; }
  message.textContent = 'Sending…';
  try { const data = await api('/api/admin/broadcast', { method: 'POST', body: JSON.stringify({ subject, message: body, link }) }); message.textContent = `Sent to ${data.sent} people. ${data.failed ? `${data.failed} failed.` : ''}`; } catch (error) { message.textContent = error.message; }
}

async function notifyNewProduct(product) {
  if (state.settings.mailOnProduct === '0') return;
  try { await api('/api/admin/broadcast', { method: 'POST', body: JSON.stringify({ subject: `New drop: ${product.title}`, message: `${product.tagline || 'A new pack is live in the vault.'}\n\n${product.description || ''}`, link: location.origin }) }); } catch (error) { /* email is optional */ }
}

async function loadAdminList() {
  const data = await api('/api/admin/products');
  state.products = data.products;
  const list = $('#admin-list');
  list.innerHTML = data.products.length ? data.products.map((p) => `
      <button class="admin__item" data-edit="${p.id}">
        <span class="admin__item-title">${escapeHtml(p.title)}</span>
        <span class="admin__item-meta">${money(p.price, p.currency)} · ${p.files.length} files${p.exclusive ? ' · exclusive' : ''}</span>
      </button>`).join('') : '<p class="admin__empty">No products yet. Make the first one.</p>';
}

function newForm() {
  state.editing = null;
  $('#admin-form-title').textContent = 'NEW PRODUCT';
  $('#f-title').value = ''; $('#f-tagline').value = ''; $('#f-desc').value = ''; $('#f-price').value = '0'; $('#f-tags').value = '';
  $('#f-exclusive').checked = false; $('#f-image-url').value = ''; $('#f-image-preview').hidden = true; $('#admin-form-message').textContent = '';
  renderFileRows([{ label: '', url: '', note: '' }]);
}

function renderFileRows(files) {
  const wrap = $('#f-files');
  wrap.innerHTML = files.map((f) => `
    <div class="filerow">
      <input class="field" data-file="label" placeholder="File name (1K presets)" value="${escapeAttr(f.label || '')}" />
      <input class="field" data-file="url" placeholder="https://link-to-file" value="${escapeAttr(f.url || '')}" />
      <input class="field" data-file="note" placeholder="Note (optional)" value="${escapeAttr(f.note || '')}" />
      <button type="button" class="filerow__x" data-remove-file aria-label="Remove file">×</button>
    </div>`).join('');
}

function editProduct(id) {
  const p = state.products.find((x) => x.id === id);
  if (!p) return;
  state.editing = p;
  $('#admin-form-title').textContent = p.title;
  $('#f-title').value = p.title; $('#f-tagline').value = p.tagline || ''; $('#f-desc').value = p.description || '';
  $('#f-price').value = String((p.price || 0) / 100); $('#f-tags').value = (p.tags || []).join(', ');
  $('#f-exclusive').checked = !!p.exclusive; $('#f-image-url').value = p.image || '';
  const preview = $('#f-image-preview');
  if (p.image) { preview.src = p.image; preview.hidden = false; } else { preview.hidden = true; }
  $('#admin-form-message').textContent = '';
  renderFileRows(p.files.length ? p.files : [{ label: '', url: '', note: '' }]);
}

function readFiles() {
  return $$('.filerow').map((row) => ({ label: $(`[data-file="label"]`, row).value.trim(), url: $(`[data-file="url"]`, row).value.trim(), note: $(`[data-file="note"]`, row).value.trim() })).filter((f) => f.label && f.url);
}

async function saveProduct(event) {
  event.preventDefault();
  const message = $('#admin-form-message');
  const body = { title: $('#f-title').value.trim(), tagline: $('#f-tagline').value.trim(), description: $('#f-desc').value.trim(), price: Math.round(Number($('#f-price').value || 0) * 100), currency: 'USD', exclusive: $('#f-exclusive').checked, tags: $('#f-tags').value.split(',').map((t) => t.trim()).filter(Boolean), image: $('#f-image-url').value, files: readFiles() };
  if (!body.title) { message.textContent = 'Give the product a name.'; return; }
  const wasEditing = !!state.editing;
  try {
    if (wasEditing) await api(`/api/admin/products/${state.editing.id}`, { method: 'PUT', body: JSON.stringify(body) });
    else { await api('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }); notifyNewProduct(body); }
    await loadAdminList(); await loadPublic();
    if (!wasEditing) newForm();
    message.textContent = wasEditing ? 'Saved. The site is updated.' : 'Published. It is live on the site now.';
  } catch (error) { message.textContent = error.message; }
}

async function deleteProduct() {
  if (!state.editing) return;
  if (!window.confirm(`Delete “${state.editing.title}”? This cannot be undone.`)) return;
  try { await api(`/api/admin/products/${state.editing.id}`, { method: 'DELETE' }); await loadAdminList(); await loadPublic(); newForm(); } catch (error) { $('#admin-form-message').textContent = error.message; }
}

async function uploadImage(file, target = '#f-image-url', previewSel = '#f-image-preview', messageSel = '#admin-form-message') {
  const message = $(messageSel);
  if (!file) return;
  if (file.size > 1_100_000) { message.textContent = 'That image is too big. Use one under 1 MB.'; return; }
  message.textContent = 'Uploading photo…';
  const reader = new FileReader();
  reader.onload = async () => {
    try { const data = await api('/api/admin/images', { method: 'POST', body: JSON.stringify({ dataUrl: reader.result }) }); $(target).value = data.url; const preview = $(previewSel); if (preview) { preview.src = data.url; preview.hidden = false; } message.textContent = 'Photo added.'; } catch (error) { message.textContent = error.message; }
  };
  reader.readAsDataURL(file);
}

function offerText(offer) { const bits = [offer.text]; if (offer.code) bits.push('CODE ' + offer.code); return bits.filter(Boolean).join(' · '); }

function renderOfferBar(offers) {
  const bar = document.getElementById('offer-bar');
  const offer = offers[0];
  if (!bar || !offer) return;
  document.getElementById('offer-tag').textContent = offer.percent ? offer.percent + '% OFF' : 'SPECIAL OFFER';
  document.getElementById('offer-title').textContent = offer.title;
  document.getElementById('offer-text').textContent = offer.text || '';
  const code = document.getElementById('offer-code');
  code.textContent = offer.code ? 'CODE: ' + offer.code : '';
  code.hidden = !offer.code;
  bar.hidden = false;
  document.body.classList.add('has-offer');
  const sizeBar = () => { document.documentElement.style.setProperty('--offer-h', Math.round(bar.getBoundingClientRect().height) + 'px'); };
  sizeBar();
  window.clearTimeout(renderOfferBar.timer);
  renderOfferBar.timer = window.setTimeout(() => { bar.classList.add('is-small'); sizeBar(); }, 2500);
  document.getElementById('offer-bar-x')?.addEventListener('click', () => { bar.hidden = true; document.body.classList.remove('has-offer'); sessionStorage.setItem('zv_offer_closed', '1'); });
}

function otherPopupOpen(id) { const el = document.getElementById(id); return el ? !el.hidden : false; }

function showOfferPopup(offer) {
  const pop = document.getElementById('offerpop');
  if (!pop || !offer) return;
  if (otherPopupOpen('subpop')) { window.setTimeout(() => showOfferPopup(offer), 12000); return; }
  document.getElementById('offerpop-tag').textContent = offer.percent ? offer.percent + '% OFF' : 'SPECIAL OFFER';
  document.getElementById('offerpop-title').textContent = offer.title;
  document.getElementById('offerpop-text').textContent = offer.text || '';
  const code = document.getElementById('offerpop-code');
  code.textContent = offer.code ? 'USE CODE ' + offer.code : '';
  code.hidden = !offer.code;
  pop.hidden = false;
  requestAnimationFrame(() => pop.classList.add('is-in'));
  const close = () => { window.clearTimeout(pop.timer); pop.classList.remove('is-in'); pop.hidden = true; sessionStorage.setItem('zv_offer_seen', '1'); };
  pop.querySelectorAll('[data-offer-close]').forEach((el) => el.addEventListener('click', close));
  window.clearTimeout(pop.timer);
  pop.timer = window.setTimeout(close, 5000);
}

async function loadOffers() { try { const data = await api('/api/offers'); const offers = data.offers || []; renderOfferBar(offers); if (offers.length && !sessionStorage.getItem('zv_offer_seen')) window.setTimeout(() => showOfferPopup(offers[0]), 6000); } catch (error) { /* offers are optional */ } }

async function loadFaq() {
  const wrap = document.getElementById('faq-list');
  if (!wrap) return;
  try { const data = await api('/api/faq'); const items = data.faq || []; wrap.innerHTML = items.length ? items.map((item) => `<details class="faq__item"><summary class="faq__q">${escapeHtml(item.q)}</summary><p class="faq__a">${escapeHtml(item.a)}</p></details>`).join('') : '<p class="faq__empty">No questions yet. Ask in the Discord.</p>'; } catch (error) { wrap.innerHTML = '<p class="faq__empty">FAQ is loading.</p>'; }
}

function starRow(stars) { const full = Math.max(0, Math.min(5, Number(stars) || 5)); return '★'.repeat(full) + '☆'.repeat(5 - full); }

async function loadReviews() {
  const wrap = document.getElementById('review-grid');
  if (!wrap) return;
  try { const data = await api('/api/reviews'); const items = data.reviews || []; wrap.innerHTML = items.length ? items.map((r) => `<article class="review"><span class="review__stars" aria-label="${r.stars} of 5 stars">${starRow(r.stars)}</span><p class="review__text">${escapeHtml(r.text)}</p><span class="review__who">${escapeHtml(r.name)}</span></article>`).join('') : '<p class="faq__empty">No reviews yet. Be the first.</p>'; } catch (error) { wrap.innerHTML = ''; }
}

async function submitReview(event) {
  event.preventDefault();
  const msg = document.getElementById('review-msg');
  const name = document.getElementById('review-name').value.trim();
  const text = document.getElementById('review-text').value.trim();
  const stars = document.getElementById('review-stars').value;
  msg.textContent = 'Sending…';
  try { await api('/api/reviews', { method: 'POST', body: JSON.stringify({ name, text, stars }) }); msg.textContent = 'Thank you. Your review waits for the owner to show it.'; document.getElementById('review-form').reset(); } catch (error) { msg.textContent = error.message; }
}

function wireHelpBot() {
  const panel = document.getElementById('helpbot');
  if (!panel) return;
  const log = document.getElementById('helpbot-log');
  const open = () => { panel.hidden = false; document.getElementById('helpbot-input').focus(); };
  document.getElementById('helpbot-open')?.addEventListener('click', open);
  document.getElementById('helpbot-close')?.addEventListener('click', () => { panel.hidden = true; });
  document.getElementById('helpbot-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = document.getElementById('helpbot-input');
    const question = input.value.trim();
    if (!question) return;
    input.value = '';
    const mine = document.createElement('p'); mine.className = 'helpbot__me'; mine.textContent = question; log.appendChild(mine);
    const typing = document.createElement('p'); typing.className = 'helpbot__bot'; typing.textContent = '…'; log.appendChild(typing);
    log.scrollTop = log.scrollHeight;
    try { const data = await api('/api/help', { method: 'POST', body: JSON.stringify({ question }) }); typing.textContent = data.answer; } catch (error) { typing.textContent = 'I cannot answer right now. Try the Discord: ' + DISCORD; }
    log.scrollTop = log.scrollHeight;
  });
}

async function loadOffersAdmin() {
  const list = document.getElementById('o-list');
  if (!list) return;
  const data = await api('/api/admin/offers').catch(() => ({ offers: [] }));
  list.innerHTML = (data.offers || []).length ? data.offers.map((o) => `
      <div class="admin__row" data-offer="${o.id}">
        <span class="admin__row-main">
          <b>${escapeHtml(o.title)}</b>
          <em>${o.percent}% · ${o.starts_at || 'now'} → ${o.ends_at || 'open'} · ${o.active ? 'live' : 'off'}</em>
        </span>
        <button class="btn btn--small" data-offer-toggle="${o.id}" data-active="${o.active}">${o.active ? 'TURN OFF' : 'TURN ON'}</button>
        <button class="btn btn--small btn--danger" data-offer-del="${o.id}">DELETE</button>
      </div>`).join('') : '<p class="admin__note">No offers yet.</p>';
}

async function saveOffer() {
  const msg = document.getElementById('o-message');
  const body = { title: document.getElementById('o-title').value.trim(), percent: Number(document.getElementById('o-percent').value || 0), text: document.getElementById('o-text').value.trim(), code: document.getElementById('o-code').value.trim(), startsAt: document.getElementById('o-start').value, endsAt: document.getElementById('o-end').value, active: document.getElementById('o-active').value === '1' };
  if (!body.title) { msg.textContent = 'Give the offer a title.'; return; }
  try { await api('/api/admin/offers', { method: 'POST', body: JSON.stringify(body) }); msg.textContent = 'Offer added.'; document.getElementById('o-title').value = ''; document.getElementById('o-text').value = ''; document.getElementById('o-code').value = ''; await loadOffersAdmin(); await loadOffers(); } catch (error) { msg.textContent = error.message; }
}

async function loadFaqAdmin() {
  const list = document.getElementById('f-list');
  if (!list) return;
  const data = await api('/api/admin/faq').catch(() => ({ faq: [] }));
  list.innerHTML = (data.faq || []).length ? data.faq.map((item) => `
      <div class="admin__row" data-faq="${item.id}">
        <span class="admin__row-main"><b>${escapeHtml(item.q)}</b><em>${escapeHtml(item.a)}</em></span>
        <button class="btn btn--small btn--danger" data-faq-del="${item.id}">DELETE</button>
      </div>`).join('') : '<p class="admin__note">No questions yet.</p>';
}

async function saveFaq() {
  const msg = document.getElementById('f-message');
  const q = document.getElementById('f-q').value.trim();
  const a = document.getElementById('f-a').value.trim();
  if (!q || !a) { msg.textContent = 'Add a question and an answer.'; return; }
  try { await api('/api/admin/faq', { method: 'POST', body: JSON.stringify({ q, a }) }); document.getElementById('f-q').value = ''; document.getElementById('f-a').value = ''; msg.textContent = 'Question added.'; await loadFaqAdmin(); await loadFaq(); } catch (error) { msg.textContent = error.message; }
}

async function loadReviewsAdmin() {
  const list = document.getElementById('r-list');
  if (!list) return;
  const data = await api('/api/admin/reviews').catch(() => ({ reviews: [] }));
  list.innerHTML = (data.reviews || []).length ? data.reviews.map((r) => `
      <div class="admin__row" data-review="${r.id}">
        <span class="admin__row-main">
          <b>${escapeHtml(r.name)} · ${starRow(r.stars)}</b>
          <em>${escapeHtml(r.text)}</em>
        </span>
        <button class="btn btn--small" data-review-toggle="${r.id}" data-visible="${r.visible}">${r.visible ? 'HIDE' : 'SHOW'}</button>
        <button class="btn btn--small btn--danger" data-review-del="${r.id}">DELETE</button>
      </div>`).join('') : '<p class="admin__note">No reviews yet.</p>';
}

async function uploadSkin(file) {
  const note = document.getElementById('s-skin-note');
  if (!file) return;
  if (file.size > 300_000) { note.textContent = 'That file is too big. Use a 64x64 or 128x128 PNG.'; return; }
  const probe = new Image();
  probe.onload = () => { if (probe.width !== probe.height || ![64, 128, 256].includes(probe.width)) { note.textContent = `That image is ${probe.width}x${probe.height}. Use a square skin: 64x64 or 128x128.`; return; } sendSkin(file, probe.width); };
  probe.onerror = () => { note.textContent = 'That file is not a PNG image.'; };
  probe.src = URL.createObjectURL(file);
}

function sendSkin(file, size) {
  const note = document.getElementById('s-skin-note');
  note.textContent = 'Uploading skin…';
  const reader = new FileReader();
  reader.onload = async () => {
    try { const data = await api('/api/admin/skin', { method: 'POST', body: JSON.stringify({ dataUrl: reader.result }) }); const preview = document.getElementById('s-skin-preview'); if (preview) preview.src = data.skinUrl; state.settings.skinUrl = data.skinUrl; window.dispatchEvent(new CustomEvent('zv:settings', { detail: { ...window.__zvSettings, skin: data.skinUrl } })); note.textContent = `Skin ${size}x${size} uploaded. The character in the sky changed.`; } catch (error) { note.textContent = error.message; }
  };
  reader.readAsDataURL(file);
}

async function runAi() {
  const prompt = document.getElementById('ai-prompt').value.trim();
  const msg = document.getElementById('ai-message');
  if (!prompt) { msg.textContent = 'Tell me what to do.'; return; }
  msg.textContent = 'Working…';
  try { const data = await api('/api/admin/ai', { method: 'POST', body: JSON.stringify({ prompt }) }); msg.textContent = data.reply; await loadSettings(); await loadOffersAdmin(); await loadFaqAdmin(); await loadOffers(); await loadFaq(); } catch (error) { msg.textContent = error.message; }
}

async function loadPublic() {
  let products = []; let fresh = [];
  try { const data = await api('/api/products'); products = data.products || []; fresh = data.fresh || []; } catch (error) { console.warn('products api unreachable, using starter packs'); }
  state.products = products.length ? products : SEED;
  state.fresh = fresh;
  renderFeatured(); renderGrid(); renderDropbar();
}

function observeReveals(root) {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => { entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); } }); }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]', root).forEach((el) => { if (!el.classList.contains('is-in')) io.observe(el); });
}

function wire() {
  document.addEventListener('click', (event) => {
    const open = event.target.closest('[data-id]');
    if (open && (open.matches('.product__open, .card.product, #feature-open, #dropbar-go'))) { if (event.target.closest('.file__link')) return; event.preventDefault(); openSheet(open.dataset.id); return; }
    if (event.target.closest('[data-close]')) closeSheet();
    if (event.target.closest('#feature-open')) return;
  });
  $('#modal-files')?.addEventListener('change', updateCount);
  $('#modal-selall')?.addEventListener('click', () => { const boxes = $$('#modal-files input[type="checkbox"]'); const allOn = boxes.every((b) => b.checked); boxes.forEach((b) => (b.checked = !allOn)); updateCount(); });
  $('#modal-dl')?.addEventListener('click', () => { const urls = $$('#modal-files input[type="checkbox"]').filter((b) => b.checked).map((b) => b.dataset.url); downloadUrls(urls); });
  $('#modal-dlall')?.addEventListener('click', () => { const urls = $$('#modal-files input[type="checkbox"]').map((b) => b.dataset.url); downloadUrls(urls); });
  $('#dropbar-x')?.addEventListener('click', () => { $('#dropbar').hidden = true; });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeSheet(); });
  $('#admin-auth-form')?.addEventListener('submit', adminAuth);
  $('#admin-form')?.addEventListener('submit', saveProduct);
  $('#admin-logout')?.addEventListener('click', async () => { await api('/api/admin/logout', { method: 'POST' }).catch(() => {}); showAdmin(false); (location.hash = '#top'), location.reload(); });
  $('#admin-new')?.addEventListener('click', newForm);
  $('#admin-delete')?.addEventListener('click', deleteProduct);
  $('#f-image-file')?.addEventListener('change', (e) => uploadImage(e.target.files[0]));
  $('#s-banner-file')?.addEventListener('change', (e) => uploadImage(e.target.files[0], '#s-banner-image', '#s-banner-preview', '#admin-settings-message'));
  $('#admin-save-settings')?.addEventListener('click', saveSettings);
  $('#s-cursor-file')?.addEventListener('change', (e) => uploadImage(e.target.files[0], '#s-cursor-image', '#s-banner-preview', '#admin-settings-message'));
  $('#admin-send-mail')?.addEventListener('click', sendMail);
  $('#s-skin-file')?.addEventListener('change', (e) => uploadSkin(e.target.files[0]));
  $('#o-save')?.addEventListener('click', saveOffer);
  $('#f-save')?.addEventListener('click', saveFaq);
  $('#ai-run')?.addEventListener('click', runAi);
  $('#review-form')?.addEventListener('submit', submitReview);
  document.addEventListener('click', async (event) => {
    const off = event.target.closest('[data-offer-del]');
    if (off) { await api('/api/admin/offers/' + off.dataset.offerDel, { method: 'DELETE' }).catch(() => {}); await loadOffersAdmin(); await loadOffers(); return; }
    const tog = event.target.closest('[data-offer-toggle]');
    if (tog) { const row = tog.closest('[data-offer]'); const title = row?.querySelector('b')?.textContent || ''; await api('/api/admin/offers/' + tog.dataset.offerToggle, { method: 'PUT', body: JSON.stringify({ title, active: tog.dataset.active !== '1' }) }).catch(() => {}); await loadOffersAdmin(); await loadOffers(); return; }
    const faqDel = event.target.closest('[data-faq-del]');
    if (faqDel) { await api('/api/admin/faq/' + faqDel.dataset.faqDel, { method: 'DELETE' }).catch(() => {}); await loadFaqAdmin(); await loadFaq(); return; }
    const revDel = event.target.closest('[data-review-del]');
    if (revDel) { await api('/api/admin/reviews/' + revDel.dataset.reviewDel, { method: 'DELETE' }).catch(() => {}); await loadReviewsAdmin(); await loadReviews(); return; }
    const revTog = event.target.closest('[data-review-toggle]');
    if (revTog) { await api('/api/admin/reviews/' + revTog.dataset.reviewToggle, { method: 'PUT', body: JSON.stringify({ visible: revTog.dataset.visible !== '1' }) }).catch(() => {}); await loadReviewsAdmin(); await loadReviews(); }
  });
  $('#admin-list')?.addEventListener('click', (e) => { const item = e.target.closest('[data-edit]'); if (item) editProduct(item.dataset.edit); });
  $('#f-files')?.addEventListener('click', (e) => { if (e.target.closest('[data-remove-file]')) { const rows = $$('.filerow'); if (rows.length > 1) e.target.closest('.filerow').remove(); } });
  $('#f-add-file')?.addEventListener('click', () => { const wrap = $('#f-files'); const template = wrap.querySelector('.filerow'); const row = template.cloneNode(true); $$('input', row).forEach((i) => (i.value = '')); wrap.appendChild(row); });
  const openAdmin = () => { showAdmin(true); bootAdmin(); };
  $$('[data-admin]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); openAdmin(); }));
  window.addEventListener('hashchange', () => { if (location.hash === '#admin') openAdmin(); else showAdmin(false); });
  if (location.hash === '#admin') openAdmin();
}

loadSettings().then(() => { loadPublic(); loadOffers(); loadFaq(); loadReviews(); });
wireHelpBot();
wire();
