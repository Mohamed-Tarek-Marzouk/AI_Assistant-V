
import type {NextConfig} from 'next';

const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline';
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' https://placehold.co data:;
    connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com wss://*.firebaseio.com https://generativelanguage.googleapis.com;
    object-src 'none';
    form-action 'self';
    frame-ancestors 'none';
    base-uri 'self';
    upgrade-insecure-requests;
`.replace(/\s{2,}/g, ' ').trim()

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    allowedDevOrigins: [
        '6000-firebase-studio-1749536327028.cluster-6frnii43o5blcu522sivebzpii.cloudworkstations.dev',
        '9000-firebase-studio-1749536327028.cluster-6frnii43o5blcu522sivebzpii.cloudworkstations.dev',
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: cspHeader,
          },
          // The following headers are added to resolve the CORS issue.
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: '*', // Allow all origins for simplicity in dev, can be tightened
          },
          {
            key: 'Access-control-Allow-Methods',
            value: 'GET, POST, OPTIONS, PUT, DELETE, PATCH',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value:
              'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version',
          },
        ],
      },
    ]
  },
};

export default nextConfig;
