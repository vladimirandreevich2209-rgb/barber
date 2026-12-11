import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const store = require(path.resolve(process.cwd(), 'public', 'mmc-store.js')) as {
  STORAGE_KEY: string;
  MAX_MASTER_WORKS: number;
  DEFAULT_DATA: {
    services: {
      left: Array<{ id: string; title: string; items: Array<{ name: string; price: number; icon: string; desc?: string }> }>;
      right: Array<{ id: string; title: string; items: Array<{ name: string; price: number; icon: string; desc?: string }> }>;
    };
    masters: Array<{
      id: string;
      name: string;
      price: number;
      img: string;
      works: Array<{ src: string; title: string; desc: string }>;
    }>;
    lookbook: Array<{ id: string; src: string; alt: string; caption: string }>;
    contacts: {
      city: string;
      street: string;
      phone: string;
      hoursLabel: string;
      hoursValue: string;
      heroHoursShort: string;
      telegramUrl: string;
      vkUrl: string;
      maxUrl: string;
    };
    inclusions: Array<{ id: string; title: string; desc: string }>;
    reviews: Array<{ id: string; author: string; source: string; rating: string; master: string; visit: string; text: string }>;
    showcase: Array<{ id: string; kicker: string; title: string; priceLabel: string; desc: string; src: string; alt: string }>;
    promos: {
      displayMode?: string;
      items: Array<{
        id: string;
        active: boolean;
        displayMode: string;
        kicker: string;
        title: string;
        details: string;
        validUntil: string;
        ctaText: string;
        ctaHref: string;
        timerType: string;
        timerMinutes: number;
        timerEndAt: string;
        onExpire: string;
      }>;
    };
  };
  PROMO_TIMER_TYPES: Array<{ value: string; label: string }>;
  PROMO_EXPIRY_BEHAVIORS: Array<{ value: string; label: string }>;
  getDefaultData: () => typeof store.DEFAULT_DATA;
  formatPrice: (value: number | string | null | undefined) => string;
  normalizePhoneHref: (phone: string) => string;
  buildMasterRoleText: (master: { category?: string; reviews?: string }) => string;
  sanitizeExternalHttpUrl: (urlText: string) => string;
  sanitizeMediaSrc: (srcText: string, fallback?: string) => string;
  sanitizePromoHref: (hrefText: string) => string;
  normalizeTimerMinutes: (rawVal: unknown) => number;
  normalizeTimerEndAt: (rawText: unknown) => string;
  resolvePromoCountdownState: (
    promo: { id?: string; timerType?: string; timerMinutes?: number; timerEndAt?: string },
    nowMs: number,
    visitEndsMap: Record<string, number>
  ) => { timerType: string; key: string; endMs: number; remainingMs: number; expired: boolean; shouldPersist: boolean } | null;
  formatPromoCountdown: (remainingMs: number) => { compact: string; full: string };
  normalizeData: (raw: unknown) => typeof store.DEFAULT_DATA;
  loadData: (storage?: Storage) => typeof store.DEFAULT_DATA;
  saveData: (data: unknown, storage?: Storage) => typeof store.DEFAULT_DATA;
  resetData: (storage?: Storage) => typeof store.DEFAULT_DATA;
  exportJson: (data: unknown) => string;
  parseImportedJson: (text: string) => typeof store.DEFAULT_DATA;
};

const htmlPath = path.resolve(process.cwd(), 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const adminHtmlPath = path.resolve(process.cwd(), 'admin.html');
const adminHtml = fs.readFileSync(adminHtmlPath, 'utf8');
const storeSrc = fs.readFileSync(path.resolve(process.cwd(), 'public', 'mmc-store.js'), 'utf8');
const viteConfigSrc = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');

function createMockStorage(): Storage {
  const mem = new Map<string, string>();
  return {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(key: string) {
      return mem.has(key) ? mem.get(key)! : null;
    },
    key(index: number) {
      return Array.from(mem.keys())[index] ?? null;
    },
    removeItem(key: string) {
      mem.delete(key);
    },
    setItem(key: string, value: string) {
      mem.set(key, String(value));
    }
  };
}

test('has strictly 3 YClients booking links', () => {
  const yclientsUrl = 'https://n1101510.yclients.ru/company/1017313/personal/menu?o=';
  const matches = html.split(yclientsUrl).length - 1;
  assert.equal(matches, 3, `Expected exactly 3 YClients booking links, got ${matches}`);
});

test('contains zero banned AI-slop phrases', () => {
  const lower = html.toLowerCase();
  const banned = [
    'ждём в кресле',
    'ждем в кресле',
    'круги по дворам',
    'парковка у самого входа',
    'безупречная геометрия',
    'под анатомию',
    'камерная атмосфера',
    'погрузитесь в мир',
    'искусство барберинга',
    'индивидуальный подход',
    'подчеркнём вашу индивидуальность',
    'подчеркнем вашу индивидуальность',
    'премиальный сервис'
  ];
  for (const phrase of banned) {
    assert.equal(lower.includes(phrase), false, `Found banned phrase: ${phrase}`);
  }
});

test('meets 152-FZ zero external requests and zero forms/cookies/meta rules on index.html', () => {
  const lower = html.toLowerCase();
  assert.equal(/<form[\s>]/i.test(html), false, 'Found <form>');
  assert.equal(/<input[\s>]/i.test(html), false, 'Found <input>');
  assert.equal(/<iframe[\s>]/i.test(html), false, 'Found <iframe>');
  assert.equal(lower.includes('document.cookie'), false, 'Found document.cookie');
  assert.equal(lower.includes('fonts.googleapis.com'), false, 'Found Google Fonts');
  assert.equal(lower.includes('fonts.gstatic.com'), false, 'Found Google Fonts gstatic');
  assert.equal(lower.includes('instagram'), false, 'Found Instagram reference');
  assert.equal(lower.includes('facebook'), false, 'Found Facebook reference');
  assert.equal(lower.includes('meta.com'), false, 'Found Meta reference');
});

test('MMC_STORE defines curated 3-group service menu board and loads into index.html', () => {
  assert.ok(html.includes('<script src="mmc-store.js"></script>'));
  const menuData = store.DEFAULT_DATA.services;
  assert.equal(menuData.left.length, 2);
  assert.equal(menuData.right.length, 1);
  assert.deepEqual(
    [...menuData.left, ...menuData.right].map((g) => g.title),
    ['СТРИЖКИ', 'БОРОДА И БРИТЬЁ', 'КОМПЛЕКСЫ И УХОД']
  );

  for (const group of [...menuData.left, ...menuData.right]) {
    assert.ok(group.items.length >= 3 && group.items.length <= 6);
    for (const item of group.items) {
      assert.ok(item.name.length > 0);
      assert.equal(typeof item.price, 'number');
      assert.ok(item.price > 0);
    }
  }
});

test('uses single minimum-price column without grade filters, tabs, or accordions', () => {
  assert.equal(html.includes('data-grade-filter'), false);
  assert.equal(html.includes('data-grade-col'), false);
  assert.equal(html.includes('id="price-tabs"'), false);
  assert.equal(html.includes('id="price-accordion"'), false);
  assert.ok(html.includes('class="service-board"'));
  assert.ok(html.includes('service-item-dots'));
  assert.ok(storeSrc.includes("'от ' + String(num)"));
  assert.equal(html.includes('price-specs-grid'), false);
  assert.equal(html.includes('Офлайн-витрина'), false);
  assert.equal(html.includes('Включено в визит'), false);
  assert.equal(html.includes('Находка · 32Б'), false);
  assert.ok(html.includes('Работаем ежедневно'));
  assert.ok(html.includes('с 10:00 до 20:00'));
  assert.equal(html.includes('Понедельник — Пятница'), false);
  assert.equal(html.includes('Суббота — Воскресенье'), false);
  assert.equal(html.includes('Средний визит'), false);
});

test('lists all 6 masters including Ivan, Alexander, and Emanuil in MMC_STORE', () => {
  const names = store.DEFAULT_DATA.masters.map((m) => m.name);
  assert.deepEqual(names, ['Марина', 'Ирина', 'Виктория', 'Иван', 'Александр', 'Эмануил']);
  assert.ok(html.includes('renderMastersFromStore'));
  assert.ok(html.includes('id="masters-grid"'));
});

test('uses real photographs across all 8 lookbook & space items without SVG plates', () => {
  assert.equal(html.includes('look-plate'), false);
  assert.ok(html.includes('renderLookbookFromStore'));
  assert.ok(html.includes('id="lookbook-grid"'));
  const lookPaths = store.DEFAULT_DATA.lookbook.map((item) => item.src);
  assert.deepEqual(lookPaths, [
    'img/look-1.webp',
    'img/look-2.webp',
    'img/hero-interior.webp',
    'img/look-4.webp',
    'img/look-5.webp',
    'img/space-lounge.webp',
    'img/space-facade.webp',
    'img/space-tools.webp'
  ]);
  for (const rel of lookPaths) {
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public', rel)), true, `Missing lookbook asset: ${rel}`);
  }
});

test('bundles self-hosted woff2 fonts in public/fonts without local system fallback hacks', () => {
  assert.equal(html.includes('Liberation Sans'), false, 'Found Liberation Sans fallback');
  assert.ok(html.includes("font-family: 'MMC Display'"));
  assert.ok(html.includes("font-family: 'MMC Sans'"));
  assert.ok(html.includes("font-family: 'MMC Signature'"));
  assert.ok(html.includes("font-family: 'MMC Editorial'"));
  assert.ok(html.includes("font-family: 'MMC Mono'"));

  const fontUrls = [...html.matchAll(/url\('(fonts\/[^']+\.woff2)'\)/g)].map((m) => m[1]);
  assert.ok(fontUrls.length >= 15, `Expected >= 15 local woff2 font faces, got ${fontUrls.length}`);
  for (const relPath of fontUrls) {
    const absPath = path.resolve(process.cwd(), 'public', relPath);
    assert.equal(fs.existsSync(absPath), true, `Missing bundled font file: ${absPath}`);
  }
});

test('header has no duplicate address button while hero info bar keeps 3 balanced facts without redundant price scroll link', () => {
  assert.equal(html.includes('class="btn-address"'), false);
  assert.equal(html.includes('class="hero-price-link"'), false);
  assert.ok(html.includes('class="hero-address-trigger"'));
});

test('includes architectural scroll progress, tactile shimmer CTA, frosted glass, and below-the-fold reveals without SaaS neon bloat', () => {
  assert.ok(html.includes('id="scroll-progress"'));
  assert.ok(html.includes('class="btn-arrow"'));
  assert.ok(html.includes('data-reveal'));
  assert.ok(html.includes('backdrop-filter: blur('));
  assert.equal(/violet-|cyan-|pink-|neonPulse/i.test(html), false, 'Should not contain generic SaaS neon styles');
});

test('includes kinetic marquee, master filter & dossier modal, and lookbook lightbox without redundant on-site cart calculator', () => {
  assert.ok(html.includes('class="marquee-strip"'));
  assert.equal(html.includes('id="visit-builder"'), false);
  assert.equal(html.includes('service-check'), false);
  assert.ok(html.includes('id="masters-filter"'));
  assert.ok(html.includes('id="master-modal"'));
  assert.equal(html.includes('id="master-modal-book-scroll"'), false);
  assert.equal(html.includes('id="master-modal-services-link"'), false);
  assert.ok(html.includes('class="master-modal-rate-box"'));
  assert.ok(html.includes('id="master-modal-next"'));
  assert.ok(html.includes('id="lightbox-modal"'));
  assert.ok(html.includes('id="hero-reviews-count"'));
});

test('includes Hagi-inspired intro curtain, editorial serif accent, single-row editorial marquee, circular stamp, hero parallax, and compact crest footer', () => {
  assert.ok(html.includes('id="intro-curtain"'));
  assert.ok(html.includes('class="hero-accent"'));
  assert.ok(html.includes('id="hero-parallax"'));
  assert.ok(html.includes('id="hero-stamp"'));
  assert.equal(html.includes('marquee-track--reverse'), false);
  assert.equal(html.includes('class="action-strip"'), false);
  assert.ok(html.includes('class="marquee-item--editorial"'));
  assert.ok(html.includes('class="footer-shell"'));
  assert.ok(html.includes('class="footer-logo-svg" viewBox="0 0 220 134"'));
  const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
  assert.ok(footerMatch && !footerMatch[0].includes('<circle'), 'Footer logo must not contain circular crest border');
  assert.equal(html.includes('footer-hours-dots'), false);
  assert.ok(html.includes('class="footer-hours-stack tabular"'));
  assert.equal(html.includes('class="footer-wordmark"'), false);
  assert.ok(html.includes('--font-editorial'));
});

test('uses centered adaptive scroll-shrinking rounded capsule header and continuous dark marble canvas', () => {
  assert.ok(html.includes('id="site-header"'));
  assert.ok(html.includes('class="header-dock"'));
  assert.ok(html.includes('header-nav--left'));
  assert.ok(html.includes('header-nav--right'));
  assert.ok(html.includes('class="brand-svg" viewBox="0 0 220 134"'));
  assert.ok(html.includes('.site-header.is-scrolled'));
  assert.ok(html.includes('border-radius: 999px'));
  assert.ok(html.includes("siteHeader.classList.toggle('is-scrolled'"));
  assert.ok(html.includes('class="site-backdrop"'));
  assert.ok(html.includes('class="marble-veins-svg"'));
  assert.equal(html.includes('class="section section--paper"'), false);
  assert.ok(html.includes('class="section section--seamless"'));
  assert.ok(html.includes('--grain-tex: url("data:image/png;base64,'));
  assert.equal(html.includes('feTurbulence'), false);
  assert.ok(html.includes('--text: #ECE6DA'));
});

test('reveals master cards one-by-one per row with smooth bidirectional barber scissor cut', () => {
  assert.ok(html.includes("card.setAttribute('data-master-cut', '')"));
  assert.ok(html.includes('masterCardVeilOpen'));
  assert.ok(html.includes('masterCardVeilClose'));
  assert.equal(html.includes('void card.offsetWidth'), false);
  assert.ok(html.includes('masterCutSweepOpen'));
  assert.ok(html.includes('masterCutSweepClose'));
  assert.ok(html.includes('is-cutting-close'));
  assert.ok(html.includes('shearSnipTop'));
  assert.ok(html.includes('class="master-shears"'));
  assert.ok(html.includes('updateMasterScrollCuts'));
});

test('enforces strict mobile horizontal scroll lock and scissor overlay containment', () => {
  assert.ok(html.includes('overflow-x: clip;'));
  assert.ok(html.includes('overscroll-behavior-x: none;'));
  assert.ok(html.includes('touch-action: pan-y pinch-zoom;'));
  assert.ok(html.includes('overflow: clip;'));
  assert.ok(html.includes('height: 100lvh;'));
  assert.ok(html.includes('Math.max(0, window.scrollY'));
});

test('supports up to 10 captioned portfolio works per master in MMC_STORE and master modal', () => {
  assert.equal(store.MAX_MASTER_WORKS, 10);
  assert.ok(html.includes('const MAX_MASTER_WORKS = store.MAX_MASTER_WORKS;'));
  assert.ok(html.includes('master.works.slice(0, MAX_MASTER_WORKS)'));
  for (const id of [
    'id="master-works-section"',
    'id="master-work-counter"',
    'id="master-work-prev"',
    'id="master-work-next"',
    'id="master-work-img"',
    'id="master-work-title"',
    'id="master-work-desc"',
    'id="master-works-thumbs"'
  ]) {
    assert.ok(html.includes(id), `Missing portfolio modal element ${id}`);
  }

  const mastersById = new Map(store.DEFAULT_DATA.masters.map((m) => [m.id, m]));
  for (const masterId of ['marina', 'irina', 'victoria', 'ivan', 'alexander', 'emanuil']) {
    const master = mastersById.get(masterId);
    assert.ok(master, `Missing master ${masterId} in MMC_STORE`);
    assert.ok(Array.isArray(master.works), `Master ${masterId} must define a works array`);
    assert.ok(master.works.length >= 1 && master.works.length <= 10, `Master ${masterId} must have 1..10 works`);
    for (const work of master.works) {
      assert.ok(work.src.startsWith('img/'), `Work image for ${masterId} must use local img/ path`);
      assert.ok(work.title.trim().length > 0, `Work title for ${masterId} must be non-empty`);
      assert.ok(work.desc.trim().length > 0, `Work description for ${masterId} must be non-empty`);
    }
  }
});

test('MMC_STORE persists local DB CRUD, clamps master works to 10, formats phone & prices, and validates JSON import/export', () => {
  const mockStorage = createMockStorage();
  const initial = store.loadData(mockStorage);
  assert.equal(initial.masters.length, 6);
  assert.equal(store.formatPrice(2500), 'от 2 500 ₽');
  assert.equal(store.formatPrice(0), '—');
  assert.equal(store.normalizePhoneHref('8 (914) 555-12-34'), '+79145551234');
  assert.equal(store.normalizePhoneHref('+7 (914) 123-45-67'), '+79141234567');

  const draft = store.getDefaultData();
  draft.contacts.phone = '+7 (914) 777-88-99';
  draft.masters[0].price = 2900;
  draft.masters[0].works = Array.from({ length: 14 }, (_, i) => ({
    src: 'img/look-1.webp',
    title: `Стрижка ${i + 1}`,
    desc: `Описание ${i + 1}`
  }));

  const saved = store.saveData(draft, mockStorage);
  assert.equal(saved.masters[0].works.length, 10);

  const reloaded = store.loadData(mockStorage);
  assert.equal(reloaded.contacts.phone, '+7 (914) 777-88-99');
  assert.equal(reloaded.masters[0].price, 2900);
  assert.equal(reloaded.masters[0].works.length, 10);

  const emptyDraft = store.getDefaultData();
  emptyDraft.masters = [];
  emptyDraft.lookbook = [];
  const savedEmpty = store.saveData(emptyDraft, mockStorage);
  assert.equal(savedEmpty.masters.length, 0);
  assert.equal(savedEmpty.lookbook.length, 0);

  const exported = store.exportJson(reloaded);
  const parsed = store.parseImportedJson(exported);
  assert.equal(parsed.contacts.phone, '+7 (914) 777-88-99');
  assert.throws(() => store.parseImportedJson('{bad json'));
  assert.throws(() => store.parseImportedJson('{"hello":"world"}'));

  const afterReset = store.resetData(mockStorage);
  assert.equal(afterReset.masters.length, 6);
  assert.equal(afterReset.contacts.phone, '+7 (914) 000-00-00');
});

test('standalone admin.html footer demo button, username+password login gate, and server sync are wired correctly', () => {
  assert.ok(html.includes('href="admin.html"'), 'Public site footer must include demo link to admin.html');
  assert.ok(html.includes('syncFromServer'), 'Public site index.html must sync from server content API');
  assert.ok(html.includes('api/content'), 'Public site index.html must fetch api/content');
  assert.ok(viteConfigSrc.includes("admin: path.resolve(__dirname, 'admin.html')"), 'Vite config must include admin.html entry');

  assert.ok(adminHtml.includes('<meta name="robots" content="noindex, nofollow">'));
  assert.ok(adminHtml.includes('<script src="mmc-store.js"></script>'));
  assert.ok(adminHtml.includes('id="auth-gate"'));
  assert.ok(adminHtml.includes('id="auth-form"'));
  assert.ok(adminHtml.includes('id="auth-username-input"'));
  assert.ok(adminHtml.includes('id="auth-password-input"'));
  assert.ok(adminHtml.includes('minlength="4"'));
  assert.ok(adminHtml.includes('id="admin-shell" hidden'));
  assert.ok(adminHtml.includes('id="logout-btn"'));
  assert.ok(adminHtml.includes('data-tab="masters"'));
  assert.ok(adminHtml.includes('data-tab="services"'));
  assert.ok(adminHtml.includes('data-tab="lookbook"'));
  assert.ok(adminHtml.includes('data-tab="contacts"'));
  assert.ok(adminHtml.includes('data-tab="security"'));
  assert.ok(adminHtml.includes('id="add-master-btn"'));
  assert.ok(adminHtml.includes('id="add-work-btn"'));
  assert.ok(!adminHtml.includes('id="export-json-btn"'));
  assert.ok(!adminHtml.includes('id="import-json-btn"'));
  assert.ok(!adminHtml.includes('id="reset-db-btn"'));
  assert.equal(/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(adminHtml), false, 'Admin page must use local bundled fonts only');

  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  assert.equal(pkg.scripts?.dev, 'tsx server.ts');
  assert.equal(pkg.scripts?.start, 'node server.ts');

  const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
  assert.ok(/^ADMIN_USERNAME=/m.test(envExample), '.env.example must expose uncommented ADMIN_USERNAME=');
  assert.ok(/^ADMIN_PASSCODE=/m.test(envExample), '.env.example must expose uncommented ADMIN_PASSCODE=');

  assert.ok(adminHtml.includes('enterStaticDemoGate'), 'admin.html must support static/GitHub Pages demo mode');
  const ghWorkflowPath = path.resolve(process.cwd(), '.github/workflows/pages.yml');
  assert.equal(fs.existsSync(ghWorkflowPath), true, 'Missing .github/workflows/pages.yml for GitHub Pages deploy');
  const ghWorkflow = fs.readFileSync(ghWorkflowPath, 'utf8');
  assert.ok(ghWorkflow.includes('npm run build') && ghWorkflow.includes('./dist'), 'GitHub Pages workflow must build and upload dist');
});

test('server-auth hashes credentials with scrypt, supports username+password login, revokes sessions, enforces rate limits, and persists auth/content', async () => {
  const os = await import('node:os');
  const {
    hashPassword,
    verifyPassword,
    verifyEnvPasscode,
    createSessionManager,
    createRateLimiter,
    createFileAuthStore,
    createSiteContentStore
  } = await import('./server-auth.ts');

  const hash = hashPassword('admin');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('admin', hash), true);
  assert.equal(verifyPassword('wrongpass', hash), false);
  assert.equal(verifyPassword('admin', 'broken-hash'), false);

  assert.equal(verifyEnvPasscode('secret123', 'secret123'), true);
  assert.equal(verifyEnvPasscode('secret124', 'secret123'), false);

  const sessions = createSessionManager('test-session-secret-0123456789abcdef', 60_000);
  const issued1 = sessions.issueToken();
  const issued2 = sessions.issueToken();
  const bearer1 = `Bearer ${issued1.token}`;
  const bearer2 = `Bearer ${issued2.token}`;
  assert.equal(sessions.verifyBearerHeader(bearer1).valid, true);
  assert.equal(sessions.verifyBearerHeader('Bearer tampered.token').valid, false);
  assert.equal(sessions.verifyBearerHeader(undefined).valid, false);
  const v1 = sessions.verifyBearerHeader(bearer1);
  sessions.revokeAllExcept(v1.jti);
  assert.equal(sessions.verifyBearerHeader(bearer1).valid, true);
  assert.equal(sessions.verifyBearerHeader(bearer2).valid, false);
  sessions.revokeToken(bearer1);
  assert.equal(sessions.verifyBearerHeader(bearer1).valid, false);

  const limiter = createRateLimiter(3, 10_000);
  assert.equal(limiter.isBlocked('1.2.3.4'), false);
  limiter.recordFailure('1.2.3.4');
  limiter.recordFailure('1.2.3.4');
  assert.equal(limiter.isBlocked('1.2.3.4'), false);
  limiter.recordFailure('1.2.3.4');
  assert.equal(limiter.isBlocked('1.2.3.4'), true);
  limiter.reset('1.2.3.4');
  assert.equal(limiter.isBlocked('1.2.3.4'), false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmc-auth-test-'));
  try {
    const authStore = createFileAuthStore(tmpDir);
    assert.deepEqual(authStore.getStatus(''), { configured: false, source: 'unclaimed' });
    assert.equal(authStore.verifyLogin('admin', 'admin', '', '').source, 'unclaimed');

    authStore.claimInitialCredentials('admin', 'admin', '');
    assert.deepEqual(authStore.getStatus(''), { configured: true, source: 'local' });
    assert.throws(() => authStore.claimInitialCredentials('admin', 'secondpass', ''));
    assert.equal(authStore.verifyLogin('admin', 'admin', '', '').ok, true);
    assert.equal(authStore.verifyLogin('other', 'admin', '', '').ok, false);
    assert.equal(authStore.verifyLogin('admin', 'badpass', '', '').ok, false);

    authStore.changePassword('admin', 'nextpass2026', '');
    assert.equal(authStore.verifyLogin('admin', 'admin', '', '').ok, false);
    assert.equal(authStore.verifyLogin('admin', 'nextpass2026', '', '').ok, true);

    // Env credentials take precedence when configured
    assert.deepEqual(authStore.getStatus('env-override-secret'), { configured: true, source: 'env' });
    assert.equal(authStore.verifyLogin('manager', 'env-override-secret', 'manager', 'env-override-secret').ok, true);
    assert.equal(authStore.verifyLogin('admin', 'env-override-secret', 'manager', 'env-override-secret').ok, false);

    const contentStore = createSiteContentStore(tmpDir, store);
    const initial = contentStore.load() as { contacts: { phone: string } };
    assert.equal(initial.contacts.phone, '+7 (914) 000-00-00');

    const modified = store.getDefaultData();
    modified.contacts.phone = '+7 (914) 999-11-22';
    contentStore.save(modified);
    const reloaded = contentStore.load() as { contacts: { phone: string } };
    assert.equal(reloaded.contacts.phone, '+7 (914) 999-11-22');

    const afterReset = contentStore.reset() as { contacts: { phone: string } };
    assert.equal(afterReset.contacts.phone, '+7 (914) 000-00-00');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('security URI sanitization and SEO/GEO/AEO Schema.org metadata & landmarks are complete', () => {
  assert.equal(store.sanitizeExternalHttpUrl('javascript:alert(1)'), '');
  assert.equal(store.sanitizeExternalHttpUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(store.sanitizeExternalHttpUrl('https://t.me/mmc_barber'), 'https://t.me/mmc_barber');

  assert.equal(store.sanitizeMediaSrc('data:image/svg+xml,<svg onload=alert(1)>'), 'img/look-1.webp');
  assert.equal(store.sanitizeMediaSrc('../../etc/passwd'), 'img/look-1.webp');
  assert.equal(store.sanitizeMediaSrc('img/look-2.webp'), 'img/look-2.webp');
  assert.equal(store.sanitizeMediaSrc('data:image/webp;base64,AAAA'), 'data:image/webp;base64,AAAA');

  const dirty = store.getDefaultData();
  dirty.contacts.telegramUrl = 'javascript:alert(document.cookie)';
  dirty.masters[0].img = 'data:image/svg+xml;base64,PHN2Zz4=';
  const cleaned = store.normalizeData(dirty);
  assert.equal(cleaned.contacts.telegramUrl, '');
  assert.equal(cleaned.masters[0].img, 'img/master-ivan.webp');

  // SEO + GEO/AEO checks on index.html
  assert.ok(html.includes('<link rel="canonical" id="canonical-link"'));
  assert.ok(html.includes('<link rel="alternate" type="text/plain" title="LLMs Info" href="llms.txt">'));
  assert.ok(html.includes('<meta property="og:locale" content="ru_RU">'));
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(html.includes('<meta name="geo.region" content="RU-PRI">'));
  assert.ok(html.includes('id="faq"'));
  assert.ok(html.includes('<address class="footer-address-meta">'));

  // Footer must sit outside <main>
  const mainCloseIdx = html.indexOf('</main>');
  const footerOpenIdx = html.indexOf('<footer class="contacts-section"');
  assert.ok(mainCloseIdx > 0 && footerOpenIdx > mainCloseIdx, '<footer> must follow </main>');

  // Valid JSON-LD @graph containing HairSalon, FAQPage, WebSite
  const ldMatch = html.match(/<script type="application\/ld\+json" id="mmc-structured-data">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch && ldMatch[1], 'Missing #mmc-structured-data JSON-LD block');
  const parsedLd = JSON.parse(ldMatch[1]) as { '@graph': Array<{ '@type': string }> };
  const types = parsedLd['@graph'].map((n) => n['@type']);
  assert.ok(types.includes('HairSalon'));
  assert.ok(types.includes('FAQPage'));
  assert.ok(types.includes('WebSite'));

  // Crawlers & AI assistant discovery files
  for (const rel of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
    const p = path.resolve(process.cwd(), 'public', rel);
    assert.equal(fs.existsSync(p), true, `Missing public/${rel}`);
  }
});

test('includes interactive Hero barber-shears cursor and ink-cut reveal canvas with hidden craft asset', () => {
  assert.ok(html.includes('id="hero-cut-canvas"'));
  assert.ok(html.includes('id="hero-shears-cursor"'));
  assert.ok(html.includes('img/hero-reveal-craft.webp'));
  assert.ok(html.includes('stampCutSegment'));
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public', 'img', 'hero-reveal-craft.webp')));
});

test('includes visit inclusions, live 2GIS master-linked reviews, styling/certificate showcase, and corresponding admin CRUD editors', () => {
  const defaults = store.getDefaultData();
  assert.equal(defaults.inclusions.length, 4);
  assert.equal(defaults.reviews.length, 4);
  assert.equal(defaults.showcase.length, 4);

  for (const inc of defaults.inclusions) {
    assert.ok(inc.title.trim().length > 0);
    assert.ok(inc.desc.trim().length > 0);
    assert.equal(inc.title.includes('Бритва'), false, 'Straight-razor work is a separate paid service, not included by default');
  }
  assert.ok(defaults.inclusions.some((inc) => inc.desc.includes('по прайсу отдельно')));
  for (const rev of defaults.reviews) {
    assert.equal(rev.source, '2ГИС');
    assert.ok(rev.master.trim().length > 0);
    assert.ok(rev.visit.trim().length > 0);
    assert.ok(rev.text.trim().length > 10);
  }
  for (const item of defaults.showcase) {
    assert.ok(item.src.startsWith('img/showcase-'));
    const absPath = path.resolve(process.cwd(), 'public', item.src);
    assert.equal(fs.existsSync(absPath), true, `Missing showcase asset: ${absPath}`);
  }

  // Normalization & XSS media sanitization on new showcase items
  const dirty = store.getDefaultData();
  dirty.showcase[0].src = 'javascript:alert(1)';
  const normalized = store.normalizeData(dirty);
  assert.equal(normalized.showcase[0].src, 'img/showcase-morgans.webp');

  // Public site DOM containers & renderers (and strictly no rejected features)
  assert.ok(html.includes('id="service-inclusions-grid"'));
  assert.ok(html.includes('По умолчанию входит в каждый визит'));
  assert.ok(html.includes('id="reviews-grid"'));
  assert.ok(html.includes('renderReviewsFromStore'));
  assert.ok(html.includes('id="showcase-grid"'));
  assert.ok(html.includes('renderShowcaseFromStore'));
  assert.equal(html.includes('Формат визита'), false, 'Visit format selector must not exist');
  assert.equal(html.includes('памятка по переносу'), false, 'Cancellation memo must not exist');

  // Admin CRUD tabs & panels
  assert.ok(adminHtml.includes('data-tab="reviews"'));
  assert.ok(adminHtml.includes('data-tab="showcase"'));
  assert.ok(adminHtml.includes('id="inclusions-admin-panel"'));
  assert.ok(adminHtml.includes('renderReviewsTab'));
  assert.ok(adminHtml.includes('renderShowcaseTab'));
});

test('MMC_STORE and UI support per-card promotional signage modes, legacy migration, XSS href sanitization, and admin management', () => {
  const defaults = store.getDefaultData();
  assert.ok(defaults.promos.items.length >= 2);
  assert.equal(defaults.promos.items[0].active, true);
  assert.equal(defaults.promos.items[0].displayMode, 'always');
  assert.equal(defaults.promos.items[1].displayMode, 'once');
  assert.ok(defaults.promos.items[0].title.includes('10%'));
  assert.equal(defaults.promos.items[0].ctaHref, '#showcase');

  // Href sanitization
  assert.equal(store.sanitizePromoHref('#services'), '#services');
  assert.equal(store.sanitizePromoHref('https://t.me/mmc_barber'), 'https://t.me/mmc_barber');
  assert.equal(store.sanitizePromoHref('javascript:alert(1)'), '#services');
  assert.equal(store.sanitizePromoHref('data:text/html,<script>'), '#services');

  // Per-card displayMode + legacy top-level displayMode fallback
  const dirty = store.getDefaultData();
  dirty.promos.items[0].displayMode = 'invalid_mode';
  dirty.promos.displayMode = 'inline';
  dirty.promos.items[0].ctaHref = 'javascript:alert(document.cookie)';
  const normalized = store.normalizeData(dirty);
  assert.equal(normalized.promos.items[0].displayMode, 'inline');
  assert.equal(normalized.promos.items[0].ctaHref, '#services');

  const offCard = store.getDefaultData();
  offCard.promos.items[0].displayMode = 'off';
  const normalizedOff = store.normalizeData(offCard);
  assert.equal(normalizedOff.promos.items[0].displayMode, 'off');
  assert.equal(normalizedOff.promos.items[0].active, false);

  // DOM & Admin wiring
  assert.ok(html.includes('id="promo-strip-section"'));
  assert.ok(html.includes('id="promo-float-bar"'));
  assert.ok(html.includes('id="promo-float-close"'));
  assert.ok(html.includes('renderPromosFromStore'));
  assert.ok(html.includes('mmc_promo_dismissed_v1'));

  assert.ok(adminHtml.includes('data-tab="promos"'));
  assert.ok(adminHtml.includes('renderPromosTab'));
  assert.ok(adminHtml.includes('data-promo-display-mode'));
  assert.ok(!adminHtml.includes('id="promo-display-mode"'));
  assert.ok(adminHtml.includes('id="preset-promo-holiday-btn"'));
  assert.ok(adminHtml.includes('id="preset-promo-cosmetics-btn"'));
  assert.ok(adminHtml.includes('id="add-promo-btn"'));
});

test('promo countdown timers support visit (30-60m) and calendar deadline modes with clean formatting and admin controls', () => {
  assert.equal(store.PROMO_TIMER_TYPES.length, 3);
  assert.equal(store.PROMO_EXPIRY_BEHAVIORS.length, 2);

  // Normalization & clamping
  assert.equal(store.normalizeTimerMinutes(3), 45);
  assert.equal(store.normalizeTimerMinutes(30), 30);
  assert.equal(store.normalizeTimerMinutes(60), 60);
  assert.equal(store.normalizeTimerMinutes(5000), 1440);
  assert.equal(store.normalizeTimerEndAt('not-a-date'), '');
  assert.equal(store.normalizeTimerEndAt('2026-12-31T20:00'), '2026-12-31T20:00');

  const dirty = store.getDefaultData();
  dirty.promos.items[0].timerType = 'bogus_timer';
  dirty.promos.items[0].timerMinutes = -10;
  dirty.promos.items[0].onExpire = 'explode';
  const cleaned = store.normalizeData(dirty);
  assert.equal(cleaned.promos.items[0].timerType, 'none');
  assert.equal(cleaned.promos.items[0].timerMinutes, 45);
  assert.equal(cleaned.promos.items[0].onExpire, 'hide');

  // Visit mode: persists deadline on first view and reuses it without resetting
  const t0 = 1_765_000_000_000;
  const visitPromo = { id: 'p-visit', timerType: 'visit', timerMinutes: 45, timerEndAt: '', onExpire: 'keep' };
  const map: Record<string, number> = {};
  const firstVisit = store.resolvePromoCountdownState(visitPromo, t0, map);
  assert.ok(firstVisit);
  assert.equal(firstVisit.shouldPersist, true);
  assert.equal(firstVisit.expired, false);
  assert.equal(firstVisit.endMs, t0 + 45 * 60_000);
  map[firstVisit.key] = firstVisit.endMs;

  const laterVisit = store.resolvePromoCountdownState(visitPromo, t0 + 10 * 60_000, map);
  assert.ok(laterVisit);
  assert.equal(laterVisit.shouldPersist, false);
  assert.equal(laterVisit.remainingMs, 35 * 60_000);
  assert.equal(laterVisit.expired, false);

  const expiredVisit = store.resolvePromoCountdownState(visitPromo, t0 + 46 * 60_000, map);
  assert.ok(expiredVisit);
  assert.equal(expiredVisit.expired, true);
  assert.equal(expiredVisit.remainingMs, 0);

  // Calendar deadline mode
  const deadlineEnd = Date.parse('2026-12-31T20:00');
  const deadlinePromo = { id: 'p-ny', timerType: 'deadline', timerMinutes: 45, timerEndAt: '2026-12-31T20:00', onExpire: 'hide' };
  const activeDeadline = store.resolvePromoCountdownState(deadlinePromo, deadlineEnd - (3 * 86_400_000 + 2 * 3_600_000), {});
  assert.ok(activeDeadline);
  assert.equal(activeDeadline.expired, false);
  assert.equal(activeDeadline.shouldPersist, false);

  // Countdown formatting
  const fmtMultiDay = store.formatPromoCountdown(3 * 86_400_000 + 4 * 3_600_000 + 15 * 60_000);
  assert.equal(fmtMultiDay.compact, '3д 04ч');
  assert.equal(fmtMultiDay.full, '3 дн · 04:15');

  const fmtUnderHour = store.formatPromoCountdown(44 * 60_000 + 9_000);
  assert.equal(fmtUnderHour.compact, '44:09');
  assert.equal(fmtUnderHour.full, '44:09');

  const fmtHours = store.formatPromoCountdown(2 * 3_600_000 + 5 * 60_000 + 3_000);
  assert.equal(fmtHours.compact, '02:05:03');
  assert.equal(store.formatPromoCountdown(0).compact, '00:00');

  // Public HTML & Admin controls
  assert.ok(html.includes('id="promo-float-timer"'));
  assert.ok(html.includes('id="promo-float-timer-mobile"'));
  assert.ok(html.includes('id="promo-float-close-mobile"'));
  assert.ok(html.includes('createMmcCrestElement'));
  assert.ok(html.includes('PROMO_TIMERS_STORAGE_KEY'));
  assert.ok(html.includes('refreshPromoCountdownNodes'));
  assert.ok(adminHtml.includes('data-promo-timer-type'));
  assert.ok(adminHtml.includes('data-promo-timer-minutes'));
  assert.ok(adminHtml.includes('data-promo-mins-preset'));
  assert.ok(adminHtml.includes('data-promo-timer-end'));
  assert.ok(adminHtml.includes('data-promo-deadline-preset'));
  assert.ok(adminHtml.includes('data-promo-expire'));
});

test('footer developer credit links to ПУЛЬС with local brand logo asset', () => {
  assert.ok(html.includes('href="https://vladimirandreevich2209-rgb.github.io/digital/#top"'));
  assert.ok(html.includes('Разработка сайта — ПУЛЬС'));
  assert.ok(html.includes('src="img/pulse-logo.png"'));
  assert.equal(html.includes('assets/aistudio/'), false, 'Do not reference non-synced assets/aistudio/ paths in index.html');
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public', 'img', 'pulse-logo.png')),
    true,
    'Missing ПУЛЬС logo asset in public/img/pulse-logo.png'
  );
});

