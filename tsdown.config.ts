import { defineConfig } from 'tsdown'

// Le scheduler est encore en JSX (la réécriture TypeScript est suivie par
// l'issue #12) : tsdown bundle le JS, les types publics sont écrits à la main
// dans `types/index.d.ts` et copiés dans `dist` par le script `build`.
export default defineConfig({
  entry: ['src/index.js'],
  format: ['esm', 'cjs'],
  platform: 'neutral',
  dts: false,
  clean: true,
  sourcemap: true,
  treeshake: true,
  deps: {
    neverBundle: [
      /^react($|\/)/,
      /^react-dom($|\/)/,
      /^@mui\//,
      /^@emotion\//,
      'date-fns',
      'prop-types'
    ]
  }
})
