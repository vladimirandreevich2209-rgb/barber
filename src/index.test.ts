import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const htmlPath = path.resolve(process.cwd(), 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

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

test('meets 152-FZ zero external requests and zero forms/cookies/meta rules', () => {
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

test('SERVICE_MENU_DATA defines curated 3-group menu board without full tabs or accordions', () => {
  const match = html.match(/const SERVICE_MENU_DATA = (\{[\s\S]*?\});/);
  assert.ok(match, 'SERVICE_MENU_DATA block must exist in index.html');
  const menuData = new Function(`return ${match[1]};`)() as {
    left: Array<{ title: string; items: Array<{ name: string; price: number; icon: string }> }>;
    right: Array<{ title: string; items: Array<{ name: string; price: number; icon: string; desc?: string }> }>;
  };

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
  assert.ok(html.includes("'от ' + String(value)"));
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

test('lists all 6 masters including Ivan, Alexander, and Emanuil', () => {
  for (const name of ['Марина', 'Ирина', 'Виктория', 'Иван', 'Александр', 'Эмануил']) {
    assert.ok(html.includes(`<h3 class="master-name">${name}</h3>`), `Missing master ${name}`);
  }
});

test('uses real photographs across all 5 lookbook items without SVG plates', () => {
  assert.equal(html.includes('look-plate'), false);
  for (const imgPath of ['img/look-1.webp', 'img/look-2.webp', 'img/hero-interior.webp', 'img/look-4.webp', 'img/look-5.webp']) {
    assert.ok(html.includes(imgPath), `Missing lookbook photo ${imgPath}`);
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
  assert.ok(html.includes('feTurbulence'));
  assert.ok(html.includes('--text: #ECE6DA'));
});

test('reveals master cards one-by-one per row with smooth bidirectional barber scissor cut', () => {
  const cutMatches = html.match(/data-master-cut/g) || [];
  assert.equal(cutMatches.length, 6, `Expected 6 master cards with data-master-cut, got ${cutMatches.length}`);
  assert.ok(html.includes('masterCardCutOpen'));
  assert.ok(html.includes('masterCardCutClose'));
  assert.ok(html.includes('masterCutSweepOpen'));
  assert.ok(html.includes('masterCutSweepClose'));
  assert.ok(html.includes('is-cutting-close'));
  assert.ok(html.includes('shearSnipTop'));
  assert.ok(html.includes('class="master-shears"'));
  assert.ok(html.includes('updateMasterScrollCuts'));
});

