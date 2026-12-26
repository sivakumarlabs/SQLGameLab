import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BRAND, COUNTRY, OWNER, REPO_URL } from '../../core/site-links';
import { TextPage } from '../../shared/text-page';

@Component({
  selector: 'app-terms',
  imports: [RouterLink, TextPage],
  templateUrl: './terms.html',
})
export class Terms {
  protected readonly repoUrl = REPO_URL;
  protected readonly brand = BRAND;
  protected readonly owner = OWNER;
  protected readonly country = COUNTRY;
}
