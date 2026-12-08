import { defineConfig } from 'cypress'

// End-to-end tests run against the built site: `npm run build`, then
// `npm run preview -- --port 4323 --host 127.0.0.1`, then `npm test`.
export default defineConfig({
  e2e: {
    baseUrl: 'http://127.0.0.1:4323',
    supportFile: false,
    video: false,
    viewportWidth: 1280,
    viewportHeight: 800,
  },
})
