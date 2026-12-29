import { useState } from "react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { TEAM_ROLE_LABELS } from "../../../lib/constants.js";

const ROLE_LABEL_MAP = {
  ...TEAM_ROLE_LABELS,
  internal_referee: "داور داخلی",
  external_referee: "داور خارجی",
};

const formatRole = (r) => {
  if (!r) return "";
  if (typeof r === "string") return ROLE_LABEL_MAP[r] || r;
  if (r.label) return r.label;
  const code = r.role || r.name || "";
  return ROLE_LABEL_MAP[code] || code;
};

function MemberRow({ member, canFixUniversity, onResolveUniversity, universities }) {
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const [newName, setNewName] = useState(member.universityName || member.universityText || "");
  const [busy, setBusy] = useState(false);

  const roles = Array.isArray(member.roles)
    ? member.roles.map(formatRole).filter(Boolean).join("، ")
    : formatRole(member.roleLabel || member.role);

  const isExternal = member.kind === "external" || Boolean(member.isExternal);
  const isReplaced = Boolean(member.replaced) || member.status === "replaced";
  const resolvedMemberId = member.memberId ?? member.id;

  const resolve = async (payload) => {
    if (busy || !onResolveUniversity || resolvedMemberId == null) return;
    setBusy(true);
    try {
      await onResolveUniversity(resolvedMemberId, payload);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`rounded-lg border border-slate-200 p-3 ${isReplaced ? "opacity-50" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className={`font-semibold text-slate-800 ${isReplaced ? "line-through" : ""}`}>
            {member.name || member.fullName || member.professorName || member.professorId || "—"}
          </p>
          <p className="text-xs text-slate-500">{roles || "—"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {member.isNew && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700 ring-1 ring-inset ring-brand-600/20">جدید</span>}
          {member.status && <StatusBadge type="member" value={member.status} />}
        </div>
      </div>

      {!isExternal && member.isVerified === false && (
        <p className="mt-2 text-xs text-amber-700">
          هویت تأییدنشده —{" "}
          <Link to="/expert/verification" className="underline">رفتن به احراز هویت</Link>
        </p>
      )}

      {isExternal && (
        <div className="mt-2 space-y-1 text-xs text-slate-600">
          {member.email && <p dir="ltr">{member.email}</p>}
          <p>
            دانشگاه: {member.universityName || member.universityText || "—"}
          </p>

          {member.universityResolved === false && (
            <div className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2">
              <p className="text-red-700">دانشگاه در فهرست نیست</p>
              {canFixUniversity && onResolveUniversity && (
                <div className="mt-2 space-y-2">
                  <div className="flex gap-2">
                    <select
                      value={selectedUniversity}
                      onChange={(e) => setSelectedUniversity(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="">انتخاب دانشگاه</option>
                      {universities.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedUniversity || busy}
                      onClick={() => resolve({ universityId: Number(selectedUniversity) })}
                      className="rounded-lg bg-brand-600 px-2 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      انتخاب
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="نام دانشگاه جدید"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!newName.trim() || busy}
                      onClick={() => resolve({ newName: newName.trim() })}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold disabled:opacity-50"
                    >
                      افزودن «{newName.trim() || member.universityName || member.universityText || "دانشگاه"}»
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function TeamList({ team = [], canFixUniversity = false, onResolveUniversity, universities = [] }) {
  if (team.length === 0) return <p className="text-sm text-slate-500">عضوی ثبت نشده است.</p>;
  return (
    <ul className="space-y-2">
      {team.map((m, idx) => (
        <MemberRow
          key={m.memberId ?? m.id ?? m.professorId ?? m.email ?? idx}
          member={m}
          canFixUniversity={canFixUniversity}
          onResolveUniversity={onResolveUniversity}
          universities={universities}
        />
      ))}
    </ul>
  );
}