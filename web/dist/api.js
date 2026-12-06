async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      signal: options.signal ?? AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error(
      "Cannot reach EmoTrack. Check that the local backend is running, then try again.",
    );
  }
  if (!response.ok) {
    if (path === "/detect-emotion")
      throw new Error(
        "Expression analysis is unavailable. Check the backend’s AWS configuration, then try again.",
      );
    throw new Error(
      `The request could not be completed (${response.status}). Please try again.`,
    );
  }
  try {
    return await response.json();
  } catch {
    throw new Error(
      "Live data needs the EmoTrack backend. Open this website at /app/ on your local backend.",
    );
  }
}
export const api = {
  async records() {
    const result = await request("/emotions/export?format=json");
    return result.data;
  },
  async detect(blob, signal) {
    const form = new FormData();
    form.append("file", blob, "frame.jpg");
    return request("/detect-emotion", { method: "POST", body: form, signal });
  },
  async save(record) {
    return request("/emotions/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emotions: [record] }),
    });
  },
  async clear() {
    return request("/emotions/clear?confirm=true", { method: "DELETE" });
  },
};
