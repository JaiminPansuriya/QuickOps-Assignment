# QuickOps Ops Queue

A local request triage app built with Next.js, React, and TypeScript. Requests and assignments are stored in `.data/queue.json`; the first API read seeds that file from `seed.json`.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Use `npm run build` for a production build, `npm start` to serve it, `npm test` for focused assignment and validation tests, and `npm run typecheck` for TypeScript checks. The app needs a writable project directory for `.data/queue.json`.

## API

- `GET /api/queue` returns `{ agents, requests }`, including `assignedAgentId` and `unassignedReason` for every request.
- `POST /api/queue` accepts `{ title, priority, skill, effortPoints }`; it returns the created request with HTTP 201. Invalid JSON or field values return HTTP 400 with an `error` message.
- `POST /api/assign` runs assignment and returns `{ assignedCount, assignedRequestIds, unassignedRequestIds, reasons }`.

## Design Notes

Agents and requests are stored together in one local JSON document. Writes use a temporary file followed by an atomic rename. API mutations are serialized within the running Node process. This is suitable for a single local app instance; a multi-process deployment should use a transactional database.

Assignment first accounts for already assigned effort, then processes only unassigned requests in ascending priority, creation time, and request ID order. For each request, it chooses the skilled agent with enough capacity who has the most remaining capacity; agent ID breaks ties. It records `no_matching_skill` when no agent has the skill and `no_capacity` when skilled agents lack room. Existing assignments are preserved, so a second run with no new requests does not change state.

Assumptions: a request’s server-generated UTC timestamp determines ordering; seeded requests begin without an unassigned reason; assignment is automatic and there is no manual reassignment flow. With more time, I would move storage to SQLite and add concurrent multi-process write protection.

## Incomplete items

No screenshot or screen recording is included. No deployment is configured. Time spent: implementation completed in this session; elapsed time was not separately tracked.
