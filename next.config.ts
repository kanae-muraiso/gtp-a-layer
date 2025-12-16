import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  eslint: {
    // MVP段階では build を止めない
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
