import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const cargoArgs = ["metadata", "--locked", "--format-version=1", "--filter-platform", "wasm32-unknown-unknown"];
const { packages, resolve } = JSON.parse(execFileSync("cargo", cargoArgs, { maxBuffer: 16 * 1024 * 1024 }));
const byId = new Map(packages.map((pkg) => [pkg.id, pkg]));
const root = resolve.nodes.find((node) => node.id === resolve.root);

// Ruff crates use separate version numbers. Match their shared source commit to a stable upstream tag.
const commits = new Set();
for (const id of root.dependencies) {
	const pkg = byId.get(id);
	if (!pkg.name.startsWith("ruff_")) continue;
	const vcs = JSON.parse(readFileSync(join(dirname(pkg.manifest_path), ".cargo_vcs_info.json"), "utf8"));
	commits.add(vcs.git.sha1);
}
const commit = unique(commits, "source commit for the direct Ruff crates");

const gitArgs = ["ls-remote", "--tags", "https://github.com/astral-sh/ruff.git", "refs/tags/[0-9]*"];
const tags = execFileSync("git", gitArgs, { encoding: "utf8" });
const versions = new Set();
for (const line of tags.split("\n")) {
	const [sha, ref] = line.split("\t");
	if (sha !== commit) continue;
	const match = /^refs\/tags\/(\d+\.\d+\.\d+)(?:\^\{\})?$/.exec(ref);
	if (match) versions.add(match[1]);
}
const version = unique(versions, `Ruff release for ${commit}`);

const current = byId.get(resolve.root).version;
const requested = process.argv[2];
if (requested === "--dry-run") {
	console.log(`ruff_fmt ${current} -> ${version} (tag v${version})`);
	process.exit(0);
}

if (requested) {
	const [major, minor, patch] = current.split(".").map(Number);
	const bumps = {
		major: `${major + 1}.0.0`,
		minor: `${major}.${minor + 1}.0`,
		patch: `${major}.${minor}.${patch + 1}`,
	};
	const target = Object.hasOwn(bumps, requested) ? bumps[requested] : requested;
	if (target !== version) {
		console.error(`Requested ${target}, but the pinned Ruff release is ${version}. Run just version.`);
		process.exit(1);
	}
}
console.log(version);

function unique(values, description) {
	if (values.size !== 1) {
		throw new Error(`Expected one ${description}, found ${JSON.stringify([...values])}`);
	}
	const [value] = values;
	return value;
}
