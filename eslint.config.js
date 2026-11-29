import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import {defineConfig, globalIgnores} from 'eslint/config'
import {declaredDependencies} from './eslint/declared-dependencies.js'

// The games of the workspace (games/*): a game never imports another one
const GAMES = ['battle', 'eights', 'memory', 'pouilleux', 'spider']
const otherGames = {group: GAMES.map(game => `@cardgames/${game}*`), message: 'A game uses only the shared packages, never another game.'}
const pureDomain = {
    patterns: [
        {group: ['react', 'react-*', 'react/*', 'i18next', '@fortawesome/*', 'immer'], message: 'The domain is pure TypeScript: no React, no texts, no store.'},
        {group: ['@cardgames/cards', '@cardgames/cards/*', '@cardgames/table-kit', '@cardgames/table-kit/*'], message: 'The domain uses only @cardgames/game-api.'},
        {group: ['../ui/*', '../save/*', '**/ui/*', '**/save/*'], message: 'The domain does not import the ui nor the saves of its game: they import the domain.'},
        otherGames,
    ],
}

export default defineConfig([
    globalIgnores(['**/dist', 'templates']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js.configs.recommended,
            tseslint.configs.strictTypeChecked,
            tseslint.configs.stylisticTypeChecked,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
            parserOptions: {
                // the type-checked rules need the TypeScript project
                projectService: {
                    // the Vite and Vitest configurations are outside the src folders covered by tsconfig.json, the scripts and e2e have their own
                    allowDefaultProject: ['apps/shell/vite.config.ts', 'vitest.config.ts'],
                },
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            // numbers are used to build CSS values in template literals
            '@typescript-eslint/restrict-template-expressions': ['error', {allowNumber: true}],
            // allows short arrow functions such as () => audioService.playCardSlide()
            '@typescript-eslint/no-confusing-void-expression': ['error', {ignoreArrowShorthand: true}],
            // the types are written as type aliases: an interface has no implicit index signature
            '@typescript-eslint/consistent-type-definitions': 'off',
        },
    },
    {
        // the rules of the workspace: each package declares what it imports
        files: ['**/*.{ts,tsx}'],
        plugins: {cardgames: {rules: {'declared-dependencies': declaredDependencies}}},
        rules: {'cardgames/declared-dependencies': 'error'},
    },
    {
        // a game uses the shared packages, never another game
        files: ['games/**/*.{ts,tsx}'],
        rules: {'no-restricted-imports': ['error', {patterns: [otherGames]}]},
    },
    {
        // the shared packages know no game and not the application
        files: ['packages/**/*.{ts,tsx}'],
        rules: {'no-restricted-imports': ['error', {patterns: [{group: [...GAMES, 'shell'].map(name => `@cardgames/${name}*`), message: 'A shared package knows no game and not the application: they give it what it needs.'}]}]},
    },
    {
        // the rules of a game and the shared types are pure TypeScript: the same functions run in the browser,
        // in the tests and later on a server (CLAUDE.md, "Moves as data")
        files: ['games/*/src/domain/**/*.ts', 'packages/game-api/**/*.ts'],
        ignores: ['**/*.test.ts'],
        rules: {
            'no-restricted-imports': ['error', pureDomain],
            'no-restricted-globals': ['error',
                ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'fetch', 'setTimeout', 'setInterval', 'requestAnimationFrame']
                    .map(name => ({name, message: 'The domain uses no browser, storage nor clock: the caller gives it what it needs.'}))],
            'no-restricted-properties': ['error', {object: 'Date', property: 'now', message: 'The domain reads no clock: the caller gives it the time.'}],
        },
    },
    {
        // the scripts and the end-to-end tests run with Node.js
        files: ['**/scripts/**/*.ts', 'e2e/**/*.ts', '**/vite.config.ts', 'vitest.config.ts', 'eslint/**/*.js', 'eslint.config.js'],
        languageOptions: {globals: globals.node},
    },
])
