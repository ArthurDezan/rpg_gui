import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  
  // NOVA LINHA: Permite que o teu outro PC aceda aos ficheiros de desenvolvimento sem ser bloqueado
  allowedDevOrigins: ['192.168.0.124'],
};

export default nextConfig;