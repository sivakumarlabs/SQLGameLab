import { RenderMode, ServerRoute } from '@angular/ssr';
import { CHAPTERS } from './content/chapter-1';
import { DRILLS } from './content/drills';
import { QUIZZES } from './content/quizzes';

/**
 * Every page is saved as HTML at build time, so search engines and link previews get real content
 * without running JavaScript. A route with a parameter must list its values here: hosting serves
 * files only, so an address with no saved page returns "not found".
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'play/:levelId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () =>
      CHAPTERS.flatMap((c) => c.levels.map((level) => ({ levelId: level.id }))),
  },
  {
    path: 'practice/:drillId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => DRILLS.map((drill) => ({ drillId: drill.id })),
  },
  {
    path: 'quiz/:quizId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => QUIZZES.map((quiz) => ({ quizId: quiz.id })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];
