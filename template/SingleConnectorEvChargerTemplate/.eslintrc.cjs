module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  rules: {
    'no-dupe-args': 'error',
    'no-unreachable': 'error',
    'valid-typeof': 'error',
  },
};
