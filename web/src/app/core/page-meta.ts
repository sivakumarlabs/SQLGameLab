import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_NAME = 'SQLGameLab';
/** The public address, used even on staging so search engines only ever list one copy. */
export const SITE_URL = 'https://sqlgamelab.com';

/** Writes the tags search engines and link previews read. */
@Injectable({ providedIn: 'root' })
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly head = inject(DOCUMENT).head;

  /** Pages with a parameter in the address call this with text about the item they show. */
  describe(title: string, description: string): void {
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
  }

  /** Sets the one address search engines should list, or keeps the page out of results. */
  setCanonical(path: string | null): void {
    this.head.querySelector('link[rel="canonical"]')?.remove();
    if (path === null) {
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      return;
    }
    this.meta.removeTag('name="robots"');
    const link = this.head.ownerDocument.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', SITE_URL + path);
    this.head.appendChild(link);
  }
}
