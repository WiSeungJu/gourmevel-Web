import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 없앤 Stories·Photography 페이지로 들어오면 리뷰 목록으로
  async redirects() {
    return [
      { source: '/stories', destination: '/reviews', permanent: true },
      { source: '/photography', destination: '/reviews', permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
};

export default nextConfig;
