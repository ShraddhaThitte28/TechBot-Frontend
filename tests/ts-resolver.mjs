// Test-only module resolver hook.
// Node's native TypeScript support (type stripping) requires explicit file extensions,
// but the app source uses extensionless imports (bundler resolution). This hook lets
// `node --test` resolve `../src/lib/transport` to `../src/lib/transport.ts` so the test
// imports the exact same module path style used by the application.
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      const isRelative = /^\.{1,2}\//.test(specifier);
      const hasExtension = /\.[cm]?[jt]sx?$/.test(specifier);
      if (err && err.code === "ERR_MODULE_NOT_FOUND" && isRelative && !hasExtension) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw err;
    }
  },
});
