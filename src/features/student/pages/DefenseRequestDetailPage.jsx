import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { defenseRequests } from "../../../services/api.js";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { toJalaliFa } from "../../../lib/jalali.js";
import { useToast } from "../../../components/layout/ToastProvider.jsx";

const STATUS_LABELS = {
  Draft: "پیش‌نویس",
  Submitted: "ارسال‌شده",
  UnderReview: "در حال بررسی",
  NeedsRevision: "نیازمند اصلاح",
  Approved: "تأییدشده",
  Rejected: "ردشده",
  Scheduled: "زمان‌بندی‌شده",
  Completed: "برگزارشده",
  Cancelled: "لغوشده",
};

export function DefenseRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    defenseRequests
      .getById(id)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      await defenseRequests.cancel(id);
      success("درخواست لغو شد.");
      navigate("/student/requests");
    } catch (err) {
      toastError(err.message);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return null;

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-800">
          جزئیات درخواست
        </h1>
        <Link
          to="/student/requests"
          className="text-sm text-brand-600 hover:underline"
        >
          بازگشت به لیست
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <p>
          <span className="font-semibold">عنوان:</span> {data.title}
        </p>
        <p>
          <span className="font-semibold">کد پایان‌نامه:</span>{" "}
          {data.thesisCode || "—"}
        </p>
        <p>
          <span className="font-semibold">وضعیت:</span>{" "}
          {STATUS_LABELS[data.status] || data.status}
        </p>
        <p>
          <span className="font-semibold">تاریخ ثبت:</span>{" "}
          {toJalaliFa(data.createdAt, "yyyy/MM/dd") || "—"}
        </p>
        {data.abstract && (
          <p>
            <span className="font-semibold">چکیده:</span> {data.abstract}
          </p>
        )}
        {data.rejectionReason && (
          <p className="text-red-600">
            <span className="font-semibold">دلیل رد:</span>{" "}
            {data.rejectionReason}
          </p>
        )}
        {data.revisionNote && (
          <p className="text-orange-600">
            <span className="font-semibold">یادداشت اصلاح:</span>{" "}
            {data.revisionNote}
          </p>
        )}
      </div>

      {Array.isArray(data.team) && data.team.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-bold text-slate-800">تیم علمی</h2>
          <ul className="space-y-2 text-sm">
            {data.team.map((m, i) => (
              <li key={i} className="flex justify-between">
                <span>
                  {m.roleLabel || m.role}: {m.professorName || m.professorId}
                </span>
                <span className="text-slate-500">
                  {m.statusLabel || m.status || "—"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-2">
        {data.status === "NeedsRevision" && (
          <Link
            to={`/student/requests/${id}/edit`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            اصلاح و ارسال مجدد
          </Link>
        )}
        {["Submitted", "NeedsRevision"].includes(data.status) && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={cancelling}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {cancelling ? "در حال لغو..." : "لغو درخواست"}
          </button>
        )}
      </div>
    </div>
  );
}
