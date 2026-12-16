import { defineConfig } from 'tsdown'

// Le scheduler est écrit en TypeScript ; tsdown génère le JS et les
// déclarations à partir de `src/index.ts`.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  platform: 'neutral',
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  deps: {
    neverBundle: [
      /^react($|\/)/,
      /^react-dom($|\/)/,
      /^@mui\//,
      /^@emotion\//,
      'date-fns'
    ]
  }
})
