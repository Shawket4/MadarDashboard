// Serves dist/ the way the get vhost does (redirects, get.html for /, Markdown for
// Accept: text/markdown, a real 404), for curl and for the walk against a local build:
//   npm run serve                 http://localhost:5194
//   PORT=8080 npm run serve
//   SITE_URL=http://localhost:5194 npm run walk     (in another terminal)
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./lib/serve.mjs";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const { base } = await serve(dist, "nginx", Number(process.env.PORT ?? 5194));
console.log(`dist/ as the get vhost serves it: ${base}`);
