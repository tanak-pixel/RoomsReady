import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createRoomReadyServer } from "../server.js";
import { openSupabase } from "../lib/supabase.js";

function runServer(db = ":memory:") {
  const server = createRoomReadyServer(db);
  return {
    request(path, { method = "GET", headers = {}, body } = {}) {
      // Dispatch through the real request listener without opening a network socket.
      const request = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(body)]), {
        method, url: path, headers: Object.fromEntries(new Headers(headers)),
      });
      if (body !== undefined) request.headers["content-length"] = Buffer.byteLength(body);
      return new Promise((resolve, reject) => {
        let status = 200;
        const outputHeaders = new Headers();
        const response = {
          setHeader: (name, value) => outputHeaders.set(name, String(value)),
          writeHead(code, additions = {}) {
            status = code;
            for (const [name, value] of Object.entries(additions)) this.setHeader(name, value);
          },
          end: value => resolve(new Response(value, { status, headers: outputHeaders })),
        };
        const handler = server.listeners("request")[0];
        Promise.resolve(handler(request, response)).catch(reject);
      });
    },
    close: () => server.emit("close"),
  };
}

const outcome = {
  id: "da362e53-44e9-4e23-8c71-7748f1fbfbeb",
  room: "cedar-204", issue: "display", step: "source", status: "resolved", seconds: 30,
};
const json = body => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("loads the app, records both outcomes, summarizes them, and survives restart", async () => {
  const folder = await mkdtemp(join(tmpdir(), "roomready-"));
  const database = join(folder, "local.sqlite");
  let server;
  try {
    server = runServer(database);
    const page = await server.request("/?room=cedar-204");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /RoomReady/);
    assert.equal((await server.request("/app.js")).status, 200);
    assert.equal((await server.request("/server.js")).status, 404);
    assert.equal((await (await server.request("/api/outcomes")).json()).total, 0);

    const failed = { ...outcome, id: "35c4a597-9c76-40e8-9dfc-d998a87f8949", room: "pine-116",
      issue: "audio", step: "test", status: "escalated", seconds: 48, notes: "Stays out of analytics" };
    for (const event of [outcome, outcome, failed]) {
      assert.equal((await server.request("/api/outcomes", json(event))).status, 200);
    }
    const stats = await (await server.request("/api/outcomes")).json();
    assert.equal(stats.total, 2);
    assert.equal(stats.resolved, 1);
    assert.equal(stats.escalated, 1);
    assert.equal(stats.averageSeconds, 39);
    assert.deepEqual(stats.friction, [{ issue: "audio", step: "test", count: 1 }]);
    assert.doesNotMatch(JSON.stringify(stats), /Stays out/);

    server.close();
    server = runServer(database);
    assert.deepEqual(await (await server.request("/api/outcomes")).json(), stats);
  } finally {
    server?.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test("rejects malformed, oversized, and invalid cross-guide outcomes", async () => {
  const server = runServer();
  try {
    assert.equal((await server.request("/api/outcomes", json({ ...outcome, step: "mute" }))).status, 400);
    assert.equal((await server.request("/api/outcomes", json({ ...outcome, step: "before-guide" }))).status, 400);
    const quick = { ...outcome, status: "escalated", step: "before-guide" };
    assert.equal((await server.request("/api/outcomes", json(quick))).status, 200);
    assert.equal((await server.request("/api/outcomes", { method: "POST", body: "invalid" })).status, 415);
    assert.equal((await server.request("/api/outcomes", { ...json(outcome), body: "{" })).status, 400);
    assert.equal((await server.request("/api/outcomes", json({ text: "a".repeat(5000) }))).status, 413);
    assert.equal((await server.request("/api/outcomes", { method: "DELETE" })).status, 405);
  } finally {
    server.close();
  }
});

test("hosted store sends only the required database requests", async () => {
  const calls = [];
  const store = openSupabase("https://project.supabase.co", "sb_secret_fixture", async (url, options) => {
    calls.push({ url, options });
    return new Response(url.pathname.endsWith("roomready_summary") ? "[]" : null, { status: 200 });
  });
  await store.record(outcome);
  assert.deepEqual(await store.rows(), []);
  assert.equal(calls[0].url.pathname, "/rest/v1/roomready_outcomes");
  assert.equal(calls[0].url.searchParams.get("on_conflict"), "id");
  assert.equal(calls[0].options.headers.apikey, "sb_secret_fixture");
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(calls[0].options.headers.Prefer, "resolution=ignore-duplicates,return=minimal");
  assert.deepEqual(JSON.parse(calls[0].options.body), outcome);
  assert.equal(calls[1].url.pathname, "/rest/v1/rpc/roomready_summary");
});


test("serves all eight campus buildings and accepts printer outcomes only where offered", async () => {
  const server = runServer();
  try {
    const catalog = await (await server.request("/rooms.js")).text();
    for (const name of ["STEM Building", "Library", "Chemistry Labs", "Science Miller",
      "Ferguson", "Business Building", "Physical Plant", "Austin Building"]) {
      assert.ok(catalog.includes(name), name + " appears in the campus catalog");
    }
    const printer = { ...outcome, room: "library-printing", issue: "printer", step: "queue",
      status: "escalated", assetTag: "0012345", exactLocation: "123" };
    assert.equal((await server.request("/api/outcomes", json({ ...printer, room: "stem-classroom" }))).status, 400);
    assert.equal((await server.request("/api/outcomes", json(printer))).status, 200);

    const routing = { ...outcome, id: "35c4a597-9c76-40e8-9dfc-d998a87f8949",
      room: "stem-multi-display", issue: "routing", step: "screens" };
    assert.equal((await server.request("/api/outcomes", json(routing))).status, 200);

    const stats = await (await server.request("/api/outcomes")).json();
    assert.deepEqual(stats.issues.find(item => item.id === "printer"), { id: "printer", resolved: 0, escalated: 1 });
    assert.deepEqual(stats.issues.find(item => item.id === "routing"), { id: "routing", resolved: 1, escalated: 0 });
    assert.ok(!JSON.stringify(stats).includes(printer.assetTag));
    assert.ok(!JSON.stringify(stats).includes("exactLocation"));
  } finally {
    server.close();
  }
});
