import type { NextConfig } from "next";

/** Includes /mail-settings and invoice SMTP send routes. */
const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  // Typecheck and lint run locally; skipping them keeps the 512MB host build within limits.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  outputFileTracingIncludes: {
    "/api/exports/pdf": [
      "./public/fonts/**",
      "./src/lib/pdf/fonts/**",
    ],
    "/api/invoices/[id]/send": [
      "./public/fonts/**",
      "./src/lib/pdf/fonts/**",
    ],
    "/api/invoices/send-batch": [
      "./public/fonts/**",
      "./src/lib/pdf/fonts/**",
    ],
  },
  experimental: {
    cpus: 1,
    serverActions: {
      bodySizeLimit: "10mb",
    },
    optimizePackageImports: ["lucide-react"],
  },
  serverExternalPackages: ["@prisma/client", "prisma", "nodemailer"],
};

export default nextConfig;
