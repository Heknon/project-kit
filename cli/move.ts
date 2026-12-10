/**
 * The resources that stay behind when an app moves to another repository: its dev branch holds
 * code, and the ruleset protects it. The kit forgets them instead of deleting them, then creates
 * new ones in the new repository.
 */
export const KEPT_ON_MOVE = ["module.platform.github_branch.dev", "module.platform.github_repository_ruleset.production"];

interface StateResource {
  module?: string;
  mode: string;
  type: string;
  name: string;
  instances: { index_key?: string | number; attributes?: { repository?: string } }[];
}

/** Addresses (from `tofu state pull`) to forget because the state's repository isn't `repositoryName`. */
export function leftInOldRepository(state: { resources?: StateResource[] } | null, repositoryName: string): string[] {
  const resources = state?.resources ?? [];
  const address = (r: StateResource, key?: string | number) =>
    `${r.module ? `${r.module}.` : ""}${r.type}.${r.name}${key === undefined ? "" : typeof key === "number" ? `[${key}]` : `["${key}"]`}`;
  const branch = resources.find((r) => r.mode === "managed" && address(r) === KEPT_ON_MOVE[0]);
  const previous = branch?.instances[0]?.attributes?.repository;
  if (!previous || previous === repositoryName) return [];
  return resources
    .filter((r) => r.mode === "managed" && KEPT_ON_MOVE.includes(address(r)))
    .flatMap((r) => r.instances.map((i) => address(r, i.index_key)));
}
