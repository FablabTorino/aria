import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (command === 'serve' && mode !== 'test' && (!env.HA_URL || !env.HA_TOKEN)) {
    throw new Error('Missing HA_URL or HA_TOKEN: create app/.env.local (see README.md)')
  }
  if (command === 'build' && !env.HA_URL) {
    throw new Error('Missing HA_URL: the build calls HA at this URL (see README.md)')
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
    // The built app calls HA directly (cross-origin), with the token typed in the prompt.
    define:
      command === 'build'
        ? { 'import.meta.env.VITE_HA_URL': JSON.stringify(env.HA_URL.replace(/\/+$/, '')) }
        : {},
    test: { environment: 'node' },
  }
})
