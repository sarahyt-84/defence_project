import { request, downloadFile, setToken, clearToken } from "./http.js";
import { normalizeDigits } from "../lib/digits.js";

// شناسه‌ی لیست‌ها از <select> همیشه رشته است: عددی بود عدد می‌شود، خالی بود null
const toId = (v) =>
  v === "" || v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : v;

/** بدنه‌ی ثبت‌نام: بدون تکرار رمز، شناسه‌ها عدد/null، سال ورود عدد، کدملی خالی حذف می‌شود */
function buildRegisterPayload(form) {
  const { confirmPassword: _confirm, ...payload } = form;
  for (const key of ["universityId", "fieldId", "orientationId"]) {
    if (key in payload) payload[key] = toId(payload[key]);
  }
  if ("entryYear" in payload) payload.entryYear = Number(payload.entryYear);
  if ("nationalCode" in payload && !String(payload.nationalCode ?? "").trim()) {
    delete payload.nationalCode;
  }
  return payload;
}

/** بدنه‌ی ویرایش پروفایل: شناسه‌ها عدد/null و سال ورود عدد می‌شود */
function buildProfilePayload(data) {
  const payload = { ...data };
  for (const key of ["universityId", "fieldId", "orientationId"]) {
    if (key in payload) payload[key] = toId(payload[key]);
  }
  if ("entryYear" in payload && payload.entryYear !== "" && payload.entryYear != null) {
    payload.entryYear = Number(payload.entryYear);
  }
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

  async forgotPassword(email) {
    return request("/auth/forgot-password", {
      method: "POST",
      body: { email },
    });
  },

  async resetPassword({ token, password }) {
    return request("/auth/reset-password", {
      method: "POST",
      body: { token, password },
    });
  },
};

// ---------------- INVITATIONS (Public External Examiner Registration) ----------------
export const invitations = {
  async getByToken(token) {
    return request(`/invitations/${encodeURIComponent(token)}`);
  },
  async register(token, form) {
    return request(`/invitations/${encodeURIComponent(token)}/register`, {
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
  async list({ unreadOnly = false } = {}) {
    const q = unreadOnly ? "?unreadOnly=true" : "";
    return request(`/notifications${q}`);
  },
  async markRead(id) {
    return request(`/notifications/${encodeURIComponent(id)}/read`, {
      method: "POST",
    });
  },
  async markAllRead() {
    return request("/notifications/read-all", { method: "POST" });
  },
};

// ---------------- PROFESSOR (Step 6 & Step 8) ----------------
export const professor = {
  async collaborationRequests() {
    return request("/professor/collaboration-requests");
  },
  async acceptCollaboration(requestId) {
    return request(
      `/professor/collaboration-requests/${encodeURIComponent(requestId)}/accept`,
      { method: "POST" }
    );
  },
  async rejectCollaboration(requestId, reason) {
    return request(
      `/professor/collaboration-requests/${encodeURIComponent(requestId)}/reject`,
      { method: "POST", body: { reason } }
    );
  },
  async theses() {
    return request("/professor/theses");
  },
  async submitFreeTimes(requestId, slots) {
    return request(
      `/professor/theses/${encodeURIComponent(requestId)}/free-times`,
      { method: "POST", body: { slots } }
    );
  },
  async markIncompatible(requestId, reason) {
    return request(
      `/professor/theses/${encodeURIComponent(requestId)}/incompatible`,
      { method: "POST", body: { reason } }
    );
  },
  async calendar() {
    return request("/professor/calendar");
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

  // Step 7: Finalization & defense minutes
  async defenses({ tab = "pending_final" } = {}) {
    return request(`/expert/defenses?tab=${encodeURIComponent(tab)}`);
  },
  async finalizeDefense(id, payload) {
    return request(`/expert/defenses/${encodeURIComponent(id)}/finalize`, {
      method: "POST",
      body: payload,
    });
  },
  async returnSlot(id, reason) {
    return request(`/expert/defenses/${encodeURIComponent(id)}/return-slot`, {
      method: "POST",
      body: { reason },
    });
  },
  async cancelDefense(id, reason) {
    return request(`/expert/defenses/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: { reason },
    });
  },
  async uploadMinutes(id, file) {
    const formData = new FormData();
    formData.append("file", file);
    return request(`/expert/defenses/${encodeURIComponent(id)}/minutes`, {
      method: "POST",
      body: formData,
    });
  },

  // Step 8: External examiner invitations
  async invitations({ status = "all", search = "" } = {}) {
    const q = new URLSearchParams();
    if (status && status !== "all") q.set("status", status);
    const s = normalizeDigits(search).trim();
    if (s) q.set("search", s);
    const qs = q.toString();
    return request(`/expert/invitations${qs ? `?${qs}` : ""}`);
  },
  async resendInvitation(id) {
    return request(`/expert/invitations/${encodeURIComponent(id)}/resend`, {
      method: "POST",
    });
  },
  async revokeInvitation(id) {
    return request(`/expert/invitations/${encodeURIComponent(id)}/revoke`, {
      method: "POST",
    });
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
  // Step 7: Select one of the computed common time slots
  async selectSlot(id, slotId) {
    return request(`/defense-requests/${encodeURIComponent(id)}/select-slot`, {
      method: "POST",
      body: { slotId },
    });
  },
  // Step 8: Confirmed defense sessions
  async myDefenses() {
    return request("/defense-requests/defenses");
  },
};

// ---------------- ADMIN (Step 9) ----------------
export const admin = {
  async users({ role = "", active = "", search = "", page = 1, pageSize = 20 } = {}) {
    const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (role) q.set("role", role);
    if (active !== "") q.set("active", String(active));
    const s = normalizeDigits(search).trim();
    if (s) q.set("search", s);
    return request(`/admin/users?${q.toString()}`);
  },
  async setUserActive(id, isActive) {
    return request(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: "POST",
      body: { isActive },
    });
  },
  async monitoring() {
    return request("/admin/monitoring");
  },
};

// ---------------- LOOKUPS: PROFESSORS ----------------
export const professors = {
  async list() {
    return request("/lookups/professors");
  },
};

// ---------------- FILES (Authenticated Downloads) ----------------
export const files = {
  async downloadMinutes(fileUrl, fallbackName = "minutes.pdf") {
    return downloadFile(fileUrl, { fallbackName });
  },
};