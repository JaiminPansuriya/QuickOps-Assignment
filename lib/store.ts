import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import seed from "../seed.json";
import type { QueueData, RequestItem } from "./types";
import { assignRequests, validateRequest } from "./assignment";

const dataDir = path.join(process.cwd(), ".data");
const dataPath = path.join(dataDir, "queue.json");
let operation = Promise.resolve();

async function withLock<T>(task: () => Promise<T>): Promise<T> {
  const current = operation.then(task, task);
  operation = current.then(() => undefined, () => undefined);
  return current;
}

async function readOrSeed(): Promise<QueueData> {
  await mkdir(dataDir, { recursive: true });
  try {
    return JSON.parse(await readFile(dataPath, "utf8")) as QueueData;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const initial = structuredClone(seed) as unknown as QueueData;
    initial.requests = initial.requests.map((request) => ({ ...request, assignedAgentId: null, unassignedReason: null }));
    await writeData(initial);
    return initial;
  }
}

async function writeData(data: QueueData): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  const temporaryPath = `${dataPath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temporaryPath, dataPath);
}

export function getQueue(): Promise<QueueData> {
  return withLock(readOrSeed);
}

export function createRequest(input: unknown): Promise<RequestItem> {
  return withLock(async () => {
    const valid = validateRequest(input);
    const data = await readOrSeed();
    const request: RequestItem = {
      id: `R-${randomUUID()}`,
      ...valid,
      createdAt: new Date().toISOString(),
      assignedAgentId: null,
      unassignedReason: null,
    };
    data.requests.push(request);
    await writeData(data);
    return request;
  });
}

export function runAssignment() {
  return withLock(async () => {
    const result = assignRequests(await readOrSeed());
    await writeData(result.data);
    return result.summary;
  });
}
