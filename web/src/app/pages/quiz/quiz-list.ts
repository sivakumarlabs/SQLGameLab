import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QUIZZES } from '../../content/quizzes';
import { QuizScores } from '../../core/quiz/quiz-scores';

@Component({
  selector: 'app-quiz-list',
  imports: [RouterLink],
  template: `
    <section class="graph-paper border-b border-ink-100">
      <div class="mx-auto max-w-3xl px-4 py-12">
        <h1 class="text-4xl font-extrabold sm:text-5xl">Quizzes</h1>
        <p class="mt-4 text-lg leading-relaxed text-ink-700">
          Read SQL instead of writing it. Predict what a query returns, spot the line with the bug
          and put clauses in order. Every answer comes with a short explanation.
        </p>
      </div>
    </section>

    <section class="mx-auto max-w-3xl px-4 py-10" aria-label="All quizzes">
      <ul class="divide-y divide-ink-100 border-y border-ink-100">
        @for (quiz of quizzes; track quiz.id) {
          @let score = scores.get(quiz.id);
          <li>
            <a
              [routerLink]="['/quiz', quiz.id]"
              class="group flex items-center gap-4 py-5 hover:bg-white"
            >
              <span class="min-w-0 flex-1">
                <span class="block font-display text-xl font-extrabold group-hover:text-cobalt">{{
                  quiz.title
                }}</span>
                <span class="block text-ink-700">{{ quiz.about }}</span>
              </span>
              @if (score) {
                <span
                  class="shrink-0 rounded px-2 py-0.5 text-sm font-bold"
                  [class]="score.best === quiz.questions.length ? 'bg-highlight' : 'bg-ink-50'"
                  >Best {{ score.best }} of {{ quiz.questions.length }}</span
                >
              } @else {
                <span class="shrink-0 text-sm text-ink-500"
                  >{{ quiz.questions.length }} questions</span
                >
              }
            </a>
          </li>
        }
      </ul>
    </section>
  `,
})
export class QuizList {
  protected readonly scores = inject(QuizScores);
  protected readonly quizzes = QUIZZES;
}
