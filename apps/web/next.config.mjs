export default {
  poweredByHeader: false,
  experimental: { cpus: 3 },
  async rewrites() {
    return process.env.NODE_ENV === "development"
      ? [
          {
            source: "/api/v1/:path*",
            destination: "http://127.0.0.1:3001/api/v1/:path*",
          },
        ]
      : [];
  },
};
