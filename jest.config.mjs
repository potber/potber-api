const config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: './',
  modulePaths: ['<rootDir>'],
  testRegex: '.*\\.(?:spec|test)\\.ts$',
  transform: {
    '^.+\\.[cm]?[tj]s$': [
      '@swc/jest',
      {
        module: {
          type: 'commonjs',
          lazy: [
            'src/posts/services/posts.services',
            'src/threads/services/threads.service',
          ],
          noInterop: true,
        },
        jsc: {
          target: 'es2021',
          parser: {
            syntax: 'typescript',
            decorators: true,
          },
          transform: {
            legacyDecorator: true,
            decoratorMetadata: true,
          },
        },
      },
    ],
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(msw|@open-draft|until-async|rettime)/)',
  ],
  collectCoverageFrom: ['src/**/*.(t|j)s', 'src/*app*.(t|j)s'],
  coverageDirectory: '../coverage',
  // Regression floor set just below current coverage (79/69/78/79).
  // Ratchet these up as coverage improves; they fail `test:coverage` if it drops.
  coverageThreshold: {
    global: {
      statements: 78,
      branches: 68,
      functions: 77,
      lines: 78,
    },
  },
  modulePathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    'main.ts',
    'module.ts',
    'resources',
    'types',
  ],
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
};

export default config;
