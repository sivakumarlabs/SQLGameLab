import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ISSUES_URL } from '../../core/site-links';
import { TextPage } from '../../shared/text-page';

@Component({
  selector: 'app-contact',
  imports: [RouterLink, TextPage],
  template: `
    <app-text-page
      heading="Contact"
      intro="Questions, bug reports and ideas all go to the project's issue list on GitHub."
    >
      <p>
        <a
          [href]="issuesUrl + '/new'"
          target="_blank"
          rel="noopener"
          class="btn bg-cobalt text-white hover:bg-cobalt-dark"
          >Open an issue on GitHub</a
        >
      </p>
      <p>
        You need a free GitHub account to post. Issues are public, so leave out passwords, personal
        details and anything else you want to keep private.
      </p>

      <h2>Reporting a bug</h2>
      <p>These details make a bug much quicker to fix:</p>
      <ul>
        <li>the level or page you were on</li>
        <li>the SQL you ran</li>
        <li>what you expected, and what happened instead</li>
        <li>your browser and device</li>
      </ul>
      <p>
        It may already be reported, so
        <a [href]="issuesUrl" target="_blank" rel="noopener">check the open issues</a> first.
      </p>

      <h2>Privacy questions</h2>
      <p>
        The <a routerLink="/privacy">privacy page</a> explains what is stored and how to delete it.
        If something there is unclear, open an issue and ask.
      </p>
    </app-text-page>
  `,
})
export class Contact {
  protected readonly issuesUrl = ISSUES_URL;
}
