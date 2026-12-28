const { test, expect } = require('@playwright/test');
const { injectAxe, checkA11y } = require('axe-playwright');

const APP_PAGES = [
  '/apps/',
  '/apps/datenschutz.html',
  '/apps/nutzungsbedingungen.html',
  '/apps/en/privacy.html',
  '/apps/en/terms.html',
];
const SERVICE_PAGES = ['/softwareentwicklung.html', '/ki-transformation.html'];
const PAGES = ['/', ...SERVICE_PAGES, '/impressum.html', '/datenschutz.html', ...APP_PAGES];
const pageLang = (path) => (path.startsWith('/apps/en/') ? 'en' : 'de');
const ORIGIN = 'https://code-alongsi.de';

test.describe('Content and behaviour', () => {

  test('headline is present without an eyebrow badge', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero__badge')).toHaveCount(0);
    await expect(page.locator('h1')).toHaveText('Cybersicherheit, KI & Software für den heimischen Mittelstand');
  });

  test('seven services with four bullets each, the two lead services link to their pages', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.service-card');
    await expect(cards).toHaveCount(7);
    await expect(page.locator('.service-card--lead .service-card__title')).toHaveText(['Softwareentwicklung', 'KI-Transformation']);
    for (const href of SERVICE_PAGES) await expect(page.locator(`.service-card--lead a[href="${href}"]`), href).toHaveCount(1);
    for (let i = 0; i < 7; i++) {
      await expect(cards.nth(i).locator('.service-card__list li')).toHaveCount(4);
    }
  });

  test('copy names the work without sales slogans (ui-smells R7)', async ({ page, request }) => {
    const slogans = /Handschlagqualität|Wenn es brennt|Empathische|integraler Bestandteil|Ihr Partner für|auf Augenhöhe|Buzzword|Mehrwert|zukunftsfit/i;
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('body'), path).not.toContainText(slogans);
      await expect(page.locator('.footer__tagline'), path).toHaveText('Cybersicherheit, KI und Softwareentwicklung in Graz');
    }
    expect(await (await request.get('/llms.txt')).text()).not.toMatch(slogans);
    await page.goto('/');
    for (const meta of ['meta[name="description"]', 'meta[property="og:description"]']) {
      expect(await page.locator(meta).getAttribute('content'), meta).not.toMatch(/Ihr Partner|Augenhöhe|Praxisnah, transparent/);
    }
  });

  test('mobile menu opens, closes and toggles inert', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    const menuToggle = page.locator('.header__menu-toggle');
    const mainNav = page.locator('.header__nav');

    await expect(menuToggle).toBeVisible();
    await expect(mainNav).toHaveAttribute('inert', '');

    await menuToggle.click();
    await expect(mainNav).not.toHaveAttribute('inert');
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'true');

    await menuToggle.click();
    await expect(mainNav).toHaveAttribute('inert', '');
    await expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('all internal links and anchors resolve', async ({ page, request }) => {
    await page.goto('/');
    const indexIds = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id));

    for (const path of PAGES) {
      await page.goto(path);
      const pageIds = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id));
      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
      for (const href of hrefs) {
        if (/^(mailto:|tel:|https?:)/.test(href)) continue;
        // Relative links would resolve differently below /apps/; the site uses root-absolute paths only.
        expect(href.startsWith('/') || href.startsWith('#'), `${path} -> ${href} must be root-absolute`).toBe(true);
        const [file, hash] = href.split('#');
        if (file && file !== '/') {
          const res = await request.get(file);
          expect(res.status(), `${path} -> ${href}`).toBe(200);
        }
        if (hash) {
          // '#x' points into the current page, '/#x' into the home page.
          const ids = file === '' ? pageIds : (file === '/' ? indexIds : null);
          if (ids) expect(ids, `${path} -> ${href}`).toContain(hash);
          // '/other/page#x' points into another page: its static HTML must carry id="x".
          else expect(await (await request.get(file)).text(), `${path} -> ${href}`).toContain(`id="${hash}"`);
        }
      }
    }
  });

});

test.describe('Styleguide "Bioluminescent Night"', () => {

  test('design tokens match the brand palette', async ({ page }) => {
    await page.goto('/');
    const tokens = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      const get = (n) => s.getPropertyValue(n).trim().toUpperCase();
      return {
        void: get('--color-void'), slate: get('--color-slate'), starlight: get('--color-starlight'),
        fern: get('--color-fern'), mint: get('--color-mint'), amber: get('--color-amber'),
      };
    });
    expect(tokens).toEqual({
      void: '#121212', slate: '#1E1E1E', starlight: '#E0E0E0',
      fern: '#4ADE80', mint: '#A7F3D0', amber: '#F59E0B',
    });
  });

  test('dark background, starlight text, brand typefaces', async ({ page }) => {
    await page.goto('/');
    const body = await page.evaluate(() => {
      const s = getComputedStyle(document.body);
      return { bg: s.backgroundColor, color: s.color, family: s.fontFamily };
    });
    expect(body.bg).toBe('rgb(18, 18, 18)');
    expect(body.color).toBe('rgb(224, 224, 224)');
    expect(body.family).toMatch(/^"?Inter"?/);

    const h1 = await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily);
    expect(h1).toMatch(/^"?Space Grotesk"?/);
  });

  test('brand fonts are self-hosted and actually load', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() =>
      [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
    expect(loaded).toContain('Inter');
    expect(loaded).toContain('Space Grotesk');
  });

});

test.describe('Security and privacy', () => {

  for (const path of PAGES) {
    test(`CSP is strict and ${path} makes no third-party requests`, async ({ page, baseURL }) => {
      const external = [];
      page.on('request', (req) => {
        const url = new URL(req.url());
        if (!['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol.startsWith('http')) {
          external.push(req.url());
        }
      });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("script-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(csp).not.toMatch(/https?:\/\//);
      expect(csp).not.toContain('unsafe-inline');
      expect(external).toEqual([]);
    });
  }

});

test.describe('Accessibility (WCAG 2.1 AA)', () => {

  for (const path of PAGES) {
    test(`axe audit ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await injectAxe(page);
      await checkA11y(page, null, {
        axeOptions: { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } },
        detailedReport: true,
        detailedReportOptions: { html: true },
      });
    });
  }

});

test.describe('Bot and AI readiness', () => {

  test('robots.txt allows crawlers, names AI agents and points to the sitemap', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/User-agent: \*\s+Allow: \//);
    for (const agent of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) {
      expect(body).toContain(`User-agent: ${agent}`);
    }
    expect(body).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
    expect(body).not.toMatch(/^Disallow:\s*\//m);
  });

  test('sitemap.xml lists every page with canonical absolute URLs', async ({ request, page }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const body = await res.text();
    const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(PAGES.map((p) => `${ORIGIN}${p}`));
    expect([...body.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)]).toHaveLength(PAGES.length);

    for (const path of PAGES) {
      await page.goto(path);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(locs).toContain(canonical);
    }
  });

  test('llms.txt follows the llmstxt.org structure and its site links exist', async ({ request }) => {
    const res = await request.get('/llms.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    const lines = body.split('\n');
    expect(lines[0]).toBe('# Code-Alongside');
    expect(body).toMatch(/^> .+/m);
    expect(body).toMatch(/^## Seiten$/m);
    expect(body).toMatch(/^## Leistungen$/m);
    expect(body).toMatch(/^## Kontakt$/m);
    expect(body).toMatch(/^## Apps$/m);

    const siteLinks = [...body.matchAll(/\]\((https:\/\/code-alongsi\.de[^)#]*)/g)].map((m) => m[1]);
    expect(siteLinks.length).toBeGreaterThan(0);
    for (const url of new Set(siteLinks)) {
      const local = url.replace(ORIGIN, '') || '/';
      const r = await request.get(local);
      expect(r.status(), url).toBe(200);
    }
  });

  test('security.txt has a contact and a future expiry date', async ({ request }) => {
    const res = await request.get('/.well-known/security.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/^Contact: mailto:peter@code-alongsi\.de$/m);
    const expires = body.match(/^Expires: (.+)$/m)[1];
    expect(new Date(expires).getTime()).toBeGreaterThan(Date.now());
  });

  test('home page exposes valid JSON-LD for the organisation and its services', async ({ page }) => {
    await page.goto('/');
    const raw = await page.locator('script[type="application/ld+json"]').textContent();
    const data = JSON.parse(raw);
    const graph = data['@graph'];
    const org = graph.find((n) => n['@type'] === 'ProfessionalService');
    expect(org.name).toBe('Code-Alongside');
    expect(org.address.addressLocality).toBe('Graz');
    expect(org.hasOfferCatalog.itemListElement).toHaveLength(7);
    expect(graph.find((n) => n['@type'] === 'WebSite').url).toBe(`${ORIGIN}/`);
  });

  for (const path of PAGES) {
    test(`${path} has the metadata crawlers and link previews need`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', pageLang(path));
      await expect(page.locator('title')).not.toBeEmpty();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40,}/);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:\/\/code-alongsi\.de\//);
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:description"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:url"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  }

  test('llms.txt lists every page of the site', async ({ request }) => {
    const body = await (await request.get('/llms.txt')).text();
    for (const path of PAGES) {
      expect(body, path).toContain(`](${ORIGIN}${path})`);
    }
  });

  test('content is fully present in the static HTML without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:8080/');
    await expect(page.locator('.service-card')).toHaveCount(7);
    await expect(page.locator('a[href^="mailto:peter@code-alongsi.de"]')).toBeVisible();
    await context.close();
  });

});

test.describe('Apps section (/apps/)', () => {

  const APPS = ['Sudoku Grove', 'Lernspiele Kids', 'Lernspiele Teens', 'Venomous Snake',
    'In Memoriam Pascal', 'LinguaFusion', 'The Knots of Alderwick', 'Buchstabenfährte', 'Themetrail',
    'Handduett', 'Taktfunke', 'Kaufstunde'];

  test('every page links to /apps/ and both service pages in the main navigation and the footer', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      for (const href of ['/apps/', ...SERVICE_PAGES]) {
        await expect(page.locator(`.footer a[href="${href}"]`), `${path} ${href}`).toHaveCount(1);
        await expect(page.locator(`#main-nav a[href="${href}"]`), `${path} ${href}`).toHaveCount(1);
      }
    }
  });

  test('every image carries its real aspect ratio and loads', async ({ page }) => {
    for (const path of ['/', ...SERVICE_PAGES, '/apps/']) {
      await page.goto(path);
      const broken = await page.evaluate(async () => {
        const images = [...document.querySelectorAll('main img')];
        for (const img of images) img.loading = 'eager';
        await Promise.all(images.map((img) => img.decode().catch(() => {})));
        return images.filter((img) => !img.naturalWidth || !img.hasAttribute('alt')
          || Math.abs(img.naturalWidth / img.naturalHeight - img.getAttribute('width') / img.getAttribute('height')) > 0.01)
          .map((img) => img.currentSrc || img.src);
      });
      expect(broken, path).toEqual([]);
    }
  });

  test('no page scrolls sideways between 320 and 1280 pixels', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 640, 900, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}`).toBeLessThanOrEqual(width);
      }
    }
  });

  test('overview lists the twelve apps, support contact and all legal pages', async ({ page }) => {
    await page.goto('/apps/');
    await expect(page.locator('h1')).toHaveText('Apps von Prof. Aufner');
    await expect(page.locator('.app-list__name')).toHaveText(APPS);
    await expect(page.locator('main a[href="mailto:peter@code-alongsi.de"]').first()).toBeVisible();
    for (const href of ['/apps/datenschutz.html', '/apps/nutzungsbedingungen.html', '/apps/en/privacy.html', '/apps/en/terms.html']) {
      await expect(page.locator(`main a[href="${href}"]`).first(), href).toBeVisible();
    }
    // No prices on the site: Google Play shows them.
    await expect(page.locator('main')).not.toContainText(/EUR|€/);
  });

  test('overview says the apps are on Google Play and links each published package (DE page and llms.txt)', async ({ page, request }) => {
    // Published in production (Play status 2026-12-12); name on the page -> applicationId.
    const PACKAGES = {
      'Sudoku Grove': 'org.aufner.lernspiele.sudoku', 'Lernspiele Kids': 'org.aufner.lernspiele.kids',
      'Lernspiele Teens': 'org.aufner.lernspiele.teens', 'Venomous Snake': 'org.aufner.lernspiele.snake',
      'In Memoriam Pascal': 'org.aufner.lernspiele.pascal', 'LinguaFusion': 'org.aufner.lernspiele.linguafusion',
      'The Knots of Alderwick': 'org.aufner.lernspiele.alderwick', 'Buchstabenfährte': 'org.aufner.lernspiele.buchstabenfaehrte',
      'Themetrail': 'org.aufner.lernspiele.themetrail', 'Handduett': 'org.aufner.lernspiele.handduett', // production 2026-12-28
      'Taktfunke': 'org.aufner.taktfunke',
      'Kaufstunde': 'org.aufner.kaufstunde', // production 2026-12-22
    };
    expect(Object.keys(PACKAGES)).toEqual(APPS);
    await page.goto('/apps/');
    await expect(page.locator('main')).not.toContainText(/noch nicht bei Google Play|in Vorbereitung/);
    await expect(page.locator('main')).toContainText('Die Apps sind bei Google Play erhältlich');
    await expect(page.locator('main a[href^="https://play.google.com/store/apps/details?id="]')).toHaveCount(APPS.length);
    for (const [name, id] of Object.entries(PACKAGES)) {
      const link = page.locator('.app-list__name a', { hasText: name });
      await expect(link, name).toHaveAttribute('href', `https://play.google.com/store/apps/details?id=${id}&hl=de`);
    }
    const llms = await (await request.get('/llms.txt')).text();
    expect(llms).not.toMatch(/noch nicht veröffentlicht/);
    for (const [name, id] of Object.entries(PACKAGES)) {
      expect(llms, name).toContain(`- [${name} bei Google Play](https://play.google.com/store/apps/details?id=${id})`);
    }
  });

  for (const path of APP_PAGES.slice(1)) {
    test(`${path} names the controller exactly as the Impressum, the date and the language alternate`, async ({ page }) => {
      await page.goto(path);
      const address = page.locator('main address');
      for (const line of ['Code-Alongside', 'Dipl.-Ing. Dipl.-Ing. Peter Wilhelm Aufner, BSc', 'Sandgasse 25/8', '8010 Graz', '+43 676 3838915', 'peter@code-alongsi.de']) {
        await expect(address, line).toContainText(line);
      }
      await expect(page.locator('.legal-section__updated')).toContainText(/21\. Dezember 2026|21 December 2026/);
      await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
      for (const app of APPS) await expect(page.locator('main'), app).toContainText(app);
    });
  }

  test('app terms: five-year support, defined essential duties, named ADR bodies (DE and EN)', async ({ page }) => {
    const cases = [
      {
        path: '/apps/nutzungsbedingungen.html',
        must: ['fünf Jahre ab der Veröffentlichung der jeweiligen App bei Google Play', '§ 18 Abs. 1 VGG',
          'Wesentlich sind Pflichten', 'auch für den Verlust von Daten', 'Internet Ombudsstelle',
          'Schlichtung für Verbrauchergeschäfte', 'fünf Werktagen'],
        mustNot: /zwei Jahre ab Ihrem Kauf|Verlust von Spielständen haftet der Anbieter nicht|nicht bereit oder verpflichtet/,
      },
      {
        path: '/apps/en/terms.html',
        must: ['five years from the release of the app concerned on Google Play', '§ 18(1) VGG',
          'Essential obligations are those', 'including for loss of data', 'Internet Ombudsstelle',
          'Schlichtung für Verbrauchergeschäfte', 'five working days'],
        mustNot: /two years from your purchase|not liable for loss of saved progress|neither willing nor obliged/,
      },
    ];
    for (const { path, must, mustNot } of cases) {
      await page.goto(path);
      const main = page.locator('main');
      for (const text of must) await expect(main, `${path}: ${text}`).toContainText(text);
      await expect(main, path).not.toContainText(mustNot);
      await expect(main.locator('a[href="https://www.ombudsstelle.at/"]'), path).toHaveCount(1);
      await expect(main.locator('a[href="https://www.verbraucherschlichtung.at/"]'), path).toHaveCount(1);
    }
  });

  test('app privacy: order data on Art. 6(1)(c) and (f) with Google as source, LinguaFusion install-time permissions', async ({ page }) => {
    const cases = [
      { path: '/apps/datenschutz.html', must: ['Quelle dieser Daten ist Google', 'Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an Support',
        'Start nach dem Neustart des Geräts', 'Wachhalten des Geräts'], mustNot: /Abwicklung des Kaufs und der Nutzungslizenz/ },
      { path: '/apps/en/privacy.html', must: ['This data comes from Google', 'Art. 6(1)(f) GDPR (legitimate interest in support',
        'starting after the device', 'keeping the device awake'], mustNot: /processing the purchase and the licence/ },
    ];
    for (const { path, must, mustNot } of cases) {
      await page.goto(path);
      const main = page.locator('main');
      for (const text of must) await expect(main, `${path}: ${text}`).toContainText(text);
      await expect(main, path).not.toContainText(mustNot);
    }
  });

  test('app terms: neutral contracting party, teachers and tutoring licence, withdrawal via Google Play, voluntary updates (DE and EN)', async ({ page }) => {
    const cases = [
      {
        path: '/apps/nutzungsbedingungen.html',
        must: ['Wer beim Kauf Ihr Vertragspartner ist, zeigt Google Play', 'in der Nachhilfe und in der Lernbegleitung',
          'braucht einen eigenen Kauf', 'Google Play holt Zustimmung und Bestätigung beim Kauf ein',
          'den Kaufpreis auch später über Google Play erstatten', 'Zusätzlich und freiwillig',
          'Diese Zusage schränkt Ihre gesetzlichen Rechte nicht ein'],
        mustNot: /Verkäufer und Ihr Vertragspartner für den Kauf ist Google|für persönliche, nicht kommerzielle Zwecke/,
      },
      {
        path: '/apps/en/terms.html',
        must: ['Google Play shows who your contracting party is', 'tutoring and learning support',
          'needs its own purchase', 'Google Play collects that consent and acknowledgement',
          'refund the price later through Google Play', 'In addition, and voluntarily',
          'This undertaking does not limit your statutory rights'],
        mustNot: /The seller and your contracting party for the purchase is|for personal, non-commercial purposes/,
      },
    ];
    for (const { path, must, mustNot } of cases) {
      await page.goto(path);
      const main = page.locator('main');
      for (const text of must) await expect(main, `${path}: ${text}`).toContainText(text);
      await expect(main, path).not.toContainText(mustNot);
    }
  });

  test('app privacy: on-device storage names § 165 Abs. 3 TKG 2021 (DE and EN)', async ({ page }) => {
    for (const [path, text] of [['/apps/datenschutz.html', '§ 165 Abs. 3 Telekommunikationsgesetz 2021'],
      ['/apps/en/privacy.html', '§ 165(3) Austrian Telecommunications Act 2021']]) {
      await page.goto(path);
      await expect(page.locator('main'), path).toContainText(text);
    }
  });

  test('legal pages name the trader in the GISA form', async ({ page }) => {
    for (const path of ['/impressum.html', '/datenschutz.html']) {
      await page.goto(path);
      await expect(page.locator('main'), path).toContainText('Dipl.-Ing. Dipl.-Ing. Peter Wilhelm Aufner, BSc');
    }
  });

  test('apps overview and English terms name the security contact, acknowledgement time and support period', async ({ page, request }) => {
    for (const [path, id, ack] of [['/apps/', 'sicherheit', 'fünf Werktagen'], ['/apps/en/terms.html', 'security', 'five working days']]) {
      await page.goto(path);
      const heading = page.locator(`h2#${id}`);
      await expect(heading, path).toHaveCount(1);
      const main = page.locator('main');
      await expect(main, path).toContainText(ack);
      await expect(main.locator('a[href="/.well-known/security.txt"]'), path).toHaveCount(1);
    }
    const txt = await (await request.get('/.well-known/security.txt')).text();
    expect(txt).toMatch(/^Policy: https:\/\/code-alongsi\.de\/apps\/#sicherheit$/m);
  });

  test('Impressum follows Austrian law (ECG, MedienG) and names the app business', async ({ page }) => {
    await page.goto('/impressum.html');
    const main = page.locator('main');
    for (const line of ['Code-Alongside', 'Dipl.-Ing. Dipl.-Ing. Peter Wilhelm Aufner, BSc', 'Sandgasse 25/8', '8010 Graz', '+43 676 3838915', 'peter@code-alongsi.de', 'ATU80792545']) {
      await expect(main, line).toContainText(line);
    }
    await expect(main).toContainText('§ 5 E-Commerce-Gesetz (ECG)');
    await expect(main).toContainText('§ 25 Mediengesetz (MedienG)');
    await expect(main).toContainText('Dienstleistungen in der automatischen Datenverarbeitung und Informationstechnik');
    await expect(main).toContainText('Magistrat der Stadt Graz');
    await expect(main).toContainText('Wirtschaftskammer Steiermark');
    await expect(main).toContainText(/Android-Apps/);
    await expect(main.locator('a[href^="https://www.ris.bka.gv.at/"]')).toHaveCount(1);
    // German norms and the discontinued EU ODR platform must not come back.
    await expect(main).not.toContainText(/TMG|RStV|Telemediengesetz|deutschen Urheberrecht|27 ?a Umsatzsteuergesetz|Online-Streitbeilegung/);
    await expect(main.locator('a[href*="ec.europa.eu/consumers/odr"]')).toHaveCount(0);
  });

  test('no page of the site contains an em dash', async ({ request }) => {
    for (const path of PAGES) {
      const html = await (await request.get(path)).text();
      expect(html.includes('\u2014'), path).toBe(false);
    }
  });

  test('English pages label the menu button in English', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/apps/en/privacy.html');
    const toggle = page.locator('.header__menu-toggle');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', 'Close menu');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-label', 'Open menu');
  });

});
