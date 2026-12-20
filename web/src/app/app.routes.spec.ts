import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { SeoTitleStrategy } from './core/seo-title-strategy';
import { NAV_ITEMS } from './core/nav-items';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        { provide: TitleStrategy, useClass: SeoTitleStrategy },
      ],
    });
  });

  it('has a route for every nav item', () => {
    const paths = routes.map((r) => r.path);
    for (const item of NAV_ITEMS) {
      expect(paths).toContain(item.path);
    }
  });

  it('sets a page title and meta description per route', async () => {
    await TestBed.inject(Router).navigateByUrl('/playground');
    expect(TestBed.inject(Title).getTitle()).toBe('Schema playground | SQLGameLab');
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toContain('ER diagram');
  });

  it('falls back to the not-found page', async () => {
    await TestBed.inject(Router).navigateByUrl('/does-not-exist');
    expect(TestBed.inject(Title).getTitle()).toBe('Page not found | SQLGameLab');
  });
});
