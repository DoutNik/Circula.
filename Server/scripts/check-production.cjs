// Read-only smoke check, suitable for an external monitor. Does not send secrets.
const base = process.env.API_URL || "https://circula-api-bmbv.onrender.com";
(async () => {
  for (const path of ["/health", "/ready", "/posts"]) {
    const start = Date.now();
    try {
      const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) });
      const data = await response.json();
      const valid = response.status === 200 && (path === "/posts" ? Array.isArray(data) : path === "/ready" ? data.status === "ready" : data.status === "ok");
      console.log(JSON.stringify({ path, status: response.status, ms: Date.now() - start, valid, ...(path === "/health" ? { revision: data.revision || null } : {}) }));
      if (!valid) process.exitCode = 1;
    } catch (error) {
      console.log(JSON.stringify({ path, ms: Date.now() - start, error: error.name })); process.exitCode = 1;
    }
  }
})();
