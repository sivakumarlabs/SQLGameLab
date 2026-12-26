export const REPO_URL = 'https://github.com/sivakumarlabs/sqlgamelab';
export const ISSUES_URL = `${REPO_URL}/issues`;

/** The site's owner and operator: an individual, not a company. Named in the Terms and footer. */
export const OWNER = 'Siva Kumar';
/** An unregistered trading name of the owner, so the Terms still name the owner. */
export const BRAND = 'EvolveEagle';
export const COUNTRY = 'India';

/** Pages about the site itself, linked from the footer. */
export const SITE_PAGES: readonly { path: string; label: string }[] = [
  { path: 'about', label: 'About' },
  { path: 'contact', label: 'Contact' },
  { path: 'privacy', label: 'Privacy' },
  { path: 'terms', label: 'Terms' },
  { path: 'licenses', label: 'Licenses' },
];
