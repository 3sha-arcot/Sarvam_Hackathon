// Runs every check at the same time, then prints the output of each.
// Types come before the build, because both write to .next.
import { spawn } from "node:child_process";

const run = (name, command) => new Promise((resolve) => {
  const started = Date.now();
  let output = "";
  const child = spawn(command, { shell: true });
  child.stdout.on("data", (d) => (output += d));
  child.stderr.on("data", (d) => (output += d));
  child.on("close", (code) =>
    resolve({ name, ok: code === 0, output, seconds: (Date.now() - started) / 1000 }));
});

const results = await Promise.all([
  run("lint", "npm run -s lint"),
  run("tests", "npm run -s test"),
  run("types and build", "npm run -s typecheck && npm run -s build"),
]);

for (const r of results) if (!r.ok) console.log(`\n===== ${r.name} =====\n${r.output}`);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name} (${r.seconds.toFixed(1)}s)`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
