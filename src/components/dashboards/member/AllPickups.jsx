import React, { useEffect, useMemo, useState } from "react";
import { getAllPickups, updatePickupStatus, assignPickupToMember } from "../../../services/pickupService";
import { db } from "../../../firebase/config";
import { collection, getDocs } from "firebase/firestore";
import toast from "react-hot-toast";

// ─── Status Flow ──────────────────────────────────────────────────────────────
// Defines what buttons appear for each current status
const STATUS_FLOW = {
  PENDING:            ["ACCEPTED_BY_CENTER", "REJECTED"],
  ACCEPTED_BY_CENTER: ["ASSIGNED_TO_MEMBER", "REJECTED"],
  ASSIGNED_TO_MEMBER: ["IN_PROGRESS",        "REJECTED"],
  IN_PROGRESS:        ["COMPLETED",          "REJECTED"],
  COMPLETED:          [],
  REJECTED:           [],
};

const ACTION_LABELS = {
  ACCEPTED_BY_CENTER: "✅ Accept",
  ASSIGNED_TO_MEMBER: "👷 Assign to Member",
  IN_PROGRESS:        "🔄 Mark In Progress",
  COMPLETED:          "🎉 Mark Completed",
  REJECTED:           "❌ Reject",
};

const ACTION_STYLES = {
  ACCEPTED_BY_CENTER: "bg-sky-600 hover:bg-sky-700 text-white",
  ASSIGNED_TO_MEMBER: "bg-violet-600 hover:bg-violet-700 text-white",
  IN_PROGRESS:        "bg-indigo-600 hover:bg-indigo-700 text-white",
  COMPLETED:          "bg-emerald-600 hover:bg-emerald-700 text-white",
  REJECTED:           "bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200",
};

const STATUS_BADGE = {
  PENDING:            "bg-amber-100 text-amber-700 border border-amber-200",
  ACCEPTED_BY_CENTER: "bg-sky-100 text-sky-700 border border-sky-200",
  ASSIGNED_TO_MEMBER: "bg-violet-100 text-violet-700 border border-violet-200",
  IN_PROGRESS:        "bg-indigo-100 text-indigo-700 border border-indigo-200",
  COMPLETED:          "bg-emerald-100 text-emerald-700 border border-emerald-200",
  REJECTED:           "bg-rose-100 text-rose-700 border border-rose-200",
};

const FILTERS = [
  { id: "all",        label: "All",         icon: "📋", statuses: [] },
  { id: "pending",    label: "Pending",     icon: "⏳", statuses: ["PENDING"] },
  { id: "accepted",   label: "Accepted",    icon: "✅", statuses: ["ACCEPTED_BY_CENTER"] },
  { id: "assigned",   label: "Assigned",    icon: "👷", statuses: ["ASSIGNED_TO_MEMBER"] },
  { id: "inprogress", label: "In Progress", icon: "🔄", statuses: ["IN_PROGRESS"] },
  { id: "completed",  label: "Completed",   icon: "", statuses: ["COMPLETED"] },
  { id: "rejected",   label: "Rejected",    icon: "", statuses: ["REJECTED"] },
];

const fmtStatus = (s) => {
  if (!s) return "Unknown";
  if (s === "ACCEPTED_BY_CENTER") return "Accepted by Center";
  if (s === "ASSIGNED_TO_MEMBER") return "Assigned to Member";
  if (s === "IN_PROGRESS")        return "In Progress";
  return s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
};

// ─── Assign Member Modal ──────────────────────────────────────────────────────
const AssignMemberModal = ({ pickup, members, onAssign, onClose }) => {
  const [selected, setSelected] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-4 border border-emerald-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Assign Member</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <p className="text-xs text-gray-400 mb-4 font-mono break-all">{pickup.id}</p>
        {members.length === 0 ? (
          <p className="text-sm text-rose-500 py-3">No members found. Add members first.</p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto mb-4">
            {members.map((m) => (
              <label key={m.id}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  selected === m.id ? "border-violet-400 bg-violet-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <input type="radio" name="member" value={m.id}
                  checked={selected === m.id} onChange={() => setSelected(m.id)}
                  className="accent-violet-600"
                />
                <div>
                  <p className="font-medium text-sm">{m.name || "Unnamed"}</p>
                  <p className="text-xs text-gray-400">{m.phone || m.email || m.id}</p>
                </div>
              </label>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button disabled={!selected} onClick={() => onAssign(selected)}
            className="flex-1 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium disabled:opacity-40">
            Assign
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Detail Modal ─────────────────────────────────────────────────────────────
const DetailModal = ({ pickup, onClose }) => {
  const badge = STATUS_BADGE[pickup.status] || "bg-gray-100 text-gray-700 border border-gray-200";
  const rows = [
    ["Pickup ID",      pickup.id],
    ["User",           pickup.userName],
    ["Contact",        pickup.userContact],
    ["Category",       pickup.category],
    ["Type",           pickup.type],
    ["Weight",         pickup.estimatedWeight != null ? `${pickup.estimatedWeight} kg` : null],
    ["Area",           pickup.area],
    ["Address",        pickup.address],
    ["Description",    pickup.description],
    ["Preferred Date", pickup.preferredDate],
    ["Preferred Time", pickup.preferredTime],
    ["Scheduled Date", pickup.scheduledDate],
    ["Base Amount",    pickup.baseAmount ? `₹${pickup.baseAmount}` : null],
    ["User Amount",    pickup.userAmount  ? `₹${pickup.userAmount}` : null],
    ["Member Margin",  pickup.memberMargin ? `₹${pickup.memberMargin}` : null],
    ["Assigned Member",pickup.assignedMemberName],
    ["Pickup PIN",     pickup.pickupPin],
    ["Center ID",      pickup.centerId],
    ["Created",        pickup.createdAt?.toDate?.()?.toLocaleString()],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg mx-4 border border-emerald-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Pickup Details</h3>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badge}`}>{fmtStatus(pickup.status)}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {rows.map(([label, value]) =>
            value ? (
              <div key={label} className={label === "Address" || label === "Pickup ID" || label === "Description" ? "sm:col-span-2" : ""}>
                <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                <p className="font-medium text-gray-800 break-all">{value}</p>
              </div>
            ) : null
          )}
        </div>
        <button onClick={onClose}
          className="mt-5 w-full px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-sm font-medium">
          Close
        </button>
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
const AllPickups = () => {
  const [pickups,      setPickups]      = useState([]);
  const [filter,       setFilter]       = useState("all");
  const [members,      setMembers]      = useState([]);
  const [detailPickup, setDetailPickup] = useState(null);
  const [assignPickup, setAssignPickup] = useState(null);
  const [updatingId,   setUpdatingId]   = useState(null);
  const [loading,      setLoading]      = useState(true);

  // Real-time pickups (normalised inside service)
  useEffect(() => {
    const unsub = getAllPickups((data) => { setPickups(data); setLoading(false); });
    return unsub;
  }, []);

  // Load members once
  useEffect(() => {
    getDocs(collection(db, "users")).then((snap) => {
      setMembers(
        snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.role === "member")
      );
    });
  }, []);

  const counts = useMemo(() =>
    FILTERS.reduce((acc, f) => {
      acc[f.id] = f.statuses.length === 0
        ? pickups.length
        : pickups.filter((p) => f.statuses.includes(p.status)).length;
      return acc;
    }, {}),
  [pickups]);

  const visible = useMemo(() => {
    const f = FILTERS.find((f) => f.id === filter);
    if (!f || f.statuses.length === 0) return pickups;
    return pickups.filter((p) => f.statuses.includes(p.status));
  }, [pickups, filter]);

  const handleAction = async (pickup, nextStatus) => {
    if (nextStatus === "ASSIGNED_TO_MEMBER") {
      setAssignPickup(pickup);
      return;
    }
    setUpdatingId(pickup.id);
    try {
      await updatePickupStatus(pickup.id, nextStatus);
      toast.success(`Status → ${fmtStatus(nextStatus)}`);
    } catch {
      toast.error("Update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssign = async (memberId) => {
    if (!assignPickup) return;
    const member = members.find((m) => m.id === memberId);
    setUpdatingId(assignPickup.id);
    try {
      await assignPickupToMember(assignPickup.id, memberId, member?.name || memberId);
      toast.success(`Assigned to ${member?.name || "member"}`);
      setAssignPickup(null);
    } catch {
      toast.error("Assignment failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const renderCard = (pickup) => {
    const badge       = STATUS_BADGE[pickup.status] || "bg-gray-100 text-gray-700 border border-gray-200";
    const nextActions = STATUS_FLOW[pickup.status]  || [];
    const busy        = updatingId === pickup.id;

    return (
      <div key={pickup.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:justify-between">

          {/* ── Info ── */}
          <div className="flex-1 min-w-0">
            {/* Header row */}
            <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">Pickup ID</p>
                <p className="font-mono text-xs text-gray-600 break-all">{pickup.id}</p>
              </div>
              <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge}`}>
                {fmtStatus(pickup.status)}
              </span>
            </div>

            {/* Details grid — shows ALL fields present in either Android or Web format */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 text-xs">
              {[
                ["User",      pickup.userName   || "—"],
                ["Contact",   pickup.userContact || "—"],
                ["Category",  pickup.category   || "—"],
                ["Type",      pickup.type        || "—"],
                ["Weight",    pickup.estimatedWeight != null ? `${pickup.estimatedWeight} kg` : "—"],
                ["Amount",    pickup.userAmount  ? `₹${pickup.userAmount}` : "Pending"],
                ["Base Amt",  pickup.baseAmount  ? `₹${pickup.baseAmount}` : "—"],
                ["Date",      pickup.preferredDate || pickup.scheduledDate || "—"],
                ["Time",      pickup.preferredTime || "—"],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className="text-gray-400">{label}</p>
                  <p className="font-medium text-gray-700 truncate">{val}</p>
                </div>
              ))}

              {/* Area + Address span full width */}
              {pickup.area && (
                <div className="col-span-2">
                  <p className="text-gray-400">Area</p>
                  <p className="font-medium text-gray-700">{pickup.area}</p>
                </div>
              )}
              <div className="col-span-2 sm:col-span-3 xl:col-span-4">
                <p className="text-gray-400">Address</p>
                <p className="font-medium text-gray-700">{pickup.address || "—"}</p>
              </div>

              {/* Assignment info — shown when set */}
              {pickup.assignedMemberName && (
                <div className="col-span-2 sm:col-span-3 xl:col-span-4">
                  <p className="text-gray-400">Assigned Member</p>
                  <p className="font-medium text-violet-600">👷 {pickup.assignedMemberName}</p>
                </div>
              )}
              {pickup.pickupPin && (
                <div>
                  <p className="text-gray-400">Pickup PIN</p>
                  <p className="font-bold text-indigo-600 tracking-widest text-sm">{pickup.pickupPin}</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Actions ── */}
          <div className="flex flex-col gap-2 w-full lg:w-48 shrink-0">
            <button
              onClick={() => setDetailPickup(pickup)}
              className="w-full px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium transition"
            >
              View Details
            </button>

            {nextActions.length > 0 ? (
              nextActions.map((ns) => (
                <button key={ns} disabled={busy}
                  onClick={() => handleAction(pickup, ns)}
                  className={`w-full px-4 py-2 rounded-xl text-sm font-medium transition disabled:opacity-50 ${ACTION_STYLES[ns]}`}
                >
                  {busy ? "Updating…" : ACTION_LABELS[ns]}
                </button>
              ))
            ) : (
              <p className="text-xs text-center text-gray-400 py-1">No further actions</p>
            )}
          </div>

        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-600 via-green-600 to-lime-600 p-6 text-white shadow-lg">
        <h1 className="text-2xl sm:text-3xl font-bold">Pickup Requests</h1>
        <p className="text-sm text-emerald-100 mt-1">
          Manage all pickup requests — accept, assign, track progress and complete.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`rounded-xl border px-3 py-3 text-left transition ${
                active
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-gray-600 border-gray-100 hover:bg-emerald-50"
              }`}
            >
              <p className="text-[10px] uppercase tracking-wide opacity-70">{f.icon} {f.label}</p>
              <p className="text-xl font-bold mt-1">{counts[f.id] || 0}</p>
            </button>
          );
        })}
      </div>

      {/* List */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="flex items-center gap-3 py-12 justify-center text-gray-400">
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Loading pickups…
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">📭</p>
            <p>No pickups in this category.</p>
          </div>
        ) : (
          visible.map(renderCard)
        )}
      </div>

      {/* Modals */}
      {detailPickup && <DetailModal pickup={detailPickup} onClose={() => setDetailPickup(null)} />}
      {assignPickup && (
        <AssignMemberModal
          pickup={assignPickup}
          members={members}
          onAssign={handleAssign}
          onClose={() => setAssignPickup(null)}
        />
      )}
    </div>
  );
};

export default AllPickups;