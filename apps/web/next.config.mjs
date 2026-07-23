/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@jothidam/astro-engine', '@jothidam/prediction-engine'],
  // The workspace engines are ESM TypeScript that import with explicit `.js`
  // specifiers (e.g. './core/constants.js'). Teach the bundler to resolve those
  // to the real `.ts` sources so the engine can be bundled into route handlers.
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias ?? {}),
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    };
    return config;
  },
  // Same resolution rule for Turbopack (used with `next dev --turbopack`).
  turbopack: {
    resolveExtensions: ['.ts', '.tsx', '.js', '.jsx', '.json', '.mjs'],
  },
};

export default nextConfig;
