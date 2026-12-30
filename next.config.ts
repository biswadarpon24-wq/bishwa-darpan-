import type { NextConfig } from "next";

// সব পেজে নিরাপত্তা-হেডার। কোনো সাইট আমাদের পেজ ফ্রেমে ঢুকিয়ে দেখাতে পারবে না, ইত্যাদি।
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // ব্যাকআপ ফাইল ইমপোর্টের জন্য (Netlify-র নিজস্ব সীমা প্রায় ৬ MB)
    serverActions: { bodySizeLimit: "6mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
