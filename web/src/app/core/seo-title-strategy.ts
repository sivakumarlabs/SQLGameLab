import { Injectable, inject } from '@angular/core';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { PageMeta, SITE_NAME } from './page-meta';

const DEFAULT_TITLE = `${SITE_NAME}: Learn SQL with free games and a PostgreSQL playground`;
const DEFAULT_DESCRIPTION =
  'Learn SQL for free with story games, practice drills, quizzes and a schema playground. ' +
  'Real PostgreSQL runs in your browser. No sign-up needed.';

/**
 * Sets the page title, meta description and canonical address from each route's `title` and
 * `data.description`. Routes with `data.noindex` are kept out of search results.
 */
@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  private readonly pageMeta = inject(PageMeta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route = snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const pageTitle = this.buildTitle(snapshot);
    this.pageMeta.describe(
      pageTitle ? `${pageTitle} | ${SITE_NAME}` : DEFAULT_TITLE,
      (route.data['description'] as string | undefined) ?? DEFAULT_DESCRIPTION,
    );
    const path = snapshot.url.split(/[?#]/)[0]!;
    this.pageMeta.setCanonical(route.data['noindex'] === true ? null : path);
    this.pageMeta.setShare(path);
  }
}
