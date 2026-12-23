import { Component } from '@angular/core';

/** A 3 x 3 table with one highlighted cell: the row you found. */
@Component({
  selector: 'app-logo-mark',
  template: `
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="26" height="26" rx="5" fill="#18213F" />
      <rect x="5" y="5" width="18" height="4" rx="1" fill="#7EA6FF" />
      <rect x="5" y="12" width="8" height="4" rx="1" fill="#5F6B91" />
      <rect x="15" y="12" width="8" height="4" rx="1" fill="#FFE066" />
      <rect x="5" y="19" width="8" height="4" rx="1" fill="#5F6B91" />
      <rect x="15" y="19" width="8" height="4" rx="1" fill="#5F6B91" />
    </svg>
  `,
})
export class LogoMark {}
