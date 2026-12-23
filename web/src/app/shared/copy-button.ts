import { Component, input, signal } from '@angular/core';

/** Copies text and says so for a moment. */
@Component({
  selector: 'app-copy-button',
  template: `
    <button
      type="button"
      class="btn bg-cobalt py-2 text-white hover:bg-cobalt-dark"
      [disabled]="!text()"
      (click)="copy()"
    >
      {{ state() === 'copied' ? 'Copied' : 'Copy' }}
    </button>
    <span class="sr-only" role="status">{{ state() === 'copied' ? 'Copied.' : '' }}</span>
    @if (state() === 'blocked') {
      <p class="mt-1 text-sm text-redpen" role="alert">
        Your browser blocked the clipboard. Select the text and copy it.
      </p>
    }
  `,
})
export class CopyButton {
  readonly text = input.required<string>();
  protected readonly state = signal<'idle' | 'copied' | 'blocked'>('idle');

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.state.set('copied');
    } catch {
      this.state.set('blocked');
    }
    setTimeout(() => this.state.set('idle'), 3000);
  }
}
