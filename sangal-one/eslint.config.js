import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const CODE_RULES = {
  eqeqeq: 'error',
  'prefer-const': 'error',
  'no-var': 'error',
  'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
  'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
  'max-params': ['error', 5],
  complexity: ['error', 12],
  'id-length': ['error', { min: 2, exceptions: ['x', 'y', 'z', 'i', 'j', '_'], properties: 'never' }],
};

export default tseslint.config(
  { ignores: ['dist', 'dist-test', 'public', 'material', 'tools/.venv'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      ...CODE_RULES,
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    // Former scripts. They move to TypeScript folder by folder (docs/plan/plan-005-code-structure.md)
    files: ['src/legacy/**/*.js', 'src/*.js'],
    languageOptions: { globals: globals.browser },
    rules: {
      'no-unused-vars': 'off',
      'no-empty': 'off',
      'no-sparse-arrays': 'off',
      'no-irregular-whitespace': 'off',
      'no-useless-assignment': 'off',
    },
  },
  { files: ['**/*.cjs'], languageOptions: { globals: globals.node } },
  { files: ['tests/browser/**/*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  prettier,
);
