import assert from "node:assert/strict";
import { test } from "node:test";
import { dashboardUrl, formatRun, Kosa8Client, Kosa8Error, runMarkdown } from "../src/api.ts";

type Seen = { url: string; method: string; headers: Record<string, string>; body?: unknown };

function fake(answer: (seen: Seen) => Response) {
  const seen: Seen[] = [];
  const fetchImpl = async (url: string, init?: RequestInit) => {
    const s: Seen = {
      url,
      method: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    seen.push(s);
    return answer(s);
  };
  return { seen, client: new Kosa8Client("k8c_live_test", fetchImpl, "https://api.test") };
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

test("run posts the command with a timeout and returns the run", async () => {
  const run = { id: "sr_1", status: "ok", exit: 0, stdout: "42\n", stderr: "" };
  const { seen, client } = fake(() => json(200, { run }));
  assert.deepEqual(await client.run("python3 -c 'print(42)'"), run);
  assert.equal(seen[0].url, "https://api.test/v1/run");
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].headers.Authorization, "Bearer k8c_live_test");
  assert.deepEqual(seen[0].body, { command: "python3 -c 'print(42)'", timeout_s: 60, stream: false });
});

test("run refuses an empty command without calling the API", async () => {
  const { seen, client } = fake(() => json(200, {}));
  await assert.rejects(client.run("   "), Kosa8Error);
  assert.equal(seen.length, 0);
});

test("listSandboxes drops deleted sandboxes", async () => {
  const { client } = fake(() =>
    json(200, {
      sandboxes: [
        { id: "sbx_a", state: "running" },
        { id: "sbx_b", state: "deleted" },
        { id: "sbx_c", state: "sleeping" },
      ],
    }),
  );
  assert.deepEqual(
    (await client.listSandboxes()).map((s) => s.id),
    ["sbx_a", "sbx_c"],
  );
});

test("sleep and delete encode the id into the path", async () => {
  const { seen, client } = fake(() => json(200, { ok: true }));
  await client.sleep("sbx_1");
  await client.remove("../v1/api-keys");
  assert.deepEqual(
    seen.map((s) => `${s.method} ${s.url}`),
    ["POST https://api.test/v1/sandboxes/sbx_1/sleep", "DELETE https://api.test/v1/sandboxes/..%2Fv1%2Fapi-keys"],
  );
});

test("an API error carries kosa8's message, code and upgrade link", async () => {
  const { client } = fake(() =>
    json(402, {
      error: "starter_limit",
      message: "Starter usage is used up",
      upgrade_url: "https://kosa8.com/pricing/",
    }),
  );
  await assert.rejects(client.listSandboxes(), (e: unknown) => {
    assert.ok(e instanceof Kosa8Error);
    assert.equal(e.status, 402);
    assert.equal(e.code, "starter_limit");
    assert.equal(e.message, "Starter usage is used up");
    assert.equal(e.upgradeUrl, "https://kosa8.com/pricing/");
    return true;
  });
});

test("a non-JSON error still raises with the status", async () => {
  const { client } = fake(() => new Response("bad gateway", { status: 502 }));
  await assert.rejects(client.listSandboxes(), /kosa8 answered 502/);
});

test("output formatting keeps stdout and stderr and survives backticks", () => {
  const run = { id: "sr_1", status: "error", exit: 1, stdout: "a```b", stderr: "boom", duration_ms: 12 };
  assert.equal(formatRun(run), "exit 1 (error)\n\nstdout:\na```b\n\nstderr:\nboom");
  const md = runMarkdown("echo `x`", run);
  assert.ok(md.includes("Exit **1** · error · 12 ms"));
  assert.ok(!md.includes("a```b"), "a fence inside output must not close the code block");
  assert.ok(md.includes("boom"));
  assert.equal(dashboardUrl("sbx_1"), "https://app.kosa8.com/#sandbox/sbx_1");
});
