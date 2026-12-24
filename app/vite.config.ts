import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// 产物落到 ../dist-site，由协调者同步到仓库根目录（GitHub Pages 从 master 根目录发布）。
// assetsDir 用 app-assets，避开仓库里已有的 assets/（旧站点）。
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  base: "/",
  build: {
    outDir: "../dist-site",
    emptyOutDir: true,
    // 两次构建必须用同一目录名与内联阈值，预渲染出的资源地址才对得上
    assetsDir: "app-assets",
    assetsInlineLimit: 2048,
    target: "es2022",
    copyPublicDir: !isSsrBuild,
  },
}));
