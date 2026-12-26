import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_NAME = 'SQLGameLab';
/** The public address, used even on staging so search engines only ever list one copy. */
export const SITE_URL = 'https://sqlgamelab.com';

/**
 * Sections with their own link-preview image in public/share/; every other page uses
 * default.png. The images are drawn by scripts/make-share-images.mjs.
 */
const SHARE_IMAGES: Readonly<Record<string, string>> = {
  play: 'A SQL mystery story, one idea per level.',
  practice: 'SQL practice drills by topic.',
  quiz: 'SQL quizzes.',
  daily: 'A daily SQL puzzle.',
  playground: 'A schema playground for designing tables.',
  tools: 'Free SQL tools that run in your browser.',
};

/** The preview image and its description for a page address such as /practice/join. */
export function shareImageFor(path: string): { url: string; alt: string } {
  const section = path.split('/')[1] ?? '';
  const alt = SHARE_IMAGES[section];
  return alt
    ? { url: `${SITE_URL}/share/${section}.png`, alt: `${SITE_NAME}: ${alt}` }
    : {
        url: `${SITE_URL}/share/default.png`,
        alt: `${SITE_NAME}: learn SQL by playing, on real PostgreSQL in your browser.`,
      };
}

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

  /** Sets the address and image that link previews show for the page at `path`. */
  setShare(path: string): void {
    const image = shareImageFor(path);
    this.meta.updateTag({ property: 'og:url', content: SITE_URL + path });
    this.meta.updateTag({ property: 'og:image', content: image.url });
    this.meta.updateTag({ property: 'og:image:alt', content: image.alt });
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
