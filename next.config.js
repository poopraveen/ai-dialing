/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['ws', 'twilio', 'mongoose', 'mongodb'],
  },
  images: {
    remotePatterns: [{ hostname: '**' }],
  },
}

module.exports = nextConfig
