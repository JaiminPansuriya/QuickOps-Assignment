import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assignRequests, validateRequest } from "../lib/assignment";
import type { Agent, QueueData, RequestItem } from "../lib/types";

const agents: Agent[] = [
  { id: "A1", name: "Anika", skills: ["api", "ui"], capacityPoints: 4 },
  { id: "A2", name: "Dev", skills: ["api", "data"], capacityPoints: 5 },
  { id: "A3", name: "Mira", skills: ["ui", "data"], capacityPoints: 3 },
];
function request(id: string, skill: RequestItem["skill"], effortPoints: number, priority = 1): RequestItem {
  return { id, title: id, skill, effortPoints, priority: priority as 1 | 2 | 3, createdAt: "2026-11-10T09:00:00Z", assignedAgentId: null, unassignedReason: null };
}
function run(requests: RequestItem[], team = agents) { return assignRequests({ agents: team, requests } satisfies QueueData); }

describe("assignment", () => {
  it("marks a skill mismatch", () => {
    const result = run([request("R1", "security", 1)]);
    assert.equal(result.data.requests[0].unassignedReason, "no_matching_skill");
  });
  it("marks insufficient capacity when a skilled agent exists", () => {
    const team: Agent[] = [{ id: "A1", name: "A", skills: ["api"], capacityPoints: 2 }];
    const result = run([request("R1", "api", 3)], team);
    assert.equal(result.data.requests[0].unassignedReason, "no_capacity");
  });
  it("chooses the eligible agent with the most remaining capacity", () => {
    const team: Agent[] = [
      { id: "A1", name: "A", skills: ["api"], capacityPoints: 4 },
      { id: "A2", name: "B", skills: ["api"], capacityPoints: 5 },
    ];
    assert.equal(run([request("R1", "api", 1)], team).data.requests[0].assignedAgentId, "A2");
  });
  it("breaks equal remaining capacity by lowest agent ID", () => {
    const team: Agent[] = [
      { id: "A2", name: "B", skills: ["api"], capacityPoints: 4 },
      { id: "A1", name: "A", skills: ["api"], capacityPoints: 4 },
    ];
    assert.equal(run([request("R1", "api", 1)], team).data.requests[0].assignedAgentId, "A1");
  });
  it("does not mutate state on a second run", () => {
    const once = run([request("R1", "api", 3), request("R2", "security", 1)]);
    const twice = assignRequests(once.data);
    assert.deepEqual(twice.data, once.data);
    assert.equal(twice.summary.assignedCount, 0);
  });
  it("validates the create-request contract", () => {
    assert.deepEqual(validateRequest({ title: " New issue ", priority: 2, skill: "ui", effortPoints: 1 }), { title: "New issue", priority: 2, skill: "ui", effortPoints: 1 });
    assert.throws(() => validateRequest({ title: "No", priority: 2, skill: "ui", effortPoints: 1 }), /Title/);
    assert.throws(() => validateRequest({ title: "Issue", priority: 4, skill: "ui", effortPoints: 1 }), /Priority/);
  });
});
