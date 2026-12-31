import type { StorybookConfig } from '@storybook/angular';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  staticDirs: ['../public'],
  addons: ['@storybook/addon-docs', '@storybook/addon-themes', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/angular',
    options: {},
  },
  docs: {},
  webpackFinal: (webpack) => ({ ...webpack, performance: { hints: false } }),
  storySorts: [
    { order: ['Foundation', 'Primitives', 'Forms', 'Overlays', 'App chrome', 'Site chrome'] },
  ],
};

export default config;
