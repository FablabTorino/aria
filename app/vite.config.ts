import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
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
    test: { environment: 'node' },
  }
})
