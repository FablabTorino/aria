import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (command === 'serve' && mode !== 'test' && (!env.HA_URL || !env.HA_TOKEN)) {
    throw new Error('Missing HA_URL or HA_TOKEN: create app/.env.local (see README.md)')
  }
  return {
    base: './',
    server: {
      proxy: {
        '/api': {
          target: env.HA_URL,
          changeOrigin: true,
          headers: { Authorization: 'Bearer ' + env.HA_TOKEN },
        },
      },
    },
    // Preview has no injected header: the app sends the token typed in the prompt.
    preview: {
      proxy: {
        '/api': { target: env.HA_URL, changeOrigin: true },
      },
    },
    test: { environment: 'node' },
  }
})
