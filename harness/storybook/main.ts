import type { StorybookConfig } from '@storybook/nextjs';
const config: StorybookConfig = {
  framework: '@storybook/nextjs',
  stories: ['../MemoryMap.stories.tsx'],
  staticDirs: ['../../public'],
};
export default config;
