import React, { useState } from "react";
import { cancelPickup, STATUS_LABELS, STATUS_COLORS } from "../../../services/pickupService";
import toast from "react-hot-toast";

const STATUS_STEPS = [
  { key: "PENDING_REVIEW",        label: "Submitted",      icon: "📝" },
  { key: "OFFER_SENT",            label: "Offer Sent",     icon: "💰" },
  { key: "USER_ACCEPTED",         label: "Accepted",       icon: "✅" },
  { key: "ASSIGNED_TO_COLLECTOR", label: "Out for Pickup", icon: "🚛" },
  { key: "PICKED_UP",             label: "Picked Up",      icon: "📦" },
  { key: "COMPLETED",             label: "Done",           icon: "🎉" },
];

const TYPE_ICON = {
  "Plastic":             "♻️",
  "Metal":               "🔩",
  "Paper":               "📄",
  "Electronics - Mobile":"📱",
  "Electronics - Laptop":"💻",
  "E-waste":             "🖥️",
  "Bulk Office Waste":   "🏢",
};

const StatusStepper = ({ status }) => {
  if (status === "REJECTED") {
    return (
      <div className="flex items-center gap-2 mt-3 p-3 bg-rose-50 rounded-xl border border-rose-100">
        <span className="text-rose-500">❌</span>
        <span className="text-sm font-medium text-rose-600">Request Rejected / Cancelled</span>
      </div>
    );
  }
  if (status === "MISMATCH") {
    return (
      <div className="flex items-center gap-2 mt-3 p-3 bg-orange-50 rounded-xl border border-orange-100">
        <span className="text-orange-500">⚠️</span>
        <span className="text-sm font-medium text-orange-600">Mismatch reported — Admin reviewing</span>
      </div>
    );
  }
  const currentIdx = STATUS_STEPS.findIndex((s) => s.key === status);
  return (
    <div className="mt-3 overflow-x-auto pb-1">
      <div className="flex items-center min-w-max">
        {STATUS_STEPS.map((step, i) => {
          const done   = i < currentIdx;
          const active = i === currentIdx;
          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm border-2 transition-all ${
                  done   ? "bg-emerald-500 border-emerald-500 text-white" :
                  active ? "bg-white border-emerald-500 text-emerald-600 shadow-md shadow-emerald-100" :
                           "bg-gray-100 border-gray-200 text-gray-400"
                }`}>
                  {done ? "✓" : step.icon}
                </div>
                <span className={`text-[10px] mt-1 text-center w-14 leading-tight ${
                  active ? "text-emerald-600 font-semibold" :
                  done   ? "text-emerald-500" : "text-gray-400"
                }`}>
                  {step.label}
                </span>
              </div>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`h-0.5 flex-1 mb-4 transition-all ${done ? "bg-emerald-400" : "bg-gray-200"}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const PickupCard = ({ pickup, showStepper = false }) => {
  const [expanded,   setExpanded]   = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const badge     = STATUS_COLORS[pickup.status] || "bg-gray-100 text-gray-600 border-gray-200";
  const label     = STATUS_LABELS[pickup.status] || pickup.status || "Pending";
  const typeIcon  = TYPE_ICON[pickup.type] || "📦";
  const canCancel = pickup.status === "PENDING_REVIEW";

  const handleCancel = async () => {
    if (!window.confirm("Cancel this pickup request?")) return;
    setCancelling(true);
    try {
      await cancelPickup(pickup.id);
      toast.success("Pickup cancelled");
    } catch {
      toast.error("Failed to cancel");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden">
      <div className={`h-1 w-full ${
        pickup.status === "COMPLETED"             ? "bg-gradient-to-r from-emerald-400 to-green-500" :
        pickup.status === "REJECTED"              ? "bg-gradient-to-r from-rose-400 to-rose-500" :
        pickup.status === "PICKED_UP"             ? "bg-gradient-to-r from-lime-400 to-emerald-400" :
        pickup.status === "MISMATCH"              ? "bg-gradient-to-r from-orange-400 to-rose-400" :
        pickup.status === "OFFER_SENT"            ? "bg-gradient-to-r from-blue-400 to-indigo-400" :
        pickup.status === "ASSIGNED_TO_COLLECTOR" ? "bg-gradient-to-r from-indigo-400 to-violet-400" :
        pickup.status === "USER_ACCEPTED"         ? "bg-gradient-to-r from-teal-400 to-cyan-400" :
        "bg-gradient-to-r from-amber-400 to-orange-400"
      }`} />

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{typeIcon}</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{pickup.type || "Pickup Request"}</p>
              <p className="text-xs text-gray-400 font-mono">{pickup.id?.slice(0, 10)}…</p>
            </div>
          </div>
          <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge}`}>
            {label}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-gray-500">
          <div>
            <span className="text-gray-400">Weight</span>
            <p className="font-medium text-gray-700">{pickup.estimatedWeight ? `${pickup.estimatedWeight} kg` : "—"}</p>
          </div>
          <div>
            <span className="text-gray-400">Date</span>
            <p className="font-medium text-gray-700">{pickup.preferredDate || pickup.createdAt?.toDate?.()?.toLocaleDateString() || "—"}</p>
          </div>
          <div>
            <span className="text-gray-400">Amount</span>
            <p className="font-medium text-emerald-600">{pickup.userAmount ? `₹${pickup.userAmount}` : "Pending"}</p>
          </div>
          {pickup.collectorName && (
            <div className="col-span-2 sm:col-span-3">
              <span className="text-gray-400">Collector</span>
              <p className="font-medium text-teal-600">🚛 {pickup.collectorName}</p>
            </div>
          )}
          {pickup.pickupPin && (
            <div>
              <span className="text-gray-400">Pickup PIN</span>
              <p className="font-bold text-indigo-600 tracking-widest">{pickup.pickupPin}</p>
            </div>
          )}
          <div className="col-span-2 sm:col-span-3">
            <span className="text-gray-400">Address</span>
            <p className="font-medium text-gray-700 truncate">{pickup.address || "—"}</p>
          </div>
        </div>

        {(showStepper || expanded) && <StatusStepper status={pickup.status} />}

        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <button onClick={() => setExpanded((v) => !v)}
            className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium transition">
            {expanded ? "Hide Steps" : "Track Status"}
          </button>
          {canCancel && (
            <button onClick={handleCancel} disabled={cancelling}
              className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-medium transition disabled:opacity-50">
              {cancelling ? "Cancelling…" : "Cancel Request"}
            </button>
          )}
          {pickup.description && (
            <span className="text-xs text-gray-400 ml-auto italic truncate max-w-[140px]" title={pickup.description}>
              {pickup.description}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default PickupCard;
