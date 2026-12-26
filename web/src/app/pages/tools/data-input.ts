import { DecimalPipe } from '@angular/common';
import { Component, computed, input, model, output, signal } from '@angular/core';

const MAX_BYTES = 20 * 1024 * 1024;

/** A box to paste data into, or a file picker. Files are read in the browser, never uploaded. */
@Component({
  selector: 'app-data-input',
  imports: [DecimalPipe],
  template: `
    <div class="flex min-h-11 flex-wrap items-center justify-between gap-3">
      <h2 class="text-xl font-extrabold">{{ heading() }}</h2>
      <div class="flex items-center gap-5">
        <label
          class="cursor-pointer font-bold text-cobalt focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-cobalt hover:underline"
        >
          Open a file
          <input type="file" class="sr-only" [accept]="accept()" (change)="open($event)" />
        </label>
        <button type="button" class="font-bold text-cobalt hover:underline" (click)="clear()">
          Clear
        </button>
      </div>
    </div>
    @if (file(); as f) {
      <p class="mt-2 rounded-xl border-2 border-ink-200 bg-white p-4">
        <strong class="[overflow-wrap:anywhere]">{{ f.name }}</strong>
        ({{ kilobytes() | number: '1.0-0' }} KB) is open. It stays on your device.
      </p>
    } @else {
      <textarea
        class="mt-2 block h-56 w-full rounded-xl border-2 border-ink-200 bg-white p-4 font-mono text-[15px] whitespace-pre"
        spellcheck="false"
        [attr.aria-label]="heading()"
        [placeholder]="hint()"
        [value]="text()"
        (input)="text.set($any($event.target).value)"
      ></textarea>
    }
    @if (problem()) {
      <p class="mt-2 text-redpen" role="alert">{{ problem() }}</p>
    }
  `,
})
export class DataInput {
  readonly heading = input.required<string>();
  readonly hint = input('');
  /** File types offered by the picker, e.g. ".csv,.tsv". */
  readonly accept = input.required<string>();
  readonly text = model.required<string>();
  /** The name of a file, without its ending, when one is opened. */
  readonly opened = output<string>();

  protected readonly file = signal<File | null>(null);
  protected readonly problem = signal('');
  protected readonly kilobytes = computed(() => Math.max(1, (this.file()?.size ?? 0) / 1024));

  protected async open(event: Event): Promise<void> {
    const picker = event.target as HTMLInputElement;
    const file = picker.files?.[0];
    // Lets the same file be picked again after it changed.
    picker.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) {
      this.problem.set('That file is over 20 MB, which is too large to convert in a browser.');
      return;
    }
    try {
      const text = await file.text();
      // Excel files and other binary formats hold bytes that text never does.
      if (text.includes('\0')) {
        this.problem.set(
          'That is not a text file. For Excel files, use the Excel to SQL converter.',
        );
        return;
      }
      this.problem.set('');
      this.file.set(file);
      this.text.set(text);
      this.opened.emit(file.name.replace(/\.[^.]*$/, ''));
    } catch {
      this.problem.set('The file could not be read. Try opening it again.');
    }
  }

  protected clear(): void {
    this.file.set(null);
    this.problem.set('');
    this.text.set('');
  }
}
