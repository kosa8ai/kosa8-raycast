export const API_BASE = "https://api.kosa8.com";
export const DASHBOARD = "https://app.kosa8.com";

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export interface Sandbox {
  id: string;
  name?: string | null;
  state: string;
  template?: string | null;
  region?: string | null;
  cpus?: number;
  mem_mb?: number;
  created_at?: number;
  persistent?: boolean;
}

export interface RunResult {
  id: string;
  status: string;
  exit: number | null;
  stdout: string;
  stderr: string;
  duration_ms?: number;
  view_url?: string;
}

export class Kosa8Error extends Error {
  readonly status: number;
  readonly code?: string;
  readonly upgradeUrl?: string;

  constructor(message: string, status: number, code?: string, upgradeUrl?: string) {
    super(message);
    this.name = "Kosa8Error";
    this.status = status;
    this.code = code;
    this.upgradeUrl = upgradeUrl;
  }
}

export class Kosa8Client {
  private readonly apiKey: string;
  private readonly fetchImpl: Fetch;
  private readonly base: string;

  constructor(apiKey: string, fetchImpl: Fetch = fetch, base: string = API_BASE) {
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl;
    this.base = base;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.fetchImpl(`${this.base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "User-Agent": "kosa8-raycast",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data: unknown = undefined;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      data = undefined;
    }
    if (!res.ok) {
      const err = (data ?? {}) as { error?: string; message?: string; upgrade_url?: string };
      throw new Kosa8Error(err.message || `kosa8 answered ${res.status}`, res.status, err.error, err.upgrade_url);
    }
    return data as T;
  }

  async listSandboxes(): Promise<Sandbox[]> {
    const data = await this.request<{ sandboxes?: Sandbox[] }>("GET", "/v1/sandboxes");
    return (data?.sandboxes ?? []).filter((s) => s.state !== "deleted");
  }

  async run(command: string, timeoutS = 60): Promise<RunResult> {
    if (!command.trim()) throw new Kosa8Error("Enter a command to run.", 400, "invalid_request");
    const data = await this.request<{ run: RunResult }>("POST", "/v1/run", {
      command,
      timeout_s: timeoutS,
      stream: false,
    });
    return data.run;
  }

  async sleep(id: string): Promise<void> {
    await this.request("POST", `/v1/sandboxes/${encodeURIComponent(id)}/sleep`);
  }

  async remove(id: string): Promise<void> {
    await this.request("DELETE", `/v1/sandboxes/${encodeURIComponent(id)}`);
  }
}

export function dashboardUrl(id: string): string {
  return `${DASHBOARD}/#sandbox/${encodeURIComponent(id)}`;
}

export function formatRun(run: RunResult): string {
  const parts = [`exit ${run.exit ?? "?"} (${run.status})`];
  if (run.stdout) parts.push(`stdout:\n${run.stdout}`);
  if (run.stderr) parts.push(`stderr:\n${run.stderr}`);
  return parts.join("\n\n");
}

export function runMarkdown(command: string, run: RunResult): string {
  const fence = (s: string) => "```\n" + s.replace(/```/g, "`​``") + "\n```";
  const lines = [`**$** \`${command.replace(/`/g, "'")}\``, "", `Exit **${run.exit ?? "?"}** · ${run.status}`];
  if (run.duration_ms !== undefined) lines[2] += ` · ${run.duration_ms} ms`;
  if (run.stdout) lines.push("", "### stdout", fence(run.stdout));
  if (run.stderr) lines.push("", "### stderr", fence(run.stderr));
  if (!run.stdout && !run.stderr) lines.push("", "_No output._");
  return lines.join("\n");
}
