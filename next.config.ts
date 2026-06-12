import type { NextConfig } from "next";

// A Supabase Storage public képeit a next/image-nek engedélyeznie kell.
// A hostnevet a SUPABASE_URL-ből olvassuk (pl. https://abcd.supabase.co).
const supabaseHost = (() => {
  try {
    return process.env.SUPABASE_URL
      ? new URL(process.env.SUPABASE_URL).hostname
      : undefined;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  // Az exceljs Node-specifikus modulokat használ (stream/zip), ezért ne a bundler
  // csomagolja, hanem natív require-rel töltődjön be a szerveren (Excel export).
  // Az archiver v8 tisztán ESM — azt a bundler kezeli, nem szabad externalizálni.
  serverExternalPackages: ["exceljs"],
  images: {
    remotePatterns: [
      // Konkrét projekt host (ha be van állítva)
      ...(supabaseHost
        ? [
            {
              protocol: "https" as const,
              hostname: supabaseHost,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
      // Általános fallback bármely Supabase projektre
      {
        protocol: "https" as const,
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
