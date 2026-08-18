import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const queries = await readFile(new URL("../graph/queries.ts", import.meta.url), "utf8");
const seed = await readFile(new URL("../graph/seed.ts", import.meta.url), "utf8");

test("all external query values are parameters", () => {
  assert.match(queries, /\$personId/);
  assert.match(queries, /\$search/);
  assert.match(queries, /\$limit/);
  assert.doesNotMatch(queries, /MATCH[^`]*\$\{/);
});

test("recommendation query contains a variable-length multi-hop traversal", () => {
  assert.match(queries, /RELATED_TO\*0\.\.2/);
  assert.match(queries, /HAS_SKILL/);
  assert.match(queries, /REQUIRES/);
});

test("seed script is idempotent and covers every graph label", () => {
  assert.match(seed, /MERGE \(:Skill/);
  assert.match(seed, /MERGE \(r:Role/);
  assert.match(seed, /MERGE \(p:Person/);
  assert.match(seed, /LearningResource/);
  assert.match(seed, /TEACHES/);
});
