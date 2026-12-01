export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'flr-theme';
export const THEME_DARK_QUERY = '(prefers-color-scheme: dark)';
export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export function parseThemePreference(value: unknown): ThemePreference {
  return THEME_PREFERENCES.find((preference) => preference === value) ?? 'system';
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference !== 'system') return preference;
  return systemDark ? 'dark' : 'light';
}

export const THEME_PREPAINT_SCRIPT = [
  '(function(){',
  'var s=null,d=false;',
  `try{s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}`,
  `try{d=matchMedia(${JSON.stringify(THEME_DARK_QUERY)}).matches}catch(e){}`,
  `var p=${JSON.stringify(THEME_PREFERENCES)}.indexOf(s)<0?"system":s;`,
  'if(p==="dark"||(p==="system"&&d))document.documentElement.setAttribute("data-theme","dark")',
  '})()',
].join('');
