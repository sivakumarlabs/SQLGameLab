import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TextPage } from '../../shared/text-page';

/**
 * Keep this page true. Update it, and its date, in the same pull request as any change to what
 * the app stores, which outside services it calls, or which Cloudflare features are on.
 */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink, TextPage],
  templateUrl: './privacy.html',
})
export class Privacy {}
