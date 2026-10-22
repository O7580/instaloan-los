import type { Application } from "./types";

const BASE = "/api";

async function handle(res: Response) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

export const api = {
  createApplication: (data: Record<string, unknown>): Promise<Application> =>
    fetch(`${BASE}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then(handle),

  listApplications: (): Promise<Application[]> =>
    fetch(`${BASE}/applications`).then(handle),

  getApplication: (id: string): Promise<Application> =>
    fetch(`${BASE}/applications/${id}`).then(handle),

  runStage: (id: string, endpoint: string): Promise<Application> =>
    fetch(`${BASE}/applications/${id}/${endpoint}`, { method: "POST" }).then(handle),
};
