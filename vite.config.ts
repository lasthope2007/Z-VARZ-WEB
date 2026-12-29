import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
const [owner, repo] = (
  process.env.GITHUB_REPOSITORY || "lasthope2007/Z-VARZ-WEB"
).split("/");
const host = owner.toLowerCase() + ".github.io";
const base = repo.toLowerCase() === host ? "/" : "/" + repo + "/";
const description = JSON.parse(
  readFileSync("content/settings.json", "utf8"),
).description;
export default defineConfig({
  base,
  plugins: [
    {
      name: "metadata",
      transformIndexHtml(html) {
        return html
          .replaceAll("__SITE__", "https://" + host + base)
          .replaceAll("__DESCRIPTION__", () =>
            description
              .replaceAll("&", "&amp;")
              .replaceAll('"', "&quot;")
              .replaceAll("<", "&lt;"),
          );
      },
    },
  ],
});
