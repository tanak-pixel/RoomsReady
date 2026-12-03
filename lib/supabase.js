// Used from the server only. Never expose the Supabase secret key to the browser.
export function openSupabase(url, key, send = fetch) {
  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password
      || endpoint.pathname !== "/" || endpoint.search || endpoint.hash) {
    throw new Error("SUPABASE_URL must be the HTTPS origin of the Supabase project.");
  }
  const headers = { apikey: key, "Content-Type": "application/json" };
  // Legacy service-role keys are JWTs. New sb_secret_ keys go in apikey only.
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;

  async function post(path, data, extraHeaders = {}) {
    const response = await send(new URL("/rest/v1/" + path, endpoint), {
      method: "POST",
      headers: { ...headers, ...extraHeaders },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Hosted storage returned HTTP " + response.status);
    return response;
  }

  return {
    record: (event) => post("roomready_outcomes?on_conflict=id", event, {
      Prefer: "resolution=ignore-duplicates,return=minimal",
    }),
    rows: async () => (await post("rpc/roomready_summary", {})).json(),
  };
}
