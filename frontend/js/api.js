const DEFAULT_API_HOST = window.location.hostname || "localhost";
const BASE = window.__API_BASE__ || `http://${DEFAULT_API_HOST}:3001`;

// ── Token storage ─────────────────────────────────────────
export const getToken = () => sessionStorage.getItem("token");
export const setToken = (t) => sessionStorage.setItem("token", t);
export const clearToken = () => sessionStorage.removeItem("token");
export const isLoggedIn = () => !!getToken();

// ── Base fetch wrapper ────────────────────────────────────
async function api(path, options = {}) {
  const token = getToken();
  const hasBody = options.body !== undefined;
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── Auth ──────────────────────────────────────────────────
export const Auth = {
  register: (email, username, password) =>
    api("/api/auth/register", {
      method: "POST",
      body: { email, username, password },
    }),

  login: (email, password) =>
    api("/api/auth/login", { method: "POST", body: { email, password } }),

  me: () => api("/api/auth/me"),
};

// ── Progress ──────────────────────────────────────────────
export const Progress = {
  get: () => api("/api/progress"),

  completeDay: (day, xpEarned, tasksCompleted, note) =>
    api("/api/progress/day/complete", {
      method: "POST",
      body: { day, xpEarned, tasksCompleted, note },
    }),

  saveDailyNote: (day, note) =>
    api("/api/progress/day/note", {
      method: "POST",
      body: { day, note },
    }),

  toggleTask: (day, taskId, xp, completed) =>
    api("/api/progress/task/toggle", {
      method: "POST",
      body: { day, taskId, xp, completed },
    }),

  completeWeek: (id, xp, undo = false) =>
    api(`/api/progress/week/${id}/complete`, {
      method: "POST",
      body: { xp, undo },
    }),

  shipProject: (id, xp, undo = false) =>
    api(`/api/progress/project/${id}/ship`, {
      method: "POST",
      body: { xp, undo },
    }),

  passCheckpoint: (id, undo = false) =>
    api(`/api/progress/checkpoint/${id}/pass`, {
      method: "POST",
      body: { undo },
    }),
};

// ── Notes ─────────────────────────────────────────────────
export const Notes = {
  getAll: () => api("/api/notes"),

  create: (title, body, tag) =>
    api("/api/notes", { method: "POST", body: { title, body, tag } }),

  update: (id, title, body, tag) =>
    api(`/api/notes/${id}`, { method: "PUT", body: { title, body, tag } }),

  delete: (id) => api(`/api/notes/${id}`, { method: "DELETE" }),
};

// ── Challenges ──────────────────────────────────────────────

export const Challenges = {
  getToday: () => api("/api/challenges/today"),
  complete: (undo = false) =>
    api("/api/challenges/today/complete", { method: "POST", body: { undo } }),
  history: () => api("/api/challenges/history"),
};
