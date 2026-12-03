import { copyFile, mkdir } from "node:fs/promises";
import { context } from "esbuild";

const watch = process.argv.includes("--watch");
await mkdir("dist", { recursive: true });

const build = await context({
  entryPoints: ["src/main.ts"],
  outfile: "dist/main.js",
  bundle: true,
  format: "cjs",
  platform: "browser",
  target: "es2022",
  external: ["obsidian", "@codemirror/*"],
  sourcemap: watch ? "inline" : false,
  plugins: [{
    name: "copy-manifest",
    setup(build) {
      build.onEnd(async ({ errors }) => {
        if (errors.length > 0) return;
        await copyFile("manifest.json", "dist/manifest.json");
        if (!watch) await copyFile("dist/main.js", "main.js");
      });
    },
  }],
});

if (watch) {
  await build.watch();
} else {
  try {
    await build.rebuild();
  } finally {
    await build.dispose();
  }
}
