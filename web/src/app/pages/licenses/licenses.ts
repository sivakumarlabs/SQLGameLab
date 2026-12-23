import { Component } from '@angular/core';
import { REPO_URL } from '../../core/site-links';
import { TextPage } from '../../shared/text-page';

@Component({
  selector: 'app-licenses',
  imports: [TextPage],
  template: `
    <app-text-page
      heading="Licenses"
      intro="SQLGameLab is open source, and it's built on other people's open-source work."
    >
      <h2>SQLGameLab</h2>
      <p>
        Copyright © 2026 Siva Kumar. Released under the
        <a [href]="repoUrl + '/blob/main/LICENSE'" target="_blank" rel="noopener"
          >GNU AGPL-3.0 license</a
        >. The full source is <a [href]="repoUrl" target="_blank" rel="noopener">on GitHub</a>.
      </p>

      <h2>Software and fonts used here</h2>
      <ul>
        @for (item of items; track item.name) {
          <li>
            <a [href]="item.url" target="_blank" rel="noopener">{{ item.name }}</a>:
            {{ item.use }} ({{ item.license }})
          </li>
        }
      </ul>
      <p>
        <a href="/third-party-licenses.txt" target="_blank">Read every license in full</a>,
        including the smaller libraries these depend on.
      </p>
    </app-text-page>
  `,
})
export class Licenses {
  protected readonly repoUrl = REPO_URL;
  protected readonly items = [
    { name: 'PGlite', url: 'https://pglite.dev', use: 'runs the database', license: 'Apache-2.0' },
    {
      name: 'PostgreSQL',
      url: 'https://www.postgresql.org',
      use: 'the database inside PGlite',
      license: 'PostgreSQL License',
    },
    { name: 'Angular', url: 'https://angular.dev', use: 'web framework', license: 'MIT' },
    { name: 'CodeMirror', url: 'https://codemirror.net', use: 'SQL editor', license: 'MIT' },
    {
      name: 'SQL Formatter',
      url: 'https://github.com/sql-formatter-org/sql-formatter',
      use: 'formats SQL',
      license: 'MIT',
    },
    {
      name: 'libpg-query',
      url: 'https://github.com/constructive-io/libpg-query-node',
      use: "PostgreSQL's parser, used by the syntax checker",
      license: 'MIT',
    },
    {
      name: 'Papa Parse',
      url: 'https://www.papaparse.com',
      use: 'reads CSV files',
      license: 'MIT',
    },
    {
      name: 'read-excel-file and write-excel-file',
      url: 'https://gitlab.com/catamphetamine/read-excel-file',
      use: 'read and write Excel files',
      license: 'MIT',
    },
    { name: 'RxJS', url: 'https://rxjs.dev', use: 'used by Angular', license: 'Apache-2.0' },
    { name: 'Tailwind CSS', url: 'https://tailwindcss.com', use: 'styling', license: 'MIT' },
    {
      name: 'Bricolage Grotesque',
      url: 'https://github.com/ateliertriay/bricolage',
      use: 'heading font',
      license: 'OFL-1.1',
    },
    {
      name: 'Atkinson Hyperlegible Next',
      url: 'https://github.com/googlefonts/atkinson-hyperlegible-next',
      use: 'text font',
      license: 'OFL-1.1',
    },
    {
      name: 'JetBrains Mono',
      url: 'https://github.com/JetBrains/JetBrainsMono',
      use: 'code font',
      license: 'OFL-1.1',
    },
  ];
}
