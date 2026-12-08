import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  createFileAuthStore,
  createRateLimiter,
  createSessionManager,
  createSiteContentStore,
  type MmcStoreApi
} from './src/server-auth.ts';

dotenv.config({ quiet: true });

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const require = createRequire(import.meta.url);
const mmcStore = require(path.resolve(__dirname, 'public', 'mmc-store.js')) as MmcStoreApi;

const DATA_DIR = path.resolve(__dirname, '.data');
const authStore = createFileAuthStore(DATA_DIR);
const contentStore = createSiteContentStore(DATA_DIR, mmcStore);
const sessionManager = createSessionManager(
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex')
);
const authLimiter = createRateLimiter(12, 10 * 60 * 1000);

interface AuthenticatedRequest extends Request {
  authJti?: string;
}

function getEnvUsername(): string {
  return String(process.env.ADMIN_USERNAME || '').trim();
}

function getEnvPasscode(): string {
  return String(process.env.ADMIN_PASSCODE || '').trim();
}

function getClientKey(req: Request): string {
  return String(req.ip || req.socket.remoteAddress || 'unknown');
}

function resolveSiteOrigin(req: Request): string {
  const configured = String(process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    try {
      return new URL(configured).origin;
    } catch {
      // Fallback to request headers
    }
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

function isBlockedInternalPath(reqPath: string): boolean {
  let decoded = reqPath;
  try {
    decoded = decodeURIComponent(reqPath);
  } catch {
    return true;
  }
  if (decoded.includes('..') || decoded.includes('\0')) {
    return true;
  }
  if (process.env.NODE_ENV !== 'production' && /^\/node_modules\/vite\/dist\/client\//i.test(decoded)) {
    return false;
  }
  const segments = decoded.split('/').filter(Boolean);
  if (segments.some((seg) => seg.startsWith('.'))) {
    return true;
  }
  return /^\/(src|node_modules)\b/i.test(decoded) ||
    /^\/(server\.ts|package\.json|package-lock\.json|bun\.lock|tsconfig\.json|vite\.config\.ts|metadata\.json|walkthrough\.md)$/i.test(decoded);
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const verified = sessionManager.verifyBearerHeader(req.headers.authorization);
  if (!verified.valid) {
    res.status(401).json({ error: 'Требуется авторизация администратора.' });
    return;
  }
  (req as AuthenticatedRequest).authJti = verified.jti;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path === '/admin.html' || req.path === '/admin' || req.path.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  app.use((req, res, next) => {
    if (isBlockedInternalPath(req.path)) {
      res.status(404).type('text/plain').send('Not Found');
      return;
    }
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  app.get('/robots.txt', (req, res) => {
    const origin = resolveSiteOrigin(req);
    res.type('text/plain; charset=utf-8').send([
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin.html',
      'Disallow: /api/',
      'Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid',
      '',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      'Disallow: /admin.html',
      'Disallow: /api/',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      'Disallow: /admin.html',
      'Disallow: /api/',
      '',
      'User-agent: PerplexityBot',
      'Allow: /',
      'Disallow: /admin.html',
      'Disallow: /api/',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      'Disallow: /admin.html',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`
    ].join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveSiteOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    res.type('application/xml; charset=utf-8').send([
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      '  <url>',
      `    <loc>${origin}/</loc>`,
      `    <lastmod>${today}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      '    <priority>1.0</priority>',
      '  </url>',
      '</urlset>'
    ].join('\n'));
  });

  app.get('/llms.txt', (req, res) => {
    const origin = resolveSiteOrigin(req);
    const data = contentStore.load() as {
      contacts?: {
        city?: string;
        street?: string;
        phone?: string;
        hoursValue?: string;
      };
      services?: {
        left?: Array<{ title: string; items: Array<{ name: string; price: number; desc?: string }> }>;
        right?: Array<{ title: string; items: Array<{ name: string; price: number; desc?: string }> }>;
      };
      masters?: Array<{ name: string; category: string; price: number; spec: string; reviews?: string }>;
    };
    const contacts = data.contacts || {};
    const groups = [...(data.services?.left || []), ...(data.services?.right || [])];
    const masters = data.masters || [];

    const lines = [
      '# MMC БАРБЕРШОП (Mari Men\'s Cuts) by Marina Bazhinova',
      '',
      `> Мужской барбершоп в городе ${contacts.city || 'Находка'} (${contacts.street || 'ул. Комсомольская, 32Б'}). Рейтинг 5.0 на основе 543+ отзывов клиентов в YClients.`,
      '',
      '## Основные факты',
      `- Адрес: Приморский край, ${contacts.city || 'г. Находка'}, ${contacts.street || 'ул. Комсомольская, 32Б'}`,
      `- Режим работы: ежедневно ${contacts.hoursValue || 'с 10:00 до 20:00'}`,
      `- Телефон: ${contacts.phone || '+7 (914) 000-00-00'}`,
      '- Онлайн-запись: https://n1101510.yclients.ru/company/1017313/personal/menu?o=',
      `- Официальный сайт: ${origin}/`,
      '',
      '## Услуги и минимальные цены (в рублях)'
    ];
    for (const group of groups) {
      lines.push(`### ${group.title}`);
      for (const item of group.items || []) {
        lines.push(`- ${item.name}: от ${item.price} ₽${item.desc ? ` — ${item.desc}` : ''}`);
      }
    }
    lines.push('', '## Команда мастеров');
    for (const m of masters) {
      lines.push(`- **${m.name}** (${m.category}${m.reviews ? `, ${m.reviews}` : ''}) — стрижка от ${m.price} ₽. ${m.spec}`);
    }
    lines.push(
      '',
      '## Частые вопросы (FAQ)',
      '- **Что делать, если не знаешь, какая стрижка подойдёт?** Покажите 1–2 фото-ориентира или скажите, сколько времени готовы тратить на укладку утром — мастер оценит рост волос и предложит вариант с прогнозом отрастания.',
      '- **С какого возраста стрижёте детей и как проходит «Отец и сын»?** Детские стрижки до 10 лет (от 1 300 ₽) и парный визит «Отец и сын» (от 2 700 ₽) без спешки, если ребёнок спокойно сидит в кресле.',
      '- **Сколько длится визит и что входит в стоимость стрижки?** 60 минут (комплекс с бородой 60–90 минут): консультация, мытьё до и после, стрижка, сушка и стайлинг без доплат.',
      '- **Сколько держится мужская завивка и заметен ли камуфляж седины?** Завивка (от 3 500 ₽) держится 3–5 месяцев при длине от 6–8 см; камуфляж седины (от 1 200 ₽) мягко тонирует за 15–20 минут и смывается без резкой границы.'
    );
    res.type('text/plain; charset=utf-8').send(lines.join('\n'));
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/content', (_req, res) => {
    res.json({ data: contentStore.load() });
  });

  app.get('/api/admin/auth/status', (req, res) => {
    const status = authStore.getStatus(getEnvPasscode());
    const session = sessionManager.verifyBearerHeader(req.headers.authorization);
    res.json({
      configured: status.configured,
      source: status.source,
      authenticated: session.valid
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const clientKey = getClientKey(req);
    if (authLimiter.isBlocked(clientKey)) {
      res.status(429).json({ error: 'Слишком много попыток. Повторите через несколько минут.' });
      return;
    }

    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        username?: string;
        password?: string;
      };
      authStore.claimInitialCredentials(
        String(body.username || ''),
        String(body.password || ''),
        getEnvPasscode()
      );
      authLimiter.reset(clientKey);
      const issued = sessionManager.issueToken();
      res.status(201).json({
        token: issued.token,
        expiresAt: issued.expiresAt,
        source: 'local'
      });
    } catch (err) {
      authLimiter.recordFailure(clientKey);
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const clientKey = getClientKey(req);
    if (authLimiter.isBlocked(clientKey)) {
      res.status(429).json({ error: 'Слишком много неверных попыток входа. Попробуйте позже.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      username?: string;
      password?: string;
    };
    const result = authStore.verifyLogin(
      String(body.username || ''),
      String(body.password || ''),
      getEnvUsername(),
      getEnvPasscode()
    );
    if (result.source === 'unclaimed') {
      res.status(409).json({ error: 'Учётная запись администратора ещё не задана. Настройте логин и пароль на экране первого входа.' });
      return;
    }
    if (!result.ok) {
      authLimiter.recordFailure(clientKey);
      res.status(401).json({ error: 'Неверный логин или пароль.' });
      return;
    }

    authLimiter.reset(clientKey);
    const issued = sessionManager.issueToken();
    res.json({
      token: issued.token,
      expiresAt: issued.expiresAt,
      source: result.source
    });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    sessionManager.revokeToken(req.headers.authorization);
    res.json({ ok: true });
  });

  app.post('/api/admin/auth/password', requireAdminAuth, (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        currentPassword?: string;
        newPassword?: string;
      };
      authStore.changePassword(
        String(body.currentPassword || ''),
        String(body.newPassword || ''),
        getEnvPasscode()
      );
      sessionManager.revokeAllExcept((req as AuthenticatedRequest).authJti);
      res.json({ ok: true });
    } catch (err) {
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: (err as Error).message });
    }
  });

  app.put('/api/admin/content', requireAdminAuth, (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Некорректный формат данных.' });
      return;
    }
    const rawData = 'data' in req.body ? (req.body as { data: unknown }).data : req.body;
    if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
      res.status(400).json({ error: 'Отсутствует объект контента.' });
      return;
    }
    const saved = contentStore.save(rawData);
    res.json({ data: saved });
  });

  app.post('/api/admin/reset', requireAdminAuth, (_req, res) => {
    const resetData = contentStore.reset();
    res.json({ data: resetData });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { extensions: ['html'], dotfiles: 'ignore' }));
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MMC server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
