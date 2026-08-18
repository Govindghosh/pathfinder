# Pathfinder Graph

Pathfinder is an explainable career-path explorer backed by CognoDB. It connects a person's current skills to realistic roles, identifies the smallest skill gaps, and shows the exact multi-hop path behind every recommendation.

> **Hosted demo:** https://pathfinder-graph.govindghosh11.chatgpt.site
> **Screen recording:** use the ready-to-record 60-second flow in [docs/recording-script.md](docs/recording-script.md)

The hosted demo is a safe read-only showcase. When `NEXT_PUBLIC_GRAPH_API_URL` points to the included Node API, the UI reads live recommendations from CognoDB and labels the source as **Live CognoDB**. If the database is unavailable, it preserves the experience with a clearly labelled demo dataset.

## Architecture

```mermaid
flowchart TD
  U["Browser UI"] -->|HTTPS JSON| A["Express API"]
  A -->|official Neo4j driver / Bolt+s| C["CognoDB Cloud"]
  S["Idempotent seed script"] -->|parameterized writes| C
  C --> P["Person"]
  C --> K["Skill"]
  C --> R["Role"]
  C --> L["LearningResource"]
```

## Why a graph database?

Career discovery is a relationship problem. The useful questions are not “which role has this exact field?” but “which roles are reachable from my current skills, through adjacent skills, in the fewest steps?” A relational model would require repeated self-joins across skills, role requirements, and adjacency tables; varying the path depth makes that query especially awkward. CognoDB lets Pathfinder traverse those connections directly with openCypher, retain the path as evidence, and rank bridge skills by how many new roles they unlock.

## Graph model

```mermaid
flowchart LR
  P["Person"] -->|HAS_SKILL {level}| S["Skill"]
  S -->|RELATED_TO| S2["Skill"]
  R["Role"] -->|REQUIRES| S
  L["LearningResource"] -->|TEACHES| S2
```

Node labels are `Person`, `Skill`, `Role`, and `LearningResource`. Relationships are deliberately typed and carry only relationship-specific properties—for example, proficiency belongs on `HAS_SKILL`, not on the person or skill.

## What the app demonstrates

- A responsive, non-technical UI with search, saved paths, loading, empty, source-status, and database-fallback states.
- Parameterized openCypher through the official `neo4j-driver`; no concatenated Cypher.
- A 3–4 hop recommendation traversal: `Person → Skill → related Skill → Role`.
- A graph-native “bridge skill” query that ranks missing skills by all roles unlocked within two hops.
- A realistic, idempotent seed script and explicit uniqueness constraints.
- Bounded connection pool, read transactions, centralized configuration, and safe client-facing errors.

## Project structure

```text
app/                 Web interface
graph/connection.ts  CognoDB driver lifecycle and environment validation
graph/queries.ts     Parameterized multi-hop openCypher queries
graph/seed.ts        Idempotent constraints and realistic seed dataset
graph/api.ts         JSON API with graceful 503 responses
docs/                Screenshot and recording guide
tests/               Production artifact smoke tests
```

## Run locally

Requirements: Node.js 22+, a free CognoDB c0 instance, and npm.

1. Sign up at [CognoDB Cloud](https://console.cognodb.com/signup), create a free c0 instance, and save the one-time password.
2. Copy `.env.example` to `.env` and set `COGNODB_URI`, `COGNODB_USERNAME=cognodb`, and `COGNODB_PASSWORD`. Keep the generated password private; CognoDB shows it once.
3. Install and seed:

   ```bash
   npm install
   npm run graph:seed
   ```

4. Start the graph API and web UI in separate terminals:

   ```bash
   npm run api
   npm run dev
   ```

Open the UI URL printed by Vite. `NEXT_PUBLIC_GRAPH_API_URL` connects it to the API. The hosted showcase defaults to a small read-only demo dataset so reviewers can still explore the UX if the free database is waking up.

## API contract

| Endpoint | Result | Failure behavior |
| --- | --- | --- |
| `GET /api/health` | CognoDB connectivity status | `503` without credential details |
| `GET /api/paths?search=` | Ranked explainable career paths | `503 GRAPH_UNAVAILABLE` |
| `GET /api/bridges` | Highest-leverage missing skills | `503 GRAPH_UNAVAILABLE` |

## Main queries

### Explainable recommendations

`recommendRoles()` starts at one `Person`, follows their `HAS_SKILL` edges, traverses zero to two `RELATED_TO` edges, then reaches roles over `REQUIRES`. It returns known skills as evidence, missing bridge skills, minimum hops, and a fit score. Search text, person ID, and limit are driver parameters.

### Highest-leverage bridge skills

`findBridgeSkills()` considers skills the person does not yet have but can reach from a known skill. It counts every distinct role each candidate unlocks and returns the best few. Expressing arbitrary, variable-length reachability with SQL recursive CTEs is possible, but much harder to read and maintain than the graph pattern.

## Reliability and security

- Credentials are read only from environment variables. `.env*` secrets are ignored; `.env.example` contains placeholders.
- Sessions close in `finally`; the shared driver has a pool capped well below the c0 connection limit.
- API routes return actionable `503` states without leaking connection details.
- Seed operations use `MERGE`, so rerunning them does not duplicate the graph.
- Queries run inside explicit read transactions and every external value is parameterized.
- Search text is length-bounded, API JSON bodies are capped, and the server disables framework-identifying headers.

## Verification

```bash
npm run lint
npm test
```

The test pipeline type-checks the graph layer, verifies parameterized/variable-length Cypher contracts, builds the production worker, validates its deployable artifact, and smoke-tests rendered HTML.

## Deployment

Deploy the UI to any Node/edge host and the API to a Node host that permits outbound Bolt/TCP connections. Configure the four variables shown in `.env.example`, run `npm run graph:seed` once, and keep the CognoDB instance running for review. Never expose the password through a `NEXT_PUBLIC_` variable.

## Interview walkthrough

Start with the `Person → Skill → Role` model, then walk through `recommendRoles()` line by line. Explain why `RELATED_TO*0..2` makes the traversal flexible, how the query retains evidence, and why bridge-skill ranking benefits from graph reachability. The UI intentionally visualizes the same path the query returns.
