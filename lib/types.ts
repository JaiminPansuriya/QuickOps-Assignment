export type Skill = "api" | "ui" | "data" | "security";

export interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
}

export interface RequestItem {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  createdAt: string;
  skill: Skill;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: "no_matching_skill" | "no_capacity" | null;
}

export interface QueueData {
  agents: Agent[];
  requests: RequestItem[];
}
