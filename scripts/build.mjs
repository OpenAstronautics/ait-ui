import { spawnSync } from "node:child_process";
import { copyFileSync } from "node:fs";

const result = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "tsconfig.json"], {
  cwd: new URL("../", import.meta.url),
  stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

for (const filename of ["desktop.css", "styles.css", "styles.css.d.ts"]) {
  copyFileSync(new URL("../src/" + filename, import.meta.url), new URL("../dist/" + filename, import.meta.url));
}
