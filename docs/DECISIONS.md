# Decisions

## TypeScript 6.0, not 7

TypeScript 7.1 is out, but `typescript-eslint` 8.77 and `eslint-config-next` 16.5 accept only versions below 6.1. The Next.js docs also say that ESLint fails to load when TypeScript 7 is installed directly.
We use 6.0.3, the newest version every tool supports. Move to 7 when those two packages allow it.

## pnpm 11, not 12

pnpm 12 ships as an unsigned Windows program, and Smart App Control on the development PC blocks it. pnpm 11 is plain JavaScript that runs on Node.js.
Vercel supports both. The version is pinned in `package.json`, so every machine uses the same one.

## Shared package without its own build

`packages/shared` exports its TypeScript source directly. Next.js compiles it as part of the web build, so there is no second build step and no stale output.
The web build in CI is therefore also the build check for the shared package.

## pyright for Python types

mypy's compiled files are blocked by Smart App Control on the development PC. pyright runs on Node.js, does the same job, and gives the same result here and in CI.
