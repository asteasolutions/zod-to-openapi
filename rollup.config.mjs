import typescript from 'rollup-plugin-typescript2';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';

export default {
  input: 'src/index.ts',
  external: [/^zod(\/|$)/],
  plugins: [
    resolve(),
    commonjs(),
    typescript({
      // Override the module compiler option to ESNext
      tsconfigOverride: {
        include: ['src/**/*'],
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'node',
          emitDeclarationOnly: false,
        },
      },
    }),
  ],
  output: [
    { file: 'dist/index.cjs', format: 'cjs' },
    { file: 'dist/index.mjs', format: 'es' },
  ],
};
