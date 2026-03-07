import path from "path";
import { fileURLToPath } from "url";
import { config } from "dotenv";

// Load root .env so DATABASE_URL is available for auth (monorepo root = parent of apps/web)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(__dirname, "../../.env") });

/** @type { import('next').NextConfig } */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@eduverse/ui", "@eduverse/utils", "@eduverse/types"],
};

export default nextConfig;
