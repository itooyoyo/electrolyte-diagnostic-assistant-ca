import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // Preserve old bookmarks without retaining the retired theater UI.
    const legacyTopics: Record<string, string> = {
      hormones: "combined/pth", avp: "ca/polyuria", casr: "ca/fhh",
      ecg: "ca/ecg", cancer: "ca/malignancy", bone: "ca/hungry-bone",
      phosphate: "p/transport", iron: "p/iron", refeeding: "p/refeeding",
      calcification: "p/high",
    };
    return [
      { source: "/atlas/theater", destination: "/atlas/world", permanent: true },
      ...Object.entries(legacyTopics).map(([chapter, topic]) => ({
        source: `/atlas/theater/${chapter}`, destination: `/atlas/${topic}`, permanent: true,
      })),
    ];
  },
};

export default nextConfig;
