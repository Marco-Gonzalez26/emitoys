import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The dev server prints Server Function arguments, passwords included
  logging: { serverFunctions: false },
  experimental: {
    // Image uploads go through Server Actions; Vercel caps requests at 4.5 MB
    serverActions: { bodySizeLimit: '4mb' }
  },
  compiler: {
    styledComponents: true
  },
  images: {
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com'
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com'
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co'
      },
      {
        protocol: 'https',
        hostname: '**.cdn-docs-ck.com'
      }
    ]
  }
}

export default nextConfig
