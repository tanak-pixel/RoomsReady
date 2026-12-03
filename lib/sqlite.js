import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openSqlite(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    pragma busy_timeout = 5000;
    pragma journal_mode = WAL;
    create table if not exists outcomes (
      id text primary key,
      room text not null,
      issue text not null,
      step text not null,
      status text not null check (status in ('resolved', 'escalated')),
      seconds integer not null check (seconds between 0 and 86400)
    );
  `);
  const insert = db.prepare(`
    insert into outcomes (id, room, issue, step, status, seconds)
    values (?, ?, ?, ?, ?, ?) on conflict (id) do nothing
  `);
  const summary = db.prepare(`
    select room, issue, step, status, count(*) as count, sum(seconds) as total_seconds
    from outcomes group by room, issue, step, status
  `);
  return {
    record: ({ id, room, issue, step, status, seconds }) => insert.run(id, room, issue, step, status, seconds),
    rows: () => summary.all(),
    close: () => db.close(),
  };
}
