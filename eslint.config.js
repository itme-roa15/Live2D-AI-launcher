import antfu from '@antfu/eslint-config'

export default antfu({
  react: true,
  typescript: true,
  ignores: [
    '**/src-tauri/**',
    '**/dist/**',
  ],
  rules: {
    'no-console': 'warn',
  },
})
