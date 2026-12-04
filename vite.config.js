import { defineConfig } from 'vite';

// Vite 8 / rolldown. Raises the chunk-size warning threshold so the
// single (already tree-shaken) Three.js-heavy bundle doesn't alarm, and
// keeps chunk output explicit. For real reduction, modules would be
// split via dynamic import(); kept as one chunk here for simplicity.
export default defineConfig({
  build: {
    // Raises the chunk-size warning threshold (Three.js is heavy but tree-shaken).
    chunkSizeWarningLimit: 700,
    // Vite 8 / Rolldown: split Three.js into its own chunk so browsers cache
    // the stable library separately from app code — better redeploy cache hits.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules[\\/]three/, priority: 20 },
          ],
        },
      },
    },
  },
});
