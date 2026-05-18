import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import { getUserPickups, STATUS_LABELS, STATUS_COLORS } from "../../../services/pickupService";
import { cancelPickup } from "../../../services/pickupService";
import toast from "react-hot-toast";

const FILTER_TABS = [
  { id: "all",       label: "All",        statuses: [] },
  { id: "pending",   label: "Pending",    statuses: ["PENDING_REVIEW", "OFFER_SENT"] },
  { id: "active",    statuses: ["USER_ACCEPTED", "ASSIGNED_TO_MEMBER", "ASSIGNED_TO_COLLECTOR", "ACCEPTED_BY_CENTER", "IN_PROGRESS", "PICKED_UP", "MISMATCH"],
                     label: "Active" },
  { id: "completed", label: "Completed",  statuses: ["COMPLETED"] },
  { id: "rejected",  label: "Cancelled",  statuses: ["REJECTED"] },
];

const STATUS_STEPS = [
  { key: "PENDING_REVIEW",        label: "Submitted",    icon: "📝" },
  { key: "OFFER_SENT",            label: "Offer Sent",   icon: "💰" },
  { key: "USER_ACCEPTED",         label: "Accepted",     icon: "✅" },
  { key: "ASSIGNED_TO_COLLECTOR", label: "Out for Pickup", icon: "🚛" },
  { key: "PICKED_UP",             label: "Picked Up",    icon: "📦" },
  { key: "COMPLETED",             label: "Done",         icon: "🎉" },
];

const TYPE_ICONS = {
  "Electronics - Mobile": "📱",
  "Electronics - Laptop": "💻",
  "E-waste":              "🖥️",
  "Plastic":              "♻️",
  "Metal":                "🔩",
  "Paper":                "📄",
  "Bulk Office Waste":    "🏢",
};

const Badge = ({ status }) => {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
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
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border-2 transition-all ${
                  done   ? "bg-emerald-500 border-emerald-500 text-white" :
                  active ? "bg-white border-emerald-500 text-emerald-600 shadow-md" :
                           "bg-gray-100 border-gray-200 text-gray-400"
                }`}>
                  {done ? "✓" : step.icon}
                </div>
                <span className={`text-[9px] mt-1 w-12 text-center leading-tight ${
                  active ? "text-emerald-600 font-bold" : done ? "text-emerald-400" : "text-gray-400"
                }`}>{step.label}</span>
              </div>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`h-0.5 w-6 mb-4 ${done ? "bg-emerald-400" : "bg-gray-200"}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const PickupItem = ({ pickup }) => {
  const [expanded,   setExpanded]   = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const canCancel = pickup.status === "PENDING_REVIEW";

  const handleCancel = async () => {
    if (!window.confirm("Cancel this pickup request?")) return;
    setCancelling(true);
    try {
      await cancelPickup(pickup.id);
      toast.success("Pickup cancelled.");
    } catch {
      toast.error("Failed to cancel.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden">
      <div className={`h-1 w-full ${
        pickup.status === "COMPLETED" ? "bg-gradient-to-r from-emerald-400 to-green-500" :
        pickup.status === "REJECTED"  ? "bg-gradient-to-r from-rose-400 to-red-500" :
        pickup.status === "MISMATCH"  ? "bg-gradient-to-r from-orange-400 to-rose-400" :
        pickup.status === "PICKED_UP" ? "bg-gradient-to-r from-lime-400 to-emerald-400" :
        pickup.status === "OFFER_SENT" ? "bg-gradient-to-r from-blue-400 to-indigo-400" :
        "bg-gradient-to-r from-emerald-300 to-teal-400"
      }`} />

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{TYPE_ICONS[pickup.type] || "📦"}</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{pickup.type || "Pickup Request"}</p>
              <p className="text-xs text-gray-400 font-mono">{pickup.id?.slice(0, 10)}…</p>
            </div>
          </div>
          <Badge status={pickup.status} />
        </div>

        {pickup.imageUrl && (
          <img src={pickup.imageUrl} alt="item" className="w-full h-28 object-cover rounded-xl mb-3" />
        )}

        <div className="grid grid-cols-3 gap-2 text-xs mb-3">
          <div>
            <p className="text-gray-400">Weight</p>
            <p className="font-semibold text-gray-700">{pickup.estimatedWeight ? `${pickup.estimatedWeight} kg` : "—"}</p>
          </div>
          <div>
            <p className="text-gray-400">Date</p>
            <p className="font-semibold text-gray-700">{pickup.preferredDate || "—"}</p>
          </div>
          <div>
            <p className="text-gray-400">Offer</p>
            <p className="font-semibold text-emerald-600">{pickup.userAmount ? `₹${pickup.userAmount}` : "Pending"}</p>
          </div>
        </div>

        {pickup.pickupPin && pickup.status !== "COMPLETED" && pickup.status !== "REJECTED" && (
          <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 mb-3">
            <span className="text-xs text-indigo-500 font-medium">🔐 Your Pickup PIN</span>
            <span className="font-extrabold text-indigo-700 tracking-widest text-lg">{pickup.pickupPin}</span>
          </div>
        )}

        {pickup.collectorName && (
          <div className="flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2 mb-3 text-xs">
            <span className="text-lg">🚛</span>
            <div>
              <p className="font-semibold text-teal-700">{pickup.collectorName}</p>
              {pickup.scheduledDate && <p className="text-teal-500">{pickup.scheduledDate} {pickup.scheduledTime}</p>}
            </div>
          </div>
        )}

        {pickup.description && expanded && (
          <div className="bg-gray-50 rounded-xl p-3 mb-3 text-xs text-gray-600">
            <p className="font-semibold mb-0.5">Description</p>
            <p>{pickup.description}</p>
          </div>
        )}

        {expanded && <StatusStepper status={pickup.status} />}

        <div className="flex items-center gap-2 mt-2">
          <button onClick={() => setExpanded((v) => !v)}
            className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-600 font-medium transition">
            {expanded ? "Hide ↑" : "Track Status →"}
          </button>
          {canCancel && (
            <button onClick={handleCancel} disabled={cancelling}
              className="text-xs px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-medium border border-rose-200 transition disabled:opacity-50">
              {cancelling ? "…" : "Cancel"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Spinner = () => (
  <div className="flex items-center justify-center gap-3 py-12 text-gray-400">
    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
    Loading pickups…
  </div>
);

const MyPickups = () => {
  const { currentUser } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [filter,  setFilter]  = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUserPickups(currentUser.uid, (data) => {
      setPickups(data);
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const countsByTab = useMemo(() =>
    FILTER_TABS.reduce((acc, tab) => {
      acc[tab.id] = tab.statuses.length === 0
        ? pickups.length
        : pickups.filter((p) => tab.statuses.includes(p.status)).length;
      return acc;
    }, {}),
  [pickups]);

  const filtered = useMemo(() => {
    const tab = FILTER_TABS.find((t) => t.id === filter);
    if (!tab || tab.statuses.length === 0) return pickups;
    return pickups.filter((p) => tab.statuses.includes(p.status));
  }, [pickups, filter]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button key={tab.id} onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition border ${
                active
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-emerald-50"
              }`}>
              {tab.label}
              <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                active ? "bg-white/30 text-white" : "bg-gray-100 text-gray-500"
              }`}>
                {countsByTab[tab.id] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-2">📭</p>
          <p className="font-medium">No pickups found here.</p>
          <p className="text-sm mt-1">Create a new pickup request to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <PickupItem key={p.id} pickup={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyPickups;
