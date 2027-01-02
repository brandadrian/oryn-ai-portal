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
    files: ['src/app/parts/**/*.js', 'src/*.js'],
    languageOptions: { globals: globals.browser },
    rules: {
      'no-unused-vars': 'off',
      'no-empty': 'off',
      'no-sparse-arrays': 'off',
      'no-irregular-whitespace': 'off',
      'no-useless-assignment': 'off',
    },
  },
  {
    // Which year is played is decided in one place only, docs/adr/0020-one-module-per-year.md
    files: ['src/**/*.{js,ts}'],
    ignores: ['src/years/**', 'src/app/choose-year.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          // Numbers are only forbidden where something is compared, 1910 can also be a coordinate
          selector:
            ':matches(BinaryExpression, SwitchCase) > Literal[raw=/^.?(1910|2027).?$/], Literal[value=/(^|\\D)(1910|2027)(\\D|$)/]',
          message: 'The program does not ask for the year. Put it into src/years/, see ADR 0020.',
        },
      ],
    },
  },
  { files: ['**/*.cjs', 'tests/browser/*.mjs'], languageOptions: { globals: globals.node } },
  // Runs in Node and hands functions to the page
  { files: ['tools/*.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  prettier,
);
