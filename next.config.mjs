/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["sequelize", "mysql2", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
