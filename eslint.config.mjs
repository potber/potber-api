import tseslint from '@typescript-eslint/eslint-plugin';
import prettierRecommended from 'eslint-plugin-prettier/recommended';

const typescriptConfigs = tseslint.configs['flat/recommended'].map(
  (config) => ({
    ...config,
    files: ['**/*.ts'],
  }),
);

export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  ...typescriptConfigs,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      // `any` is allowed but should stay near zero (see AGENTS.md); surface new uses.
      '@typescript-eslint/no-explicit-any': 'warn',
      // Structural gate: block new functions above cyclomatic complexity 10.
      // Four legacy hotspots are grandfathered with inline disables.
      complexity: ['error', 10],
    },
  },
  prettierRecommended,
];
