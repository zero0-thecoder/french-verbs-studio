import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', '*.jsx', '*.js'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
