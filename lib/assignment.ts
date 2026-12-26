import type { Agent, QueueData, RequestItem } from "./types";

export interface AssignmentSummary {
  assignedCount: number;
  assignedRequestIds: string[];
  unassignedRequestIds: string[];
  reasons: { no_matching_skill: number; no_capacity: number };
}

export function assignRequests(data: QueueData): { data: QueueData; summary: AssignmentSummary } {
  const requests = data.requests.map((request) => ({ ...request }));
  const used = new Map<string, number>(data.agents.map((agent) => [agent.id, 0]));

  for (const request of requests) {
    if (request.assignedAgentId && used.has(request.assignedAgentId)) {
      used.set(request.assignedAgentId, (used.get(request.assignedAgentId) ?? 0) + request.effortPoints);
    }
  }

  const pending = requests
    .filter((request) => request.assignedAgentId === null)
    .sort((a, b) => a.priority - b.priority || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const assignedRequestIds: string[] = [];

  for (const request of pending) {
    const skilled = data.agents.filter((agent) => agent.skills.includes(request.skill));
    const eligible = skilled
      .map((agent) => ({ agent, remaining: agent.capacityPoints - (used.get(agent.id) ?? 0) }))
      .filter(({ remaining }) => remaining >= request.effortPoints)
      .sort((a, b) => b.remaining - a.remaining || a.agent.id.localeCompare(b.agent.id));
    const choice = eligible[0];

    if (!choice) {
      request.unassignedReason = skilled.length === 0 ? "no_matching_skill" : "no_capacity";
      continue;
    }

    request.assignedAgentId = choice.agent.id;
    request.unassignedReason = null;
    used.set(choice.agent.id, (used.get(choice.agent.id) ?? 0) + request.effortPoints);
    assignedRequestIds.push(request.id);
  }

  const reasons = {
    no_matching_skill: requests.filter((item) => item.assignedAgentId === null && item.unassignedReason === "no_matching_skill").length,
    no_capacity: requests.filter((item) => item.assignedAgentId === null && item.unassignedReason === "no_capacity").length,
  };
  return {
    data: { agents: data.agents, requests },
    summary: {
      assignedCount: assignedRequestIds.length,
      assignedRequestIds,
      unassignedRequestIds: requests.filter((item) => item.assignedAgentId === null).map((item) => item.id),
      reasons,
    },
  };
}

export function validateRequest(input: unknown): { title: string; priority: 1 | 2 | 3; skill: RequestItem["skill"]; effortPoints: number } {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Request body must be a JSON object.");
  const value = input as Record<string, unknown>;
  if (typeof value.title !== "string" || value.title.trim().length < 3 || value.title.trim().length > 120) {
    throw new Error("Title must be between 3 and 120 characters.");
  }
  if (![1, 2, 3].includes(value.priority as number)) throw new Error("Priority must be 1, 2, or 3.");
  if (!["api", "ui", "data", "security"].includes(value.skill as string)) throw new Error("Skill must be api, ui, data, or security.");
  if (!Number.isInteger(value.effortPoints) || (value.effortPoints as number) < 1 || (value.effortPoints as number) > 5) {
    throw new Error("Effort must be a whole number from 1 to 5.");
  }
  return { title: value.title.trim(), priority: value.priority as 1 | 2 | 3, skill: value.skill as RequestItem["skill"], effortPoints: value.effortPoints as number };
}

export function getAgentLoad(agent: Agent, requests: RequestItem[]): number {
  return requests.filter((request) => request.assignedAgentId === agent.id).reduce((total, request) => total + request.effortPoints, 0);
}
