import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { TOOLS } from './content/tools';
import { NAV_ITEMS } from './core/nav-items';
import { REPO_URL, SITE_PAGES } from './core/site-links';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the brand and every main nav link', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('header')?.textContent).toContain('SQLGameLab');
    const links = Array.from(el.querySelectorAll('#main-menu a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(NAV_ITEMS.map((i) => i.label));
  });

  it('shows the open-source license in the footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('footer')?.textContent).toContain(
      'AGPL-3.0',
    );
  });

  it('links every screen, tool and site page from the footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('footer a');
    const hrefs = Array.from(links).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        ...NAV_ITEMS.map((i) => `/${i.path}`),
        ...TOOLS.map((t) => `/tools/${t.slug}`),
        ...SITE_PAGES.map((p) => `/${p.path}`),
        '/third-party-licenses.txt',
        REPO_URL,
      ]),
    );
  });

  it('names the owner and brand in the footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).querySelector('footer')?.textContent;
    expect(text).toContain('© 2026 Siva Kumar');
    expect(text).toContain('An EvolveEagle product');
  });
});
