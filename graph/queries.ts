import { withSession } from "./connection.js";
import neo4j from "neo4j-driver";

export type CareerPath = { role: string; fit: number; salary: string; demand: string; hops: number; bridgeSkills: string[]; evidence: string[] };

export const RECOMMEND_ROLES_CYPHER = `
      MATCH (p:Person {id: $personId})-[h:HAS_SKILL]->(known:Skill)
      MATCH path=(known)-[:RELATED_TO*0..2]-(required:Skill)<-[:REQUIRES]-(role:Role)
      WHERE toLower(role.title) CONTAINS toLower($search)
      WITH p, role, collect(DISTINCT known.name) AS evidence,
           min(length(path)) + 2 AS hops,
           avg(CASE WHEN h.level >= 70 THEN 1.0 ELSE h.level / 70.0 END) AS base
      OPTIONAL MATCH (role)-[:REQUIRES]->(gap:Skill)
      WHERE NOT (p)-[:HAS_SKILL]->(gap)
      WITH role, evidence, hops, base, collect(DISTINCT gap.name)[0..3] AS gaps
      RETURN role.title AS role, round((base * 70 + 25) * 10) / 10 AS fit,
             role.salary AS salary, role.demand AS demand, hops,
             gaps AS bridgeSkills, evidence
      ORDER BY fit DESC, hops ASC LIMIT $limit`;

export const BRIDGE_SKILLS_CYPHER = `
      MATCH (p:Person {id: $personId})
      MATCH (candidate:Skill)<-[:REQUIRES]-(role:Role)
      WHERE NOT (p)-[:HAS_SKILL]->(candidate)
        AND EXISTS { MATCH (p)-[:HAS_SKILL]->(:Skill)-[:RELATED_TO*0..1]-(candidate) }
      WITH candidate, count(DISTINCT role) AS unlocked,
           collect(DISTINCT role.title)[0..4] AS roles
      RETURN candidate.name AS skill, unlocked, roles
      ORDER BY unlocked DESC, skill LIMIT $limit`;

// Multi-hop: Person -> current Skill -> adjacent Skill -> Role.
export async function recommendRoles(personId: string, search = "", limit = 8): Promise<CareerPath[]> {
  return withSession(async session => {
    const result = await session.executeRead(tx => tx.run(
      RECOMMEND_ROLES_CYPHER,
      { personId, search: search.trim(), limit: neo4j.int(Math.min(Math.max(limit, 1), 25)) },
    ));
    return result.records.map(r => ({ role:r.get("role"), fit:Number(r.get("fit")), salary:r.get("salary"), demand:r.get("demand"), hops:r.get("hops").toNumber(), bridgeSkills:r.get("bridgeSkills"), evidence:r.get("evidence") }));
  });
}

// Graph-native query: skills that unlock the most reachable roles within two hops.
export async function findBridgeSkills(personId: string, limit = 5) {
  return withSession(async session => {
    const result = await session.executeRead(tx => tx.run(
      BRIDGE_SKILLS_CYPHER,
      { personId, limit: neo4j.int(Math.min(Math.max(limit, 1), 20)) },
    ));
    return result.records.map(r => ({ skill:r.get("skill"), unlocked:r.get("unlocked").toNumber(), roles:r.get("roles") }));
  });
}
