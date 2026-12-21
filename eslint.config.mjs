import nx from '@nx/eslint-plugin';

const eslintConfig = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist', '**/out-tsc', '**/vitest.config.*.timestamp*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$'],
          // Module boundaries: see P20 in docs/plans/v1-plan.md.
          // Every constraint whose tag matches a project applies,
          // so an import must pass both its scope and its type constraint.
          depConstraints: [
            // Scope: which part of the system a project belongs to.
            {
              sourceTag: 'scope:client',
              onlyDependOnLibsWithTags: ['scope:client', 'scope:shared'],
            },
            {
              sourceTag: 'scope:server',
              onlyDependOnLibsWithTags: ['scope:server', 'scope:shared'],
            },
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: ['scope:shared'],
            },
            // Type: which role a project plays.
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:state',
                'type:data-access',
                'type:ui',
                'type:engine',
                'type:models',
              ],
            },
            {
              sourceTag: 'type:state',
              onlyDependOnLibsWithTags: ['type:data-access', 'type:models'],
            },
            {
              sourceTag: 'type:data-access',
              onlyDependOnLibsWithTags: ['type:engine', 'type:models'],
            },
            {
              sourceTag: 'type:ui',
              onlyDependOnLibsWithTags: ['type:models'],
              // Presentational components only: no store.
              bannedExternalImports: ['@ngrx/*'],
            },
            {
              sourceTag: 'type:engine',
              onlyDependOnLibsWithTags: ['type:models'],
              // Framework-free: runs both in NestJS and in the browser.
              bannedExternalImports: [
                '@angular/*',
                '@nestjs/*',
                '@ngrx/*',
                'rxjs',
                'rxjs/*',
              ],
            },
            {
              // An empty list would mean "no restriction",
              // so models may only depend on its own type, i.e. on nothing.
              sourceTag: 'type:models',
              onlyDependOnLibsWithTags: ['type:models'],
              bannedExternalImports: [
                '@angular/*',
                '@nestjs/*',
                '@ngrx/*',
                'rxjs',
                'rxjs/*',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    rules: {
      // The named z export keeps every zod locale in the browser bundle,
      // because esbuild does not tree-shake z.locales.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value='zod'] > ImportSpecifier[imported.name='z']",
          message:
            "Use import * as z from 'zod': the named z keeps every zod locale in the browser bundle.",
        },
      ],
    },
  },
];

export default eslintConfig;
