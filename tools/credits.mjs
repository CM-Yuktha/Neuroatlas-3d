// Refresh the attribution page after changes to dependencies or LICENSES.md.
import { readFileSync, writeFileSync } from "node:fs";
const text = name => readFileSync(new URL("../" + name, import.meta.url), "utf8").trim();
const notices = [text("LICENSES.md"), text("LICENSE")];
for (const name of ["@fontsource-variable/inter","lucide-react","papaparse"]) {
  notices.push(`${name}\n\n${text(`node_modules/${name}/LICENSE`)}`);
}
notices.push(`fft.js\n\n${text("node_modules/fft.js/README.md").split("#### LICENSE").pop().trim()}`);
writeFileSync(new URL("../public/credits.txt", import.meta.url), notices.join("\n\n---\n\n") + "\n");
