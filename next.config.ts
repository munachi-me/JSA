import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return [
      { source: "/dataset", destination: "/app/datasets", permanent: true },
      { source: "/dataset/:id", destination: "/app/datasets/:id", permanent: true },
      { source: "/clean", destination: "/app/clean", permanent: true },
      { source: "/clean/:id", destination: "/app/clean/:id", permanent: true },
      { source: "/analysis", destination: "/app/analysis", permanent: true },
      { source: "/analysis/:id", destination: "/app/analysis/:id", permanent: true },
      { source: "/charts", destination: "/app/visualizations", permanent: true },
      { source: "/charts/:id", destination: "/app/visualizations/:id", permanent: true },
      { source: "/chart-builder", destination: "/app/visualizations/builder", permanent: true },
      { source: "/chart-builder/:id", destination: "/app/visualizations/builder/:id", permanent: true },
      { source: "/insights", destination: "/app/insights", permanent: true },
      { source: "/insights/:id", destination: "/app/insights/:id", permanent: true },
      { source: "/dashboards", destination: "/app/reports", permanent: true },
      { source: "/dashboards/:id", destination: "/app/reports/:id", permanent: true },
      { source: "/app/dataset", destination: "/app/datasets", permanent: true },
      { source: "/app/dataset/:id", destination: "/app/datasets/:id", permanent: true },
      { source: "/app/charts", destination: "/app/visualizations", permanent: true },
      { source: "/app/charts/:id", destination: "/app/visualizations/:id", permanent: true },
      { source: "/app/chart-builder", destination: "/app/visualizations/builder", permanent: true },
      { source: "/app/chart-builder/:id", destination: "/app/visualizations/builder/:id", permanent: true },
      { source: "/app/dashboards", destination: "/app/reports", permanent: true },
      { source: "/app/dashboards/:id", destination: "/app/reports/:id", permanent: true },
      { source: "/releases", destination: "/changelog", permanent: true },
      { source: "/releases/:path*", destination: "/changelog", permanent: true },
      { source: "/docs/charts", destination: "/docs/visualizations", permanent: true },
      { source: "/docs/dashboards", destination: "/docs/reports", permanent: true },
    ];
  },
};

export default nextConfig;
