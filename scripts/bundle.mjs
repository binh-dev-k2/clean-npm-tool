// Bundle the whole CLI (plus its dependencies) into one runnable file:
// dist/clean-pnpm.cjs — no node_modules needed at runtime, just Node >=18.
import { build } from 'esbuild';
import { chmod } from 'node:fs/promises';

const outfile = 'dist/clean-pnpm.mjs';

// ink imports react-devtools-core only in development mode (DEV env). It is an
// optional dependency that is not installed. Marking it "external" would leave
// a bare import in the bundle that fails to resolve at runtime when there is no
// node_modules, defeating the point of a self-contained file. Instead we stub
// it to an empty module so the bundle stands entirely on its own.
const stubDevtools = {
  name: 'stub-react-devtools-core',
  setup(b) {
    b.onResolve({ filter: /^react-devtools-core$/ }, () => ({
      path: 'react-devtools-core',
      namespace: 'stub',
    }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'export default {}; export const connectToDevTools = () => {};',
      loader: 'js',
    }));
  },
};

await build({
  entryPoints: ['src/cli.ts'],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  // esbuild preserves the shebang already present in src/cli.ts, so the output
  // stays directly executable on *nix without adding a duplicate banner.
  // Some bundled CJS deps (e.g. signal-exit) call require() for Node built-ins.
  // In an ESM bundle there is no require, so polyfill it via createRequire.
  // This banner is placed after the preserved shebang, keeping line 1 valid.
  banner: {
    js: "import { createRequire as __cpCreateRequire } from 'module'; const require = __cpCreateRequire(import.meta.url);",
  },
  plugins: [stubDevtools],
  legalComments: 'none',
  logLevel: 'info',
});

// Make the output executable on POSIX systems (harmless on Windows).
await chmod(outfile, 0o755).catch(() => {});

console.log(`\nBundled -> ${outfile}`);
