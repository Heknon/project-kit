import { expect, test } from "bun:test";
import { leftInOldRepository } from "./move";

const state = (repository: string, ruleset = repository) => ({
  resources: [
    { module: "module.platform", mode: "managed", type: "github_branch", name: "dev", instances: [{ attributes: { repository } }] },
    { module: "module.platform", mode: "managed", type: "github_repository_ruleset", name: "production", instances: [{ index_key: 0, attributes: { repository: ruleset } }] },
    { module: "module.platform", mode: "managed", type: "github_repository_environment", name: "this", instances: [{ index_key: "dev", attributes: { repository } }] },
  ],
});

test("an unchanged repository keeps everything in the state", () => {
  expect(leftInOldRepository(state("app"), "app")).toEqual([]);
});

test("a move forgets the dev branch and the ruleset, not the environments", () => {
  expect(leftInOldRepository(state("old"), "new")).toEqual([
    "module.platform.github_branch.dev",
    "module.platform.github_repository_ruleset.production[0]",
  ]);
});

test("a ruleset a failed move already pointed at the new repository is forgotten too", () => {
  expect(leftInOldRepository(state("old", "new"), "new")).toContain("module.platform.github_repository_ruleset.production[0]");
});

test("an empty state forgets nothing", () => {
  expect(leftInOldRepository(null, "app")).toEqual([]);
  expect(leftInOldRepository({}, "app")).toEqual([]);
});
