// Reglas de calidad y seguridad del kit.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

const prohibirHtmlCrudo = {
  'no-restricted-properties': [
    'error',
    { property: 'innerHTML', message: 'Prohibido: riesgo de XSS. Usa textContent o un componente.' },
    { property: 'outerHTML', message: 'Prohibido: riesgo de XSS.' },
  ],
  'no-restricted-syntax': [
    'error',
    { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: 'Prohibido: riesgo de XSS.' },
    { selector: "CallExpression[callee.object.name='document'][callee.property.name='write']", message: 'Prohibido.' },
  ],
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
};

export default tseslint.config(
  { ignores: ['**/dist/**', 'functions/lib/**', '**/.astro/**', '**/node_modules/**', '**/*.astro'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      ...prohibirHtmlCrudo,
      'vue/no-v-html': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'vue/multi-word-component-names': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
    },
  },
);
