/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  publicRuntimeConfig: {
    API_BASE_URL: 'http://localhost:5000/api',
  },
  // Configuración para servir archivos estáticos
  output: 'standalone',
  experimental: {
    serverActions: true,
  },
  images: {
    domains: ['localhost'],
  },
  webpack: (config) => {
    config.resolve.fallback = { fs: false, path: false };
    return config;
  },
}

module.exports = nextConfig