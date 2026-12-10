import { expect, test } from "bun:test";
import { appFiles } from "./templates";

const ref = "0123456789abcdef0123456789abcdef01234567";

test("production on push or by hand", () => {
  const push = appFiles({ productionBranch: "main", productionDeploy: "push" }, ref, "v1.0.0");
  const dispatch = appFiles({ productionBranch: "master", productionDeploy: "dispatch" }, ref, "v1.0.0");
  expect(push[".github/workflows/deploy.yml"]).toContain("branches: [dev, main]");
  expect(dispatch[".github/workflows/deploy.yml"]).toContain("branches: [dev]");
  expect(dispatch[".github/workflows/deploy.yml"]).toContain("production-branch: master");
});

test("pinned to a commit, values-free", () => {
  for (const content of Object.values(appFiles({ productionBranch: "main", productionDeploy: "push" }, ref, "v1.0.0"))) {
    expect(content).not.toMatch(/vars\./);
  }
  expect(appFiles({ productionBranch: "main", productionDeploy: "push" }, ref, "v1.0.0")[".github/workflows/preview.yml"]).toContain(
    `preview.yml@${ref} # v1.0.0`,
  );
});

test("callers grant what the kit's workflows ask for", () => {
  const files = appFiles({ productionBranch: "main", productionDeploy: "push" }, ref, "v1.0.0");
  expect(files[".github/workflows/preview.yml"]).toContain("pull-requests: write");
  expect(files[".github/workflows/deploy.yml"]).toContain("id-token: write");
});

test("an app in a subdirectory runs there, and only for changes under it", () => {
  const root = appFiles({ productionBranch: "main", productionDeploy: "push" }, ref, "v1.0.0");
  const site = appFiles({ productionBranch: "master", productionDeploy: "push", directory: "site" }, ref, "v1.0.0");
  const job = (file: string, name: string) =>
    (Bun.YAML.parse(site[file] ?? "") as { jobs: Record<string, { with?: Record<string, string> }> }).jobs[name]?.with;
  for (const file of [".github/workflows/preview.yml", ".github/workflows/deploy.yml"]) {
    expect(root[file]).toContain(`paths-ignore: ["**/*.md", "docs/**"]`);
    expect(root[file]).not.toContain("directory:");
    expect(site[file]).toContain(`paths: ["site/**", "!site/**/*.md"]`);
  }
  expect(job(".github/workflows/preview.yml", "preview")).toEqual({ directory: "site" });
  expect(job(".github/workflows/deploy.yml", "deploy")).toEqual({ "production-branch": "master", directory: "site" });
});
