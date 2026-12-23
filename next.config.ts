import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O ensaio autenticado não deve reescrever o guia versionado ao iniciar next dev.
  ...(process.env.PONK_LOCAL_TEST === "1" && {
    agentRules: false,
    experimental: { agentUpgrade: false as const },
  }),
};

export default nextConfig;
