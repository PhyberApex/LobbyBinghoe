import pluginVue from 'eslint-plugin-vue'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'

export default defineConfigWithVueTs(
  {
    // Mirrors the build/tooling output directories listed in .gitignore
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/out/**',
      '**/.netlify/**',
      '**/.claude/**',
      '**/.agents/**',
      '**/.cache/**',
      '**/.temp/**',
    ],
  },
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  skipFormatting,
)
