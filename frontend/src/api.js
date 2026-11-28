export const API = "http://localhost:5000";

// Every request sends the login cookie. A 401 means the session ended.
export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, { credentials: "include", ...options });
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    window.dispatchEvent(new Event("auth-expired"));
  }
  return res;
}