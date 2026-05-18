import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import { getCollectorPickups, verifyPickupPin, reportMismatch, STATUS_LABELS, STATUS_COLORS } from "../../../services/pickupService";
import toast from "react-hot-toast";

const TAB = [
  { id: "route",   label: "Today's Route", icon: "🗺️" },
  { id: "issues",  label: "Issues",        icon: "⚠️" },
  { id: "done",    label: "Done",          icon: "✅" },
];

// ─── Status Badge ─────────────────────────────────────────────────────────────
const Badge = ({ status }) => {
  const label = STATUS_LABELS[status] || status;
  const cls   = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>
      {label}
    </span>
  );
};

// ─── PIN Verify Modal ─────────────────────────────────────────────────────────
const PinModal = ({ pickup, onClose, onVerified }) => {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const pinRefs = [React.useRef(), React.useRef(), React.useRef(), React.useRef()];

  const handleChange = (i, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...pin]; next[i] = val.slice(-1); setPin(next);
    if (val && i < 3) pinRefs[i + 1].current?.focus();
  };

  const handleKey = (i, e) => {
    if (e.key === "Backspace" && !pin[i] && i > 0) pinRefs[i - 1].current?.focus();
  };

  const handleVerify = async () => {
    const code = pin.join("");
    if (code.length < 4) return toast.error("Enter 4-digit PIN");
    setBusy(true);
    try {
      await verifyPickupPin(pickup.id, code, pickup.pickupPin);
      toast.success("PIN verified! Status updated to Picked Up ✅");
      onVerified();
      onClose();
    } catch (err) {
      toast.error(err.message || "PIN mismatch");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-3">
            <span className="text-3xl">🔐</span>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Verify PIN</h3>
          <p className="text-sm text-gray-500 mt-1">Ask the customer for their 4-digit pickup PIN</p>
        </div>

        <div className="mb-2">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 text-center">Customer</p>
          <p className="font-bold text-gray-900 text-center text-lg">{pickup.userName || "—"}</p>
          <p className="text-sm text-gray-400 text-center">{pickup.address}</p>
        </div>

        <div className="flex gap-3 justify-center my-6">
          {pin.map((d, i) => (
            <input
              key={i}
              ref={pinRefs[i]}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              className="w-14 h-16 text-center text-2xl font-bold border-2 border-gray-200 rounded-2xl focus:border-emerald-500 focus:outline-none focus:bg-emerald-50 transition-all"
            />
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={handleVerify}
            disabled={busy || pin.join("").length < 4}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition-all shadow-lg shadow-emerald-200"
          >
            {busy ? "Verifying…" : "Verify PIN ✓"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Mismatch Modal ───────────────────────────────────────────────────────────
const MismatchModal = ({ pickup, onClose, onReported }) => {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const handleReport = async () => {
    if (!note.trim()) return toast.error("Describe the issue");
    setBusy(true);
    try {
      await reportMismatch(pickup.id, note.trim());
      toast.success("Mismatch reported. Admin will review.");
      onReported();
      onClose();
    } catch {
      toast.error("Failed to report");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <div className="text-center mb-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 flex items-center justify-center mx-auto mb-3">
            <span className="text-3xl">⚠️</span>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Report Mismatch</h3>
          <p className="text-sm text-gray-500 mt-1">Describe what's different from the request</p>
        </div>
        <p className="text-sm font-medium text-gray-700 mb-1">{pickup.userName} — {pickup.type}</p>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder='e.g., "Weight is 10kg, not 2kg" or "Item is different model"'
          className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none mb-4"
        />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm">
            Cancel
          </button>
          <button
            onClick={handleReport}
            disabled={busy}
            className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-2xl text-sm disabled:opacity-50"
          >
            {busy ? "Reporting…" : "Report Issue"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Pickup Row Card ──────────────────────────────────────────────────────────
const RouteCard = ({ pickup, onPinOpen, onMismatchOpen }) => {
  const [expanded, setExpanded] = useState(false);

  const typeIcons = {
    "Electronics - Mobile": "📱",
    "Electronics - Laptop": "💻",
    "E-waste": "🖥️",
    "Plastic": "♻️",
    "Metal": "🔩",
  };
  const icon = typeIcons[pickup.type] || "📦";

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center text-xl shrink-0">
              {icon}
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm">{pickup.userName || "Customer"}</p>
              <p className="text-xs text-gray-400">{pickup.type || "E-waste"}</p>
            </div>
          </div>
          <Badge status={pickup.status} />
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-3">
          <div>
            <p className="text-gray-400">📍 Address</p>
            <p className="font-medium text-gray-700 truncate">{pickup.address || "—"}</p>
          </div>
          <div>
            <p className="text-gray-400">⚖️ Weight</p>
            <p className="font-medium text-gray-700">{pickup.estimatedWeight ? `${pickup.estimatedWeight} kg` : "—"}</p>
          </div>
          {pickup.scheduledDate && (
            <div>
              <p className="text-gray-400">📅 Scheduled</p>
              <p className="font-medium text-gray-700">{pickup.scheduledDate} {pickup.scheduledTime && `• ${pickup.scheduledTime}`}</p>
            </div>
          )}
          <div>
            <p className="text-gray-400">📞 Contact</p>
            <p className="font-medium text-gray-700">{pickup.userContact || "—"}</p>
          </div>
        </div>

        {expanded && pickup.description && (
          <div className="mb-3 p-3 bg-gray-50 rounded-xl text-xs text-gray-600">
            <p className="font-semibold mb-0.5">Description</p>
            <p>{pickup.description}</p>
          </div>
        )}

        {pickup.status === "ASSIGNED_TO_COLLECTOR" && (
          <div className="flex gap-2 mt-2">
            <button
              onClick={() => onPinOpen(pickup)}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-all shadow-sm shadow-emerald-200"
            >
              🔐 Verify PIN
            </button>
            <button
              onClick={() => onMismatchOpen(pickup)}
              className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-sm font-semibold rounded-xl border border-rose-200 transition-all"
            >
              ⚠️ Mismatch
            </button>
          </div>
        )}

        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 w-full py-1.5 text-xs text-gray-400 hover:text-gray-600 transition"
        >
          {expanded ? "Show less ↑" : "Show more ↓"}
        </button>
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CollectorDashboard() {
  const { collectorSession, logoutCollector } = useAuth();
  const [pickups,      setPickups]     = useState([]);
  const [loading,      setLoading]     = useState(true);
  const [tab,          setTab]         = useState("route");
  const [pinPickup,    setPinPickup]   = useState(null);
  const [mismatchPickup, setMismatch]  = useState(null);

  useEffect(() => {
    if (!collectorSession?.id) return;
    const unsub = getCollectorPickups(collectorSession.id, (data) => {
      setPickups(data);
      setLoading(false);
    });
    return unsub;
  }, [collectorSession]);

  const toPick  = useMemo(() => pickups.filter((p) => p.status === "ASSIGNED_TO_COLLECTOR"), [pickups]);
  const issues  = useMemo(() => pickups.filter((p) => p.status === "MISMATCH"), [pickups]);
  const done    = useMemo(() => pickups.filter((p) => ["PICKED_UP", "COMPLETED"].includes(p.status)), [pickups]);

  const visible = tab === "route" ? toPick : tab === "issues" ? issues : done;

  const emptyMsg = {
    route:  { icon: "🗺️", text: "No pickups assigned for today.", sub: "Check back later." },
    issues: { icon: "✅", text: "No issues reported.",            sub: "All good!" },
    done:   { icon: "📦", text: "Nothing completed yet.",         sub: "Verify PINs to mark pickups done." },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-green-800 to-teal-800 px-4 pt-6 pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {["♻️","🚛","📦"].map((e,i)=><span key={i} className="absolute text-6xl" style={{left:`${[10,50,80][i]}%`,top:`${[20,60,30][i]}%`,opacity:.15}}>{e}</span>)}
        </div>
        <div className="relative max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl">🚛</div>
              <div>
                <p className="text-emerald-200 text-xs font-medium uppercase tracking-wider">Field Agent</p>
                <p className="text-white font-bold text-lg">{collectorSession?.name || "Collector"}</p>
              </div>
            </div>
            <button
              onClick={logoutCollector}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 transition"
            >
              Logout
            </button>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            {[
              { label: "To Pick",   value: toPick.length, color: "from-emerald-400 to-green-500",   icon: "📦" },
              { label: "Issues",    value: issues.length, color: "from-rose-400 to-red-500",        icon: "⚠️" },
              { label: "Done",      value: done.length,   color: "from-teal-400 to-cyan-500",       icon: "✅" },
            ].map((s) => (
              <div key={s.label} className={`bg-gradient-to-br ${s.color} rounded-2xl p-3 text-white text-center shadow-lg`}>
                <p className="text-2xl mb-1">{s.icon}</p>
                <p className="text-2xl font-extrabold leading-none">{s.value}</p>
                <p className="text-xs font-medium mt-0.5 opacity-80">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 -mt-14 relative z-10 pb-10">
        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg p-1.5 flex gap-1 mb-4 border border-gray-100">
          {TAB.map((t) => {
            const count = t.id === "route" ? toPick.length : t.id === "issues" ? issues.length : done.length;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all relative ${
                  tab === t.id ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {t.icon} {t.label}
                {count > 0 && (
                  <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    tab === t.id ? "bg-white/30 text-white" : "bg-emerald-100 text-emerald-700"
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <svg className="animate-spin h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Loading route…
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-3">{emptyMsg[tab].icon}</p>
            <p className="font-semibold text-gray-700">{emptyMsg[tab].text}</p>
            <p className="text-sm text-gray-400 mt-1">{emptyMsg[tab].sub}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((p) => (
              <RouteCard
                key={p.id}
                pickup={p}
                onPinOpen={setPinPickup}
                onMismatchOpen={setMismatch}
              />
            ))}
          </div>
        )}
      </div>

      {pinPickup && (
        <PinModal
          pickup={pinPickup}
          onClose={() => setPinPickup(null)}
          onVerified={() => setTab("done")}
        />
      )}
      {mismatchPickup && (
        <MismatchModal
          pickup={mismatchPickup}
          onClose={() => setMismatch(null)}
          onReported={() => setTab("issues")}
        />
      )}
    </div>
  );
}
