import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // รูปสินค้าถูกย่อฝั่ง browser แล้ว แต่เผื่อไฟล์ต้นฉบับได้ถึง 2MB + ข้อมูลฟอร์ม
    serverActions: { bodySizeLimit: "3mb" },
  },
  cacheComponents: true,
  // หน้าแรกหลัง login คือหน้าขาย
  async redirects() {
    return [{ source: "/", destination: "/sell", permanent: false }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
