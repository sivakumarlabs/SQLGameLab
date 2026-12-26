import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { DRILLS, TOPICS } from './content/drills';
import { SeoTitleStrategy } from './core/seo-title-strategy';
import { NAV_ITEMS } from './core/nav-items';
import { SqlEngine } from './core/sql/sql-engine';
import { SITE_PAGES } from './core/site-links';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: TitleStrategy, useClass: SeoTitleStrategy },
      ],
    });
  });

  it('has a route for every nav item and footer page', () => {
    const paths = routes.map((r) => r.path);
    for (const item of [...NAV_ITEMS, ...SITE_PAGES]) {
      expect(paths).toContain(item.path);
    }
  });

  it('sets a page title and meta description per route', async () => {
    await TestBed.inject(Router).navigateByUrl('/playground');
    expect(TestBed.inject(Title).getTitle()).toBe('Schema playground | SQLGameLab');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toContain('ER diagram');
  });

  it('points search engines at the public address, without the query string', async () => {
    await TestBed.inject(Router).navigateByUrl('/practice?topic=join');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://sqlgamelab.com/practice',
    );
    expect(TestBed.inject(Meta).getTag('name="robots"')).toBeNull();
  });

  it('describes each drill in its own words', async () => {
    TestBed.overrideProvider(SqlEngine, {
      useValue: { load: () => new Promise(() => undefined) },
    });
    await RouterTestingHarness.create('/practice/p-filter-1');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toContain(
      'Show the name and price of every product.',
    );
  });

  it.each(SITE_PAGES.map((p) => p.path))('renders /%s with a heading', async (path) => {
    const harness = await RouterTestingHarness.create(`/${path}`);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBeTruthy();
    expect(harness.routeNativeElement?.textContent).not.toContain('Coming soon');
  });

  it.each(TOPICS)('gives the $title topic its own page', async (topic) => {
    const harness = await RouterTestingHarness.create(`/practice/${topic.slug}`);
    expect(TestBed.inject(Title).getTitle()).toBe(`${topic.pageTitle} | SQLGameLab`);
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(topic.description);
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `https://sqlgamelab.com/practice/${topic.slug}`,
    );
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toContain(topic.pageTitle);
    const drillLinks = new Set(
      Array.from(page.querySelectorAll('a[href^="/practice/p-"]')).map((a) =>
        a.getAttribute('href'),
      ),
    );
    expect([...drillLinks].sort()).toEqual(
      DRILLS.filter((d) => d.topic === topic.id)
        .map((d) => `/practice/${d.id}`)
        .sort(),
    );
  });

  it('keeps topic slugs unique and apart from drill ids', () => {
    const slugs = TOPICS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(DRILLS.map((d) => d.id)).not.toContain(slug);
    }
  });

  it('links every topic page from the practice page', async () => {
    const harness = await RouterTestingHarness.create('/practice');
    const hrefs = Array.from(harness.routeNativeElement!.querySelectorAll('a')).map((a) =>
      a.getAttribute('href'),
    );
    for (const topic of TOPICS) {
      expect(hrefs).toContain(`/practice/${topic.slug}`);
    }
  });

  it('gives each section its own link-preview image', async () => {
    await TestBed.inject(Router).navigateByUrl('/practice/joins');
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toBe(
      'https://sqlgamelab.com/share/practice.png',
    );
    expect(TestBed.inject(Meta).getTag('property="og:url"')?.content).toBe(
      'https://sqlgamelab.com/practice/joins',
    );
    await TestBed.inject(Router).navigateByUrl('/about');
    expect(TestBed.inject(Meta).getTag('property="og:image"')?.content).toBe(
      'https://sqlgamelab.com/share/default.png',
    );
  });

  it('falls back to the not-found page', async () => {
    await TestBed.inject(Router).navigateByUrl('/does-not-exist');
    expect(TestBed.inject(Title).getTitle()).toBe('Page not found | SQLGameLab');
    expect(TestBed.inject(Meta).getTag('name="robots"')?.content).toBe('noindex');
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  });
});
