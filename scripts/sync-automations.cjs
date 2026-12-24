/**
 * Copies the automation library's catalogue into the site:
 *
 *   node scripts/sync-automations.cjs                    from ../n8n-workflows
 *   node scripts/sync-automations.cjs /path/to/library   from somewhere else
 *   node scripts/sync-automations.cjs /path/to/private --private
 *
 * The last one takes only the systems marked private in that library (work under
 * NDA) and writes them to src/lib/automations.private.json. That file holds the
 * names, steps, diagram and tests that the page shows, never the workflow itself.
 *
 * The site is a static export, so the catalogue is read at build time from
 * src/lib/automations.generated.json. Run this after the library changes and
 * commit the result. Nothing on the site about a workflow is typed by hand:
 * names, steps, diagrams, platforms and the tested behaviours all come from
 * that file. The platform marks are copied with it into public/platforms.
 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const onlyPrivate = process.argv.includes("--private");
const args = process.argv.slice(2).filter((a) => a !== "--private");
const library = path.resolve(args[0] || path.join(root, "..", "n8n-workflows"));
const source = path.join(library, "catalog.json");
if (!fs.existsSync(source)) {
  console.error(`No catalog.json in ${library}. Run "npm run build" there first.`);
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(source, "utf8"));
if (!catalog.tested || catalog.tested.failed !== 0) {
  console.error("The library's last test run is missing or has failures. The site only publishes a passing run.");
  process.exit(1);
}

// The site has no use for the env var names, and they are a third of the file.
const isPrivate = new Set(catalog.systems.filter((s) => s.private).map((s) => s.id));
if (!onlyPrivate && isPrivate.size) {
  console.error("This library has private systems. Run it with --private.");
  process.exit(1);
}
const workflows = catalog.workflows.filter((w) => !onlyPrivate || isPrivate.has(w.system)).map(({ env, ...w }) => w);
const privateFile = path.join(root, "src/lib/automations.private.json");
const marks = path.join(root, "public/platforms");

if (onlyPrivate) {
  const used = Object.entries(catalog.platforms).filter(([id]) => workflows.some((w) => w.platforms.includes(id)));
  const platforms = Object.fromEntries(used.map(([id, { name, job, icon }]) => [id, { name, job, icon }]));
  const systems = catalog.systems.filter((s) => isPrivate.has(s.id)).map(({ private: _, ...s }) => s);
  fs.writeFileSync(privateFile, JSON.stringify({ platforms, systems, workflows }) + "\n");
  for (const { icon } of Object.values(platforms)) fs.copyFileSync(path.join(library, "assets/platforms", icon), path.join(marks, icon));
  console.log(`synced ${workflows.length} private workflows`);
  process.exit(0);
}

const out = { ...catalog, workflows };
fs.writeFileSync(path.join(root, "src/lib/automations.generated.json"), JSON.stringify(out) + "\n");

// The marks only a private workflow uses are not in this library, so they stay.
const keep = new Set(Object.values(JSON.parse(fs.readFileSync(privateFile, "utf8")).platforms).map((p) => p.icon));
for (const file of fs.readdirSync(marks)) if (!keep.has(file)) fs.rmSync(path.join(marks, file));
for (const p of Object.values(catalog.platforms)) {
  if (p.workflows > 0) fs.copyFileSync(path.join(library, "assets/platforms", p.icon), path.join(marks, p.icon));
}

console.log(`synced ${workflows.length} workflows (${catalog.tested.passed} tested behaviours, n8n ${catalog.tested.n8n})`);
