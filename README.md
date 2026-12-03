# RoomReady

RoomReady helps users troubleshoot classroom AV, computers, and printers. It includes example profiles for eight campus buildings or areas alongside the original demo rooms. Profiles model the described equipment without claiming verified room numbers or screen counts.

## Run locally on Windows

With Node.js 24 installed, double-click **Start-RoomReady.cmd** or open PowerShell in this folder and run:

```powershell
npm.cmd start
```

Open [RoomReady](http://127.0.0.1:3000). The app uses Node's built-in SQLite library and creates its database at `.roomready/outcomes.sqlite`. There are no packages to install. Use `npm.cmd test` to run project checks.

To use a different port, run `$env:PORT = '3001'` in the same PowerShell session before starting. For a phone on your own Wi-Fi, set `$env:HOST = '0.0.0.0'` before starting and open the computer's LAN address and port on the phone. The default server listens only on your computer.

## Try the complete flow

1. Search for **STEM** or **Library** and open an example profile. **Copy room link** creates a direct link to that profile.
2. Choose an issue. Classroom profiles offer AV and computer guides. Locations with a printer also offer printing help.
3. Choose **That fixed it** to log a resolution. If the issue persists, choose **Still not fixed** on the last step or **Prepare a report now** earlier.
4. For an example profile, fill in the exact room number or area if known. For a computer or printer, add the optional 5–7 digit asset tag from the device sticker. Add notes and copy or download the report for the existing IT support process.
5. Open **Analytics** to see resolutions, reports, average time, and the last step reached before escalation.

The database stores a room, issue, step, outcome, and elapsed time. Exact room details, asset tags, report text, and notes stay in the browser until you copy or download the report. Creating a report records an escalation outcome. Send the report separately through your usual support process.

Update `public/rooms.js` with verified building names, room numbers, printer locations, screen counts, and the exact labels on AV panels. Keep an existing profile’s ID if its outcome history and links should carry over. Existing local data remains in `.roomready` between starts.

## Optional Vercel deployment

The repository contains a Vercel function at `/api/outcomes` and a static frontend in `public/`. The hosted function uses Supabase for analytics so records are shared across function instances. The local environment uses SQLite.

1. Create a Supabase project. Run [database/supabase.sql](database/supabase.sql) in its SQL editor.
2. Import the project into Vercel. Use the **Other** framework preset if asked and select Node.js 24.x. The build configuration serves `public/` and registers the function from `api/`.
3. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` as server environment variables in the deployment environments you use. Use the project's secret key, or its legacy service-role key. Redeploy after adding the variables.
4. On the preview URL, record both a resolution and an escalation, then reload Analytics and verify both remain.

Without the hosted database variables, the guides and local report creation work. The app shows when analytics storage is unavailable. The demo exposes aggregate metrics and allows visitors to log outcomes. Scope access before a real campus pilot, and replace the example profiles with verified room and equipment details.

[Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js) · [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)
