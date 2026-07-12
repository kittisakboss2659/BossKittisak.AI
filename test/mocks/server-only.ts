// Vitest runs outside Next.js's webpack/turbopack bundler, so the real
// `server-only` package (which throws unconditionally when not aliased by
// that bundler) can't be imported as-is in tests. vitest.config.ts aliases
// `server-only` to this no-op so lib modules can be unit tested directly
// without stripping their production `import "server-only"` guard.
export {};
