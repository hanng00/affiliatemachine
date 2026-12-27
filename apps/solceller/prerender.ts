import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, "dist");

// The pages prerender fully so they rank without JS; the interactive map hydrates
// on top. They are written as villa.html, not villa/index.html: Cloudflare Pages
// serves the former at /villa (the canonical URL) and redirects /villa to /villa/
// for the latter. 404.html makes unknown addresses answer 404 instead of the home page.
const routes = ["/", "/brf", "/villa", "/brf/guide", "/404"];

const template = fs.readFileSync(path.resolve(dist, "index.html"), "utf-8");
const { render } = await import(
  path.resolve(__dirname, "dist-server/entry-server.js")
);

for (const url of routes) {
  const { html, head } = render(url);

  const page = template
    .replace("<!--app-head-->", head)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>`);

  const filePath =
    url === "/"
      ? path.resolve(dist, "index.html")
      : path.resolve(dist, `.${url}.html`);

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, page);
  console.log(`prerendered ${url} -> ${path.relative(dist, filePath)}`);
}
