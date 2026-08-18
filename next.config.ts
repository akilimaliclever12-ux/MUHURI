import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Ancre la racine sur ce dossier : évite que Next infère le répertoire home
  // (qui contient un package-lock.json parasite) comme racine du workspace.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
