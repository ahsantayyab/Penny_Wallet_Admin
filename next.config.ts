import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

export default function config(phase: string): NextConfig {
  const backend = process.env.BACKEND_URL ?? (phase === PHASE_PRODUCTION_BUILD ? undefined : "http://localhost:3000");
  if (!backend) throw new Error("Set BACKEND_URL to the address of the Penny Wallet website before building.");

  return {
    poweredByHeader: false,
    // The panel has no database or money logic of its own. Only these addresses reach the backend.
    async rewrites() {
      return ["/api/admin/:path*", "/api/auth/login", "/api/auth/logout"].map((source) => ({
        source,
        destination: `${backend}${source}`,
      }));
    },
    async headers() {
      return [
        {
          source: "/:path*",
          headers: [
            { key: "X-Robots-Tag", value: "noindex, nofollow" },
            { key: "X-Frame-Options", value: "DENY" },
            { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; connect-src 'self'" },
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "Referrer-Policy", value: "no-referrer" },
            { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
            { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ],
        },
      ];
    },
  };
}
