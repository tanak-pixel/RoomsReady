// Shared API contract and aggregation used by both the local and hosted handlers.
import { guides, rooms, offersGuide } from "../public/rooms.js";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const roomById = new Map(rooms.map(room => [room.id, room]));
const guideById = new Map(guides.map(guide => [guide.id, guide]));

function valid(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) return false;
  const { id, room, issue, step, status, seconds } = event;
  const guide = guideById.get(issue);
  return typeof id === "string" && uuid.test(id)
    && Boolean(guide) && offersGuide(roomById.get(room), guide)
    && ["resolved", "escalated"].includes(status)
    && (guide.steps.some(item => item.id === step) || (status === "escalated" && step === "before-guide"))
    && Number.isInteger(seconds) && seconds >= 0 && seconds <= 86400;
}

export function summarize(rows) {
  const result = {
    total: 0, resolved: 0, escalated: 0, averageSeconds: null,
    issues: guides.map(guide => ({ id: guide.id, resolved: 0, escalated: 0 })),
    rooms: rooms.map(room => ({ id: room.id, resolved: 0, escalated: 0 })),
    friction: [],
  };
  let totalSeconds = 0;
  const issueTotals = new Map(result.issues.map(row => [row.id, row]));
  const roomTotals = new Map(result.rooms.map(row => [row.id, row]));
  const friction = new Map();

  for (const row of rows) {
    const count = Number(row.count);
    const { status, issue, room, step } = row;
    result[status] += count;
    result.total += count;
    totalSeconds += Number(row.total_seconds);
    if (issueTotals.has(issue)) issueTotals.get(issue)[status] += count;
    if (roomTotals.has(room)) roomTotals.get(room)[status] += count;
    if (status === "escalated") {
      const key = issue + ":" + step;
      const entry = friction.get(key) ?? { issue, step, count: 0 };
      entry.count += count;
      friction.set(key, entry);
    }
  }

  result.averageSeconds = result.total ? Math.round(totalSeconds / result.total) : null;
  result.friction = [...friction.values()].sort((a, b) => b.count - a.count);
  return result;
}

function json(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  // Vercel may already have parsed the JSON. The local server receives a stream.
  if (request.body !== undefined) {
    return typeof request.body === "string" ? JSON.parse(request.body) : request.body;
  }
  let body = "";
  for await (const chunk of request) {
    body += chunk.toString("utf8");
    if (body.length > 4096) throw new RangeError("Body too large");
  }
  return JSON.parse(body);
}

export function makeHandler(loadStore) {
  return async (request, response) => {
    if (!["GET", "POST"].includes(request.method)) {
      response.setHeader("Allow", "GET, POST");
      return json(response, 405, { error: "Unsupported method." });
    }

    let event;
    if (request.method === "POST") {
      if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
        return json(response, 415, { error: "Send an application/json body." });
      }
      if (Number(request.headers["content-length"]) > 4096) {
        return json(response, 413, { error: "Outcome payload is too large." });
      }
      try {
        event = await readBody(request);
      } catch (error) {
        return json(response, error instanceof RangeError ? 413 : 400, { error: "Could not read outcome." });
      }
      if (!valid(event)) return json(response, 400, { error: "Invalid outcome." });
    }

    try {
      const store = loadStore();
      if (!store) return json(response, 503, { error: "Analytics storage is not configured." });
      if (request.method === "GET") {
        return json(response, 200, summarize(await store.rows()));
      }
      // Store just the outcome fields. Asset tags, notes, and report text stay in the browser.
      const { id, room, issue, step, status, seconds } = event;
      await store.record({ id, room, issue, step, status, seconds });
      return json(response, 200, { saved: true });
    } catch (error) {
      console.error("RoomReady analytics:", error.message);
      return json(response, 503, { error: "Analytics is temporarily unavailable." });
    }
  };
}
