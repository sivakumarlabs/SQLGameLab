import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { QUIZZES, findQuiz } from '../../content/quizzes';
import { QuizScores } from '../../core/quiz/quiz-scores';
import { PageMeta, SITE_NAME } from '../../core/page-meta';
import { PageMissing } from '../../shared/page-missing';
import { QuestionCard } from './question-card';

/** Runs one quiz, a question at a time, then shows the score. */
@Component({
  selector: 'app-quiz-page',
  imports: [RouterLink, QuestionCard, PageMissing],
  templateUrl: './quiz-page.html',
})
export class QuizPage {
  /** From the route, e.g. "joins". */
  readonly quizId = input.required<string>();

  private readonly scores = inject(QuizScores);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly nextButton = viewChild<ElementRef<HTMLElement>>('nextButton');

  protected readonly quiz = computed(() => findQuiz(this.quizId()));
  /** Position in the quiz. Equal to the number of questions once it is over. */
  protected readonly at = linkedSignal({ source: this.quizId, computation: () => 0 });
  /** Whether each answered question was right, in order. */
  protected readonly results = linkedSignal<string, boolean[]>({
    source: this.quizId,
    computation: () => [],
  });

  protected readonly question = computed(() => this.quiz()?.questions[this.at()] ?? null);
  protected readonly answered = computed(() => this.results().length > this.at());
  protected readonly correct = computed(() => this.results().filter(Boolean).length);
  protected readonly nextQuiz = computed(() => {
    const index = QUIZZES.findIndex((q) => q.id === this.quizId());
    return QUIZZES[index + 1] ?? null;
  });

  constructor() {
    const meta = inject(PageMeta);
    effect(() => {
      const quiz = this.quiz();
      if (!quiz) return;
      meta.describe(
        `${quiz.title}: SQL quiz | ${SITE_NAME}`,
        `${quiz.about} ${quiz.questions.length} quick SQL questions, each with an explanation.`,
      );
    });
  }

  protected answer(correct: boolean): void {
    this.results.update((r) => [...r, correct]);
    this.focus(() => this.nextButton());
  }

  protected next(): void {
    const quiz = this.quiz()!;
    this.at.update((n) => n + 1);
    if (this.at() === quiz.questions.length) this.scores.record(quiz.id, this.correct());
    this.focus(() => this.heading());
  }

  protected restart(): void {
    this.at.set(0);
    this.results.set([]);
    this.focus(() => this.heading());
  }

  /** Moves focus after the view updates, so keyboard and screen reader users keep their place. */
  private focus(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
  }
}
