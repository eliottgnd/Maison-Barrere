import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    /* Les photos des archives et du manifeste sont servies en qualité 90 :
       le grain des tirages fait partie de l'image, à 75 il bave. */
    qualities: [75, 90],
  },
};

export default nextConfig;
