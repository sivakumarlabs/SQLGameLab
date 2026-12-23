import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Question, QuizTable, shuffledIndexes } from '../../core/quiz/quiz';
import type { Cell } from '../../core/sql/sql-types';

/** One quiz question: shows the material, takes one answer, then marks it. */
@Component({
  selector: 'app-question-card',
  templateUrl: './question-card.html',
})
export class QuestionCard {
  readonly question = input.required<Question>();
  /** Emits once, when the learner answers. */
  readonly answered = output<boolean>();

  /** The option or line picked in a choice, predict or bug question. */
  protected readonly picked = linkedSignal<Question, number | null>({
    source: this.question,
    computation: () => null,
  });
  /** The parts placed so far in an order question, by index in the right order. */
  protected readonly placed = linkedSignal<Question, number[]>({
    source: this.question,
    computation: () => [],
  });
  protected readonly done = linkedSignal<Question, boolean>({
    source: this.question,
    computation: () => false,
  });

  /** Display order of options or parts. Index 0 is always the right option. */
  protected readonly shuffled = computed(() => {
    const q = this.question();
    if (q.kind === 'choice' || q.kind === 'predict') return shuffledIndexes(q.options.length);
    if (q.kind === 'order') return shuffledIndexes(q.parts.length);
    return [];
  });

  protected readonly sql = computed(() => {
    const q = this.question();
    return q.kind === 'choice' || q.kind === 'predict' ? (q.sql ?? null) : null;
  });

  protected pick(index: number, right: number): void {
    if (this.done()) return;
    this.picked.set(index);
    this.finish(index === right);
  }

  protected place(index: number): void {
    if (this.done() || this.placed().includes(index)) return;
    this.placed.update((p) => [...p, index]);
  }

  protected unplace(index: number): void {
    if (this.done()) return;
    this.placed.update((p) => p.filter((i) => i !== index));
  }

  protected checkOrder(): void {
    if (this.done()) return;
    this.finish(this.placed().every((part, i) => part === i));
  }

  protected columnNames(table: QuizTable): string[] {
    return table.columns.map((c) => c.split(' ')[0]!);
  }

  protected show(cell: Cell): string {
    return cell === null ? 'NULL' : String(cell);
  }

  /** Colours for an option once the question is answered. */
  protected optionClass(index: number): string {
    if (!this.done()) return 'border-ink-200 bg-white hover:border-cobalt';
    if (index === 0) return 'border-ink-900 bg-highlight';
    if (index === this.picked()) return 'border-redpen bg-white text-redpen line-through';
    return 'border-ink-100 bg-white text-ink-500';
  }

  private finish(correct: boolean): void {
    this.done.set(true);
    this.answered.emit(correct);
  }
}
