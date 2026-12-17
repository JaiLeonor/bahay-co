import { defineConfig, fontProviders } from 'astro/config'
import react from '@astrojs/react'

// Builds plain HTML pages; React components marked with a client:* directive also run in the browser.
export default defineConfig({
  integrations: [react()],
  // Manrope is downloaded at build time and served from this site. latin-ext carries the peso
  // sign (₱). The size-matched fallback, 'Manrope fallback', is declared in global.css: Astro's
  // own (optimizedFallbacks) measures the latin-ext file, which has no a-z, and comes out 147%
  // too big.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Manrope',
      cssVariable: '--font-body',
      weights: [400, 600, 800],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      optimizedFallbacks: false,
      fallbacks: ['Manrope fallback', 'system-ui', 'sans-serif'],
    },
  ],
})
