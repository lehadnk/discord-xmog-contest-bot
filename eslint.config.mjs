import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {ignores: ['build/**', 'coverage/**', 'node_modules/**', 'db/**']},

    js.configs.recommended,
    ...tseslint.configs.strictTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,

    {
        languageOptions: {
            globals: globals.node,
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            // correctness
            eqeqeq: ['error', 'always'],
            curly: ['error', 'all'],
            'no-console': 'error',
            'no-var': 'error',
            'prefer-const': 'error',
            'no-restricted-globals': ['error', 'event', 'name'],
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': 'error',
            '@typescript-eslint/consistent-type-imports': ['error', {fixStyle: 'inline-type-imports'}],
            '@typescript-eslint/restrict-template-expressions': ['error', {allowNumber: false}],
            '@typescript-eslint/no-unused-vars': ['error', {argsIgnorePattern: '^_', varsIgnorePattern: '^_'}],

            // TypeScript naming conventions
            '@typescript-eslint/naming-convention': [
                'error',
                {selector: 'default', format: ['camelCase']},
                {selector: 'variable', format: ['camelCase', 'UPPER_CASE']},
                {selector: 'variable', modifiers: ['destructured'], format: null},
                {selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow'},
                {selector: 'memberLike', modifiers: ['private'], format: ['camelCase'], leadingUnderscore: 'forbid'},
                {selector: 'typeLike', format: ['PascalCase']},
                {selector: 'enumMember', format: ['PascalCase']},
                // object keys that mirror external formats (SQL columns, HTTP headers, JSON)
                {selector: ['objectLiteralProperty', 'typeProperty'], format: null},
            ],
        },
    },

    // Tests drive loosely typed fakes of discord.js objects on purpose.
    {
        files: ['test/**/*.ts'],
        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-unsafe-member-access': 'off',
            '@typescript-eslint/no-unsafe-argument': 'off',
            '@typescript-eslint/no-unsafe-call': 'off',
            '@typescript-eslint/no-unsafe-return': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            '@typescript-eslint/no-empty-function': 'off',
            '@typescript-eslint/unbound-method': 'off',
            '@typescript-eslint/require-await': 'off',
            '@typescript-eslint/no-confusing-void-expression': 'off',
            'no-console': 'off',
        },
    },

    // Plain JS config files are not part of the TypeScript project.
    {
        files: ['**/*.mjs'],
        ...tseslint.configs.disableTypeChecked,
    },

    // Must stay last: turns off every rule that would fight Prettier.
    prettier,
);
