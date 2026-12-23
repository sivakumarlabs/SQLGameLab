import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ISSUES_URL, REPO_URL } from '../../core/site-links';
import { TextPage } from '../../shared/text-page';

@Component({
  selector: 'app-about',
  imports: [RouterLink, TextPage],
  template: `
    <app-text-page
      heading="About SQLGameLab"
      intro="A free, open-source way to learn SQL by solving puzzles on a real PostgreSQL database."
    >
      <h2>What you can do here</h2>
      <ul>
        <li>
          <a routerLink="/play">Play the story.</a> Solve a harbor mystery in 10 levels. Each one
          adds a single SQL idea.
        </li>
        <li>
          <a routerLink="/practice">Practice.</a> Short drills by topic, from SELECT to window
          functions.
        </li>
        <li>
          <a routerLink="/quiz">Take a quiz.</a> Predict the output, spot the bug or put the clauses
          in order.
        </li>
        <li>
          <a routerLink="/daily">Solve the daily puzzle.</a> One a day, the same for everyone.
        </li>
        <li>
          <a routerLink="/playground">Use the playground.</a> Design tables, connect them on a
          diagram and query your own schema.
        </li>
        <li>
          <a routerLink="/tools">Use the SQL tools.</a> Query CSV and Excel files, run PostgreSQL,
          format SQL or find a syntax error.
        </li>
      </ul>

      <h2>What makes it different</h2>
      <ul>
        <li>
          <strong>It's real PostgreSQL.</strong> The database runs inside your browser, so what you
          learn works the same way on the job.
        </li>
        <li>
          <strong>Wrong answers teach you something.</strong> You see which rows are right, which
          don't belong and which are missing.
        </li>
        <li><strong>There's nothing to set up.</strong> No account, no install and no payment.</li>
      </ul>

      <h2>Who makes it</h2>
      <p>
        SQLGameLab is made by Siva Kumar. It's built with Angular and
        <a href="https://pglite.dev" target="_blank" rel="noopener">PGlite</a>, and all of its code
        is <a [href]="repoUrl" target="_blank" rel="noopener">on GitHub</a>.
      </p>
      <p>
        Found a bug or have an idea for a level?
        <a [href]="issuesUrl" target="_blank" rel="noopener">Open an issue</a>.
      </p>
    </app-text-page>
  `,
})
export class About {
  protected readonly repoUrl = REPO_URL;
  protected readonly issuesUrl = ISSUES_URL;
}
