import { request, setToken, clearToken } from "./http.js";
import { normalizeDigits } from "../lib/digits.js";

// شناسه‌ی لیست‌ها از <select> همیشه رشته است: عددی بود عدد می‌شود، خالی بود null
const toId = (v) =>
  v === "" || v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : v;

/** بدنه‌ی ثبت‌نام: بدون تکرار رمز، شناسه‌ها عدد/null، سال ورود عدد */
function buildRegisterPayload(form) {
  const { confirmPassword: _confirm, ...payload } = form;
  for (const key of ["universityId", "fieldId", "orientationId"]) {
    if (key in payload) payload[key] = toId(payload[key]);
  }
  if ("entryYear" in payload) payload.entryYear = Number(payload.entryYear);
  return payload;
}

/** بدنه‌ی ویرایش پروفایل: شناسه‌ی گرایش عدد/null می‌شود */
function buildProfilePayload(data) {
  const payload = { ...data };
  if ("orientationId" in payload) payload.orientationId = toId(payload.orientationId);
  return payload;
}

// ---------------- AUTH ----------------
export const auth = {
  async login({ username, password }) {
    const data = await request("/auth/login", {
      method: "POST",
      body: { username, password },
    });
    setToken(data.token);
    return data; // { token, user: { id, systemRole, username, fullName } }
  },

  async logout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      clearToken();
    }
  },

  async me() {
    return request("/auth/me"); // همان شیء user: { id, systemRole, username, fullName }
  },

  async registerStudent(form) {
    return request("/auth/register/student", {
      method: "POST",
      body: buildRegisterPayload(form),
    });
  },

  async registerProfessor(form) {
    return request("/auth/register/professor", {
      method: "POST",
      body: buildRegisterPayload(form),
    });
  },
};

// ---------------- REFERENCE (Lookups) ----------------
export const reference = {
  async universities() {
    return request("/lookups/universities");
  },
  async fields() {
    return request("/lookups/fields");
  },
  async orientations(fieldId = null) {
    const query = fieldId ? `?fieldId=${encodeURIComponent(fieldId)}` : "";
    return request(`/lookups/orientations${query}`);
  },
};

// ---------------- PROFILE ----------------
export const profile = {
  async get() {
    return request("/profile");
  },
  async update(data) {
    return request("/profile", { method: "PUT", body: buildProfilePayload(data) });
  },
};

// ---------------- NOTIFICATIONS ----------------
export const notifications = {
  async unreadCount() {
    return request("/notifications/unread-count"); // { count: number }
  },
};

// ---------------- EXPERT ----------------
export const expert = {
  async professors(status) {
    return request(`/expert/professors?status=${encodeURIComponent(status)}`);
  },
  async verifyProfessor(id) {
    return request(`/expert/professors/${encodeURIComponent(id)}/verify`, { method: "POST" });
  },
  async addUniversity(name) {
    return request("/expert/universities", {
      method: "POST",
      body: { name },
    });
  },

  async requests({ tab, search = "", page = 1, pageSize = 20 }) {
    const q = new URLSearchParams({ tab, page: String(page), pageSize: String(pageSize) });
    const s = normalizeDigits(search).trim();
    if (s) q.set("search", s);
    return request(`/expert/requests?${q.toString()}`);
  },
  async request(id) {
    return request(`/expert/requests/${encodeURIComponent(id)}`);
  },
  async approveRequest(id) {
    return request(`/expert/requests/${encodeURIComponent(id)}/approve`, { method: "POST" });
  },
  async rejectRequest(id, reason) {
    return request(`/expert/requests/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: { reason },
    });
  },
  async resolveMemberUniversity(id, memberId, payload) {
    return request(
      `/expert/requests/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}/university`,
      { method: "POST", body: payload }
    );
  },
};

// ---------------- DEFENSE REQUESTS (Student) ----------------
export const defenseRequests = {
  async listMine() {
    return request("/defense-requests/my");
  },
  async getById(id) {
    return request(`/defense-requests/${encodeURIComponent(id)}`);
  },
  async create(payload) {
    return request("/defense-requests", { method: "POST", body: payload });
  },
  async update(id, payload) {
    return request(`/defense-requests/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },
  async submit(id) {
    return request(`/defense-requests/${encodeURIComponent(id)}/submit`, {
      method: "POST",
    });
  },
  async cancel(id) {
    return request(`/defense-requests/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
    });
  },
};
// ---------------- LOOKUPS: PROFESSORS ----------------
export const professors = {
  async list() {
    return request("/lookups/professors");
  },
};