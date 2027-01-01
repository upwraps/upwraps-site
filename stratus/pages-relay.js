// Stratus on upwraps.pages.dev/stratus/: the Pages Functions in functions/stratus/ call this for the sign-in and
// Mojang-file pass-through. It drops the /stratus prefix and hands the request to the same code the Stratus
// Worker runs (pass-through.js, a copy of web/mojang-assets-worker.js from github.com/upwraps/stratus).
import passThrough from "./pass-through.js";

export function relay({ request, env }) {
  const url = new URL(request.url);
  url.pathname = url.pathname.replace(/^\/stratus(?=\/)/, "");
  return passThrough.fetch(new Request(url, request), env);
}
