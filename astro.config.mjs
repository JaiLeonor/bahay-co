import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

// Builds plain HTML pages; React components marked with a client:* directive also run in the browser.
export default defineConfig({
  integrations: [react()],
})
