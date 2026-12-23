import { Component, input, output, signal } from '@angular/core';

/** A place to drop files, or pick them. Files are read in the browser, never uploaded. */
@Component({
  selector: 'app-file-drop',
  template: `
    <label
      class="block cursor-pointer rounded-xl border-2 border-dashed px-6 text-center focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-cobalt hover:border-cobalt"
      [class]="
        (compact() ? 'py-4 ' : 'py-10 ') +
        (over() ? 'border-cobalt bg-highlight-soft' : 'border-ink-400 bg-white')
      "
      (dragover)="$event.preventDefault(); over.set(true)"
      (dragleave)="over.set(false)"
      (drop)="drop($event)"
    >
      <span class="font-bold text-cobalt" [class.text-xl]="!compact()">{{ label() }}</span>
      <span class="block text-ink-700">{{ detail() }}</span>
      <input
        type="file"
        class="sr-only"
        [accept]="accept()"
        [multiple]="multiple()"
        (change)="pick($event)"
      />
    </label>
  `,
})
export class FileDrop {
  readonly label = input.required<string>();
  readonly detail = input('');
  readonly accept = input.required<string>();
  readonly multiple = input(false);
  readonly compact = input(false);
  readonly opened = output<File[]>();

  protected readonly over = signal(false);

  protected pick(event: Event): void {
    const picker = event.target as HTMLInputElement;
    const files = [...(picker.files ?? [])];
    // Lets the same file be picked again after it changed.
    picker.value = '';
    if (files.length) this.opened.emit(files);
  }

  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    const files = [...(event.dataTransfer?.files ?? [])];
    if (files.length) this.opened.emit(this.multiple() ? files : files.slice(0, 1));
  }
}
