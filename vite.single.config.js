import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Makes the inlined bundle work when the HTML is opened directly as a
// local file (no dev server): strips type="module" so the script isn't
// blocked by browsers' file:// CORS restriction on modules, and moves the
// script after #root so it doesn't run before the mount node exists.
// Must run in generateBundle (enforce: 'post', registered after
// viteSingleFile) because that's the phase where vite-plugin-singlefile
// actually inlines the JS into the HTML — transformIndexHtml runs too
// early and only sees the unlined <script src="..."> reference.
function fixStandaloneHtml() {
  return {
    name: 'fix-standalone-html',
    enforce: 'post',
    generateBundle(_options, bundle) {
      for (const name of Object.keys(bundle)) {
        if (!name.endsWith('.html')) continue
        const chunk = bundle[name]
        let html = chunk.source
        html = html.replace(/<script type="module"([^>]*)>/, (_, attrs) =>
          `<script${attrs.replace(/\s*crossorigin/, '')}>`
        )
        const scriptMatch = html.match(/<script>[\s\S]*?<\/script>/)
        if (scriptMatch) {
          const scriptTag = scriptMatch[0]
          html = html.replace(scriptTag, '')
          const rootDivMarker = '<div id="root"></div>'
          const insertAt = html.indexOf(rootDivMarker) + rootDivMarker.length
          html = html.slice(0, insertAt) + scriptTag + html.slice(insertAt)
        }
        chunk.source = html
      }
    },
  }
}

// One-off config to produce a single self-contained HTML file for sharing/preview.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), fixStandaloneHtml()],
  build: {
    outDir: 'dist-single',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    target: 'es2015',
    rollupOptions: {
      output: {
        format: 'iife',
      },
    },
  },
})
