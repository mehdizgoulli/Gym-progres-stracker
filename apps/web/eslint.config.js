import { createConfig } from '@gym/eslint-config';
import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [...nextVitals, ...createConfig({ tsconfigRootDir: import.meta.dirname })];

export default config;
