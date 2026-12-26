import { describe, expect, it } from 'vitest';
import { isGithubUrl } from './github-url';

describe('isGithubUrl', () => {
  it.each(['https://github.com/acme/widget', 'https://www.github.com/acme', 'http://GitHub.com'])(
    'accepts %s',
    (href) => {
      expect(isGithubUrl(href)).toBe(true);
    },
  );

  it.each([
    '/github',
    '/docs/github.com',
    'github.com/acme',
    'https://gist.github.com/acme',
    'https://github.com.evil.test/acme',
    'https://docs.test/?next=https://github.com/acme',
    '',
  ])('rejects %s', (href) => {
    expect(isGithubUrl(href)).toBe(false);
  });
});
