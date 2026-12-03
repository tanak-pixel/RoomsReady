import { rooms, guides, offersGuide, roomEquipment } from "./rooms.js";

const art = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V7m5 9v-6"/>',
  tool: '<path d="M15 4a5 5 0 0 0-6 6L4 15a2.8 2.8 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-3-3z"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1m-5 10v-6h4v6"/>',
  display: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  audio: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4.2 4.2 0 0 1 0 6m2.6-8.8a8 8 0 0 1 0 11.6"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
  link: '<path d="m10 13 4-4m-6 6-1 1a3.3 3.3 0 0 1-5-4l3-3a3.3 3.3 0 0 1 5 0m4 2a3.3 3.3 0 0 0 5 0l3-3a3.3 3.3 0 0 0-5-4l-1 1"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  file: '<path d="M6 3h8l4 4v14H6zM9 12h6m-6 4h6m-1-13v5h4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  refresh: '<path d="M20 9a8 8 0 1 0 .2 5m0-11v6h-6"/>',
  camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-4v12l-6-4"/>',
  routing: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-2-2 2 2-2 2m2 6H8m2-2-2 2 2 2"/>',
  computer: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8m-6-9h4"/>',
  printer: '<path d="M7 8V3h10v5m-10 8H4V8h16v8h-3M7 13h10v8H7zm10-2h1"/>',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
const html = value => String(value).replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]
);
const roomName = room => `${room.building} · ${room.number ? "Room " + room.number : room.name}`;
const roomURL = room => "/?room=" + encodeURIComponent(room.id);
const byRoom = new Map(rooms.map(room => [room.id, room]));
const byGuide = new Map(guides.map(guide => [guide.id, guide]));
const content = document.getElementById("content");
const breadcrumb = document.getElementById("breadcrumb");
const toast = document.getElementById("toast");

let activeRoom;
let session;
let view;
let building = "";
let search = "";
let toastTimer;
let dashboardRequest = 0;

document.querySelectorAll("[data-icon]").forEach(node => {
  node.innerHTML = icon(node.dataset.icon);
});

function header(title, details, actions = "") {
  return `<div class="page-head"><div><h1 tabindex="-1">${html(title)}</h1><p>${html(details)}</p></div>
  ${actions ? '<div class="page-actions">' + actions + '</div>' : ""}</div>`;
}

function back(url, label) {
  return `<a class="back" href="${url}" data-route>${icon("back")}${html(label)}</a>`;
}

function navigate(url) {
  const current = location.pathname + location.search;
  if (current !== url) history.pushState({}, "", url);
  renderRoute(true);
}

function show(markup, focus = false) {
  content.innerHTML = markup;
  if (focus) {
    content.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function renderRoute(focus = false) {
  const params = new URLSearchParams(location.search);
  activeRoom = byRoom.get(params.get("room"));
  session = null;
  const insights = params.get("view") === "insights";
  view = insights ? "insights" : activeRoom ? "room" : "rooms";
  for (const item of document.querySelectorAll("[data-nav]")) {
    if (item.dataset.nav === (insights ? "insights" : "rooms")) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  if (insights) return renderInsights(focus);
  if (activeRoom) return renderRoom(focus);
  renderFind(focus);
}

function renderFind(focus) {
  breadcrumb.textContent = "Workspace / Find a room";
  const buildings = ["", ...new Set(rooms.map(room => room.building))];
  show(`
    <section class="hero">
      <span class="icon-box">${icon("tool")}</span>
      <h1 tabindex="-1">Get your room ready</h1>
      <p class="lede">Find your building or room for help with classroom AV, computers, and printers.</p>
    </section>
    <section class="section" aria-labelledby="rooms-heading">
      <div class="section-head">
        <div><h2 id="rooms-heading">Find a room or work area</h2><p>Campus examples show the equipment setup. Add the exact room number when preparing a report.</p></div>
        <label class="field">${icon("search")}<span class="sr">Search rooms and work areas</span>
          <input id="room-search" type="search" value="${html(search)}" placeholder="Search building or room">
        </label>
      </div>
      <div class="filters" aria-label="Filter by building">
        ${buildings.map(name => `<button class="chip" type="button" data-building="${html(name)}" aria-pressed="${building === name}">${html(name || "All buildings")}</button>`).join("")}
      </div>
      <p id="room-count" class="status-line" aria-live="polite"></p>
      <div id="room-results" class="room-grid"></div>
    </section>`, focus);
  renderRooms();
}

function renderRooms() {
  const words = search.trim().toLowerCase().split(/\s+/);
  const filtered = rooms.filter(room => {
    const text = [room.building, room.number, room.name, room.aliases, room.display, room.computer, room.printer]
      .filter(Boolean).join(" ").toLowerCase();
    return (!building || room.building === building) && words.every(word => text.includes(word));
  });
  const count = filtered.length;
  document.getElementById("room-count").textContent = count + (count === 1 ? " room" : " rooms");
  document.getElementById("room-results").innerHTML = filtered.map(room => `
    <a class="card room-card" href="${roomURL(room)}" data-route>
      <span class="icon-box">${icon("building")}</span>
      <div class="card-copy"><h3>${html(roomName(room))}</h3><p>${html([room.number && room.name, room.display ?? room.computer, !room.panel && room.printer].filter(Boolean).join(" · "))}</p></div>
      <span class="end-icon">${icon("arrow")}</span>
    </a>`).join("") || '<p class="empty">No rooms match. Try a different building or room number.</p>';
}

function renderRoom(focus) {
  const room = activeRoom;
  breadcrumb.textContent = "Workspace / " + roomName(room);
  show(`
    ${back("/", "All locations")}
    ${header(roomName(room), room.sample ? "Example setup. Check the room equipment before following the guide." : room.name, '<button class="btn" type="button" data-action="room-link">' + icon("link") + 'Copy room link</button>')}
    <dl class="equipment">
      ${roomEquipment(room).map(([label, value]) => `<div><dt>${label}</dt><dd>${html(value)}</dd></div>`).join("")}
    </dl>
    <section class="section" aria-labelledby="issues-heading">
      <div class="section-head"><div><h2 id="issues-heading">What’s the issue?</h2><p>Select a guide to start troubleshooting.</p></div></div>
      <div class="issue-grid">
        ${guides.filter(guide => offersGuide(room, guide)).map(guide => `<button class="card issue-card" type="button" data-guide="${guide.id}">
          <span class="icon-box ${guide.color}">${icon(guide.icon)}</span><span class="end-icon">${icon("arrow")}</span>
          <span class="card-copy"><strong>${html(guide.name)}</strong><p>${html(guide.description)}</p></span>
        </button>`).join("")}
      </div>
    </section>`, focus);
}

function sessionId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // randomUUID is disabled on plain HTTP on a local network.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map(number => number.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function startGuide(id) {
  const guide = byGuide.get(id);
  if (!guide || !offersGuide(activeRoom, guide)) return;
  session = { guide, started: performance.now(), id: sessionId(), index: 0, tried: new Set(), notes: "", assetTag: "", exactLocation: "", outcome: null };
  renderGuide(true);
}

function renderGuide(focus) {
  const { guide, index, tried } = session;
  const step = guide.steps[index];
  const last = index === guide.steps.length - 1;
  show(`
    ${back(roomURL(activeRoom), "Choose another issue")}
    ${header(guide.name, roomName(activeRoom))}
    <div class="guide-layout">
      <section class="panel guide-card" aria-labelledby="step-heading">
        <div class="section-head"><span class="icon-box ${guide.color}">${icon(guide.icon)}</span>
          <strong class="label">Step ${index + 1} of ${guide.steps.length}</strong></div>
        <progress class="progress" max="${guide.steps.length}" value="${index + 1}" aria-label="Guide progress"></progress>
        <h2 id="step-heading" tabindex="-1">${html(step.title)}</h2>
        <p>${html(step.details(activeRoom))}</p>
        <p class="tip">${html(step.hint)}</p>
        <div class="action-row">
          <button class="btn primary" type="button" data-action="fixed">${icon("check")}That fixed it</button>
          <button class="btn" type="button" data-action="next">${last ? "Still not fixed" : "Try the next step"}${icon("arrow")}</button>
        </div>
        <div class="action-row">
          ${index > 0 ? '<button class="btn subtle" type="button" data-action="previous">Previous step</button>' : ''}
          <button class="btn subtle" type="button" data-action="report">Prepare a report now</button>
        </div>
      </section>
      <aside class="panel"><h3>Guide steps</h3><ol class="guide-steps">
        ${guide.steps.map((item, position) => `<li ${index === position ? 'aria-current="step"' : ""}><span>${tried.has(item.id) ? icon("check") : position + 1}</span>${html(item.title)}</li>`).join("")}
      </ol></aside>
    </div>`, focus);
  if (focus) document.getElementById("step-heading").focus({ preventScroll: true });
}

function tryStep() {
  session.tried.add(session.guide.steps[session.index].id);
}

function finish(status, step) {
  const event = {
    id: session.id, room: activeRoom.id, issue: session.guide.id, step, status,
    seconds: Math.min(86400, Math.round((performance.now() - session.started) / 1000)),
  };
  session.outcome = event;
  session.recordState = "pending";
  renderOutcome(true);
  recordOutcome(session);
}

async function recordOutcome(current) {
  updateRecordStatus("Saving outcome…");
  try {
    const res = await fetch("/api/outcomes", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(current.outcome),
      signal: AbortSignal.timeout(10000),
    });
    current.recordState = res.ok ? "saved" : "failed";
  } catch {
    current.recordState = "failed";
  }
  if (session === current) updateRecordStatus();
}

function updateRecordStatus(message) {
  const status = document.getElementById("record-status");
  const retry = document.getElementById("retry-outcome");
  if (!status || !retry) return;
  const state = session.recordState;
  status.textContent = message || (state === "saved" ? "Outcome saved to analytics."
    : "Analytics could not save this outcome.");
  retry.hidden = state !== "failed";
}

function renderOutcome(focus) {
  const resolved = session.outcome.status === "resolved";
  const guideName = session.guide.name;
  show(`
    ${back(roomURL(activeRoom), "Back to this location")}
    ${header(resolved ? "Issue resolved" : "Support report", roomName(activeRoom) + " · " + guideName)}
    <section class="panel report-panel">
      ${resolved ? `<span class="icon-box mint">${icon("check")}</span><h2>Ready to use</h2>
        <p>${html(session.guide.steps.find(step => step.id === session.outcome.step).title)} resolved the issue.</p>
        <div class="action-row"><a class="btn primary" href="${roomURL(activeRoom)}" data-route>Back to room guides</a>
          <a class="btn" href="/?view=insights" data-route>View analytics</a></div>`
      : `<p>Copy or download this report, then share it through your usual IT support process.</p>
        ${activeRoom.sample ? `<label for="exactLocation">Exact room number or area <span class="muted">(optional)</span></label>
          <input class="report-input" id="exactLocation" type="text" maxlength="80" placeholder="Enter the room number, office, or printer area" value="${html(session.exactLocation)}">` : ""}
        ${session.guide.assetTag ? `<label for="assetTag">Asset tag <span class="muted">(optional)</span></label>
          <input class="report-input" id="assetTag" type="text" inputmode="numeric" maxlength="24"
            pattern="[0-9]{5,7}" autocomplete="off" spellcheck="false" aria-describedby="asset-help"
            value="${html(session.assetTag)}">
          <p id="asset-help" class="label" aria-live="polite">Enter the 5–7 digits on the device sticker.</p>` : ""}
        <label for="notes">Additional details <span class="muted">(optional)</span></label>
        <textarea id="notes" rows="2" maxlength="500" placeholder="Example: The display works with another laptop.">${html(session.notes)}</textarea>
        <label for="report">Report preview</label>
        <textarea id="report" rows="8" readonly>${html(reportText())}</textarea>
        <div class="action-row">
          <button class="btn primary" type="button" data-action="copy-report">${icon("copy")}Copy report</button>
          <button class="btn" type="button" data-action="download">${icon("file")}Download text</button>
        </div>`}
      <p id="record-status" class="status-line inline-status" role="status">Saving outcome…</p>
      <button class="btn" id="retry-outcome" type="button" data-action="retry" hidden>Retry saving outcome</button>
    </section>`, focus);
}

function reportText() {
  const tried = session.guide.steps.filter(step => session.tried.has(step.id));
  const location = session.exactLocation.trim() ? activeRoom.building + " · " + session.exactLocation.trim() : roomName(activeRoom);
  const lines = ["IT support report", "Location: " + location, "Issue: " + session.guide.name];
  if (session.guide.assetTag && session.assetTag && validAssetTag()) lines.push("Asset tag: " + session.assetTag.trim());
  const equipment = activeRoom.sample
    ? activeRoom[session.guide.equipment]
    : roomEquipment(activeRoom).map(([, value]) => value).join(" / ");
  lines.push((activeRoom.sample ? "Equipment in example profile: " : "Equipment: ") + equipment,
    "Steps tried:", ...tried.map(step => "- " + step.title));
  if (!tried.length) lines.push("- None recorded");
  if (session.notes.trim()) lines.push("Notes: " + session.notes.trim());
  return lines.join("\n");
}

function validAssetTag() {
  const tag = session.assetTag.trim();
  return tag === "" || /^[0-9]{5,7}$/.test(tag);
}

function refreshReport() {
  document.getElementById("report").value = reportText();
  if (!session.guide.assetTag) return;
  const invalid = !validAssetTag();
  document.getElementById("assetTag").setAttribute("aria-invalid", String(invalid));
  document.getElementById("asset-help").textContent = invalid
    ? "Use 5–7 digits only, or leave the asset tag blank."
    : "Enter the 5–7 digits on the device sticker.";
  for (const button of content.querySelectorAll('[data-action="copy-report"], [data-action="download"]')) {
    button.disabled = invalid;
  }
}

async function copyText(value, fallback, message) {
  try {
    await navigator.clipboard.writeText(value);
    notify(message);
  } catch {
    let target = fallback;
    if (!target) {
      target = document.createElement("textarea");
      target.value = value;
      target.className = "sr";
      document.body.appendChild(target);
    }
    target.select();
    try {
      if (!document.execCommand("copy")) throw new Error("Copy denied");
      notify(message);
    } catch {
      if (fallback) notify("Report selected. Use your device’s Copy command.");
      else window.prompt("Copy this room link", value);
    } finally {
      if (!fallback) target.remove();
    }
  }
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function downloadReport() {
  const url = URL.createObjectURL(new Blob([reportText()], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "roomready-" + activeRoom.id + "-report.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

async function renderInsights(focus) {
  breadcrumb.textContent = "Workspace / Analytics";
  const request = ++dashboardRequest;
  show(`${header("Troubleshooting analytics", "See which guides resolve issues and where support reports are prepared.",
    '<button class="btn" type="button" data-action="refresh">' + icon("refresh") + 'Refresh</button>')}
    <section id="dashboard" aria-live="polite"><p class="inline-status">Loading outcomes…</p></section>`, focus);
  try {
    const response = await fetch("/api/outcomes", { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Analytics unavailable");
    const stats = await response.json();
    if (view === "insights" && request === dashboardRequest) {
      document.getElementById("dashboard").innerHTML = insightMarkup(stats);
    }
  } catch {
    if (view === "insights" && request === dashboardRequest) {
      document.getElementById("dashboard").innerHTML = '<p class="inline-status">Analytics is unavailable. Use Refresh to try again.</p>';
    }
  }
}

const rate = (resolved, total) => total ? Math.round(resolved * 100 / total) : 0;
function insightMarkup(stats) {
  const figures = [
    ["Completed guides", stats.total],
    ["Resolution rate", stats.total ? rate(stats.resolved, stats.total) + "%" : "—"],
    ["Reports prepared", stats.escalated],
    ["Average time", stats.averageSeconds === null ? "—" : stats.averageSeconds + " sec"],
  ];
  return `<div class="stats">${figures.map(([label, value]) => `<div class="stat"><span class="label">${label}</span><strong>${value}</strong></div>`).join("")}</div>
    ${!stats.total ? '<p class="empty">No completed guides yet. Resolve an issue or prepare a report to see activity here.</p>' : ""}
    <div class="insight-grid">
      <section class="panel"><h2>Outcomes by issue</h2>
        ${stats.issues.map(row => {
          const guide = byGuide.get(row.id);
          const total = row.resolved + row.escalated;
          return `<div class="chart-row"><p><strong>${html(guide.name)}</strong><span>${row.resolved} of ${total} resolved</span></p>
            <meter min="0" max="100" value="${rate(row.resolved, total)}" aria-label="${html(guide.name)} resolution rate"></meter></div>`;
        }).join("")}
      </section>
      <section class="panel"><h2>Where reports are prepared</h2>
        ${stats.friction.length ? `<div class="table-wrap"><table><thead><tr><th scope="col">Last step</th><th scope="col">Reports</th></tr></thead>
        <tbody>${stats.friction.map(row => {
          const guide = byGuide.get(row.issue);
          const step = guide?.steps.find(item => item.id === row.step)?.title;
          return `<tr><td>${html((guide?.name ?? row.issue) + " · " + (step ?? "Before any step"))}</td><td>${row.count}</td></tr>`;
        }).join("")}</tbody></table></div>` : "<p>No support reports recorded yet.</p>"}
      </section>
      <section class="panel"><h2>Outcomes by room</h2>
        <div class="table-wrap"><table><thead><tr><th scope="col">Room</th><th scope="col">Resolved</th><th scope="col">Reports</th></tr></thead>
        <tbody>${stats.rooms.map(row => `<tr><td>${html(roomName(byRoom.get(row.id)))}</td><td>${row.resolved}</td><td>${row.escalated}</td></tr>`).join("")}
        </tbody></table></div>
      </section>
    </div>`;
}

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-route]");
  if (link && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    return navigate(link.getAttribute("href"));
  }
  const chip = event.target.closest("[data-building]");
  if (chip) {
    building = chip.dataset.building;
    document.querySelectorAll("[data-building]").forEach(item => item.setAttribute("aria-pressed", String(item === chip)));
    return renderRooms();
  }
  const guide = event.target.closest("[data-guide]");
  if (guide) return startGuide(guide.dataset.guide);
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "room-link") return copyText(new URL(roomURL(activeRoom), location.origin).href, null, "Room link copied.");
  if (action === "refresh") return renderInsights(true);
  if (!session) return;

  switch (action) {
    case "fixed":
      tryStep();
      return finish("resolved", session.guide.steps[session.index].id);
    case "next":
      tryStep();
      if (session.index === session.guide.steps.length - 1) return finish("escalated", session.guide.steps[session.index].id);
      session.index += 1;
      return renderGuide(true);
    case "previous":
      session.index -= 1;
      return renderGuide(true);
    case "report":
      return finish("escalated", [...session.tried].at(-1) ?? "before-guide");
    case "copy-report":
      return copyText(reportText(), document.getElementById("report"), "Support report copied.");
    case "download":
      return downloadReport();
    case "retry":
      session.recordState = "pending";
      return recordOutcome(session);
  }
});

document.addEventListener("input", event => {
  if (event.target.id === "room-search") {
    search = event.target.value;
    renderRooms();
  } else if (session?.outcome && ["notes", "assetTag", "exactLocation"].includes(event.target.id)) {
    session[event.target.id] = event.target.value;
    refreshReport();
  }
});
window.addEventListener("popstate", () => renderRoute(true));
renderRoute();
