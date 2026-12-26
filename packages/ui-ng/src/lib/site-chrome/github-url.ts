const GITHUB_HOSTS: ReadonlySet<string> = new Set(['github.com', 'www.github.com']);

export function isGithubUrl(href: string): boolean {
  return URL.canParse(href) && GITHUB_HOSTS.has(new URL(href).hostname);
}
