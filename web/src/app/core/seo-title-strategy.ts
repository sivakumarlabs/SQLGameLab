import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const SITE_NAME = 'SQLGameLab';
const DEFAULT_TITLE = `${SITE_NAME}: Learn SQL with free games and a PostgreSQL playground`;
const DEFAULT_DESCRIPTION =
  'Learn SQL for free with story games, practice drills, quizzes and a schema playground. ' +
  'Real PostgreSQL runs in your browser. No sign-up needed.';

/**
 * Sets the page title and meta description from each route's `title` and
 * `data.description`, so every page is indexable with its own text.
 */
@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} | ${SITE_NAME}` : DEFAULT_TITLE);

    let route = snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const description = (route.data['description'] as string | undefined) ?? DEFAULT_DESCRIPTION;
    this.meta.updateTag({ name: 'description', content: description });
  }
}
