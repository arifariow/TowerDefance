import { defineConfig } from 'vite';

// Vite 8 / rolldown. Raises the chunk-size warning threshold so the
// single (already tree-shaken) Three.js-heavy bundle doesn't alarm, and
// keeps chunk output explicit. For real reduction, modules would be
// split via dynamic import(); kept as one chunk here for simplicity.
export default defineConfig({
  build: {
    // Raises the chunk-size warning threshold so the single (already
    // tree-shaken) Three.js-heavy bundle doesn't alarm.
    chunkSizeWarningLimit: 700,
  },
});
