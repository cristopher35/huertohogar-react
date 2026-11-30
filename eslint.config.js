import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    // Pruebas (Karma + Jasmine) y archivos de configuración en Node
    files: ['**/*.spec.{js,jsx}', 'src/test-*.{js,jsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.jasmine } },
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['*.cjs'],
    languageOptions: { globals: globals.node, sourceType: 'commonjs' },
  },
  {
    files: ['vite.config.js'],
    languageOptions: { globals: globals.node },
  },
])
