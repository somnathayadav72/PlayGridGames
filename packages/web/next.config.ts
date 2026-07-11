import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@snack/shared",
    "@game-arena/ludo-shared",
    "@game-arena/pong-shared",
    "@game-arena/ttt-shared",
    "@game-arena/wave-shared",
    "@game-arena/memory-shared",
    "@game-arena/tank-shared",
  ],
};

export default nextConfig;
