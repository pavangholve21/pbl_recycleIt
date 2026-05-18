import React, { useEffect, useState, useMemo, useRef } from "react";
import { db, auth } from "../../../firebase/config";
import { collection, query, where, onSnapshot, orderBy, doc, getDoc } from "firebase/firestore";
import { useAuth } from "../../../context/AuthContext";
import { normalizePickup, updatePickupStatus, STATUS_LABELS, STATUS_COLORS } from "../../../services/pickupService";
import {
  subscribeToCenterBulkSales, submitCenterOffer, rejectCenterBulkSale,
} from "../../../services/warehouseService";
import toast from "react-hot-toast";

const Badge = ({ status }) => {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>{STATUS_LABELS[status] || status}</span>;
};

const TABS = [
  { id: "inventory", label: "Inventory Feed",    icon: "📦" },
  { id: "active",    label: "Active",             icon: "🔄" },
  { id: "warehouse", label: "Warehouse Supply",   icon: "🏭" },
  { id: "all",       label: "All Pickups",        icon: "📋" },
];

// ─── Submit Offer Modal (center accepts + sets price) ─────────────────────────
// Mirrors BulkSaleDetailActivity.submitOffer()
const SubmitOfferModal = ({ sale, centerId, onClose }) => {
  const [amount, setAmount] = useState("");
  const [busy,   setBusy]   = useState(false);

  const wasteItems = Object.entries(sale.wasteWeights || {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast.error("Enter a valid offer amount");
    setBusy(true);
    try {
      await submitCenterOffer(sale.id, centerId, amt, sale.memberId);
      toast.success("Offer submitted successfully!");
      onClose();
    } catch (err) { console.error(err); toast.error("Failed to submit offer"); }
    finally { setBusy(false); }
  };

  const inp = "w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-300 bg-gray-50 focus:bg-white transition";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-teal-100 flex items-center justify-center text-xl">💰</div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Submit Offer</h3>
            <p className="text-xs text-gray-400">from {sale.memberName || "Member"}</p>
          </div>
        </div>

        <div className="bg-teal-50 border border-teal-100 rounded-2xl p-3 mb-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Waste Details</p>
          {wasteItems.map(([type, weight]) => (
            <div key={type} className="flex justify-between text-sm">
              <span className="text-gray-600">{type}</span>
              <span className="font-bold text-teal-700">{weight} kg</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Your Offer Amount (₹) *</label>
            <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 5000" min="1" required className={inp} />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={busy}
              className="flex-1 py-3 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition">
              {busy ? "Submitting…" : "Submit Offer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Bulk Requests View (center sees requests sent specifically to them) ────────
// Mirrors BulkSaleActivity (center side) + BulkSaleDetailActivity
const BulkRequestsView = ({ centerId, centerName }) => {
  const [sales,      setSales]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [offerSale,  setOfferSale]  = useState(null);
  const [rejectBusy, setRejectBusy] = useState("");

  useEffect(() => {
    if (!centerId) return;
    const unsub = subscribeToCenterBulkSales(centerId, (data) => {
      setSales(data); setLoading(false);
    });
    return unsub;
  }, [centerId]);

  const handleReject = async (sale) => {
    setRejectBusy(sale.id);
    try {
      await rejectCenterBulkSale(sale.id, centerId);
      toast.success("Request rejected");
    } catch { toast.error("Failed"); }
    finally { setRejectBusy(""); }
  };

  const myStatusColor = {
    PENDING:         "bg-amber-100 text-amber-700 border-amber-200",
    ACCEPTED:        "bg-teal-100 text-teal-700 border-teal-200",
    REJECTED:        "bg-rose-100 text-rose-500 border-rose-200",
    MEMBER_REJECTED: "bg-gray-100 text-gray-500 border-gray-200",
  };

  const pending   = sales.filter((s) => (s.centerStatuses?.[centerId] || "PENDING") === "PENDING" && s.status === "SENT").length;
  const responded = sales.filter((s) => (s.centerStatuses?.[centerId]) === "ACCEPTED").length;
  const won       = sales.filter((s) => s.finalCenterId === centerId).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-bold text-gray-900 text-lg">Bulk Sale Requests</p>
          <p className="text-sm text-gray-400">Members have sent these bulk waste requests to your center</p>
        </div>
        <div className="flex items-center gap-2 text-xs flex-wrap justify-end">
          {pending > 0   && <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full font-semibold">{pending} Pending</span>}
          {responded > 0 && <span className="px-2.5 py-1 bg-teal-100 text-teal-700 rounded-full font-semibold">{responded} Offered</span>}
          {won > 0       && <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full font-semibold">🏆 {won} Won</span>}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading requests…
        </div>
      ) : sales.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
          <p className="text-5xl mb-3">📦</p>
          <p className="font-semibold text-gray-600">No bulk requests yet</p>
          <p className="text-sm text-gray-400 mt-1">Members will send bulk waste requests to your center here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sales.map((sale) => {
            const myStatus    = sale.centerStatuses?.[centerId] || "PENDING";
            const wasteItems  = Object.entries(sale.wasteWeights || {});
            const isFinalWin  = sale.finalCenterId === centerId;
            const myOffer     = sale.centerOffers?.[centerId];
            const canRespond  = myStatus === "PENDING" && sale.status === "SENT";

            return (
              <div key={sale.id} className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all p-4 ${
                isFinalWin       ? "border-emerald-400" :
                myStatus === "ACCEPTED" ? "border-teal-300" :
                myStatus === "PENDING"  ? "border-amber-200" :
                "border-gray-100"
              }`}>
                {isFinalWin && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2 mb-3 text-xs font-semibold text-emerald-700 text-center">
                    🏆 You won this bulk sale!
                  </div>
                )}

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{sale.memberName || "Member"}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {sale.createdAt?.toDate?.()?.toLocaleDateString?.() || ""}
                    </p>
                  </div>
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border flex-shrink-0 ${myStatusColor[myStatus] || "bg-gray-100 text-gray-500 border-gray-200"}`}>
                    {myStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                  {wasteItems.map(([type, weight]) => (
                    <div key={type} className="bg-gray-50 rounded-xl px-3 py-2 text-xs">
                      <p className="text-gray-400">{type}</p>
                      <p className="font-bold text-gray-800">{weight} kg</p>
                    </div>
                  ))}
                </div>

                {myOffer && (
                  <div className="bg-teal-50 border border-teal-200 rounded-xl p-2 mb-3 flex justify-between items-center">
                    <span className="text-xs font-semibold text-teal-700">Your offer</span>
                    <span className="text-lg font-extrabold text-teal-700">₹{Number(myOffer).toLocaleString("en-IN")}</span>
                  </div>
                )}

                {canRespond && (
                  <div className="flex gap-2">
                    <button onClick={() => handleReject(sale)} disabled={rejectBusy === sale.id}
                      className="flex-1 py-2.5 border border-rose-200 text-rose-500 hover:bg-rose-50 rounded-xl text-sm font-semibold transition disabled:opacity-50">
                      {rejectBusy === sale.id ? "…" : "Reject"}
                    </button>
                    <button onClick={() => setOfferSale(sale)}
                      className="flex-1 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold rounded-xl transition">
                      Accept & Offer Price
                    </button>
                  </div>
                )}

                {myStatus === "ACCEPTED" && !isFinalWin && sale.status === "SENT" && (
                  <div className="text-center text-xs text-teal-600 font-semibold py-1">
                    ✅ Offer sent — waiting for member to decide
                  </div>
                )}
                {myStatus === "MEMBER_REJECTED" && (
                  <div className="text-center text-xs text-gray-400 font-semibold py-1">
                    Member chose a different offer
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {offerSale && (
        <SubmitOfferModal
          sale={offerSale}
          centerId={centerId}
          onClose={() => setOfferSale(null)}
        />
      )}
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CenterDashboard() {
  const { currentUser, logout } = useAuth();
  const [pickups,    setPickups]    = useState([]);
  const [centerId,   setCenterId]   = useState(null);
  const [centerName, setCenterName] = useState("");
  const [loading,    setLoading]    = useState(true);
  const [tab,        setTab]        = useState("inventory");
  const unsubRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      if (!auth.currentUser) return;
      try {
        const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (!snap.exists()) { setLoading(false); return; }
        const data = snap.data();
        const cid  = data.centerId || auth.currentUser.uid;
        setCenterId(cid);
        setCenterName(data.name || "Recycling Center");

        const q = query(collection(db, "pickups"), where("centerId", "==", cid));
        unsubRef.current = onSnapshot(q, (s) => {
          const data = s.docs.map((d) => normalizePickup(d.id, d.data()));
          data.sort((a, b) => (b._createdMs || 0) - (a._createdMs || 0));
          setPickups(data);
          setLoading(false);
        });
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    init();
    return () => { unsubRef.current?.(); };
  }, []);

  const stats = useMemo(() => {
    const completed = pickups.filter((p) => p.status === "COMPLETED");
    const pickedUp  = pickups.filter((p) => ["PICKED_UP","COMPLETED"].includes(p.status));
    const active    = pickups.filter((p) => ["ASSIGNED_TO_COLLECTOR","ACCEPTED_BY_CENTER","IN_PROGRESS"].includes(p.status));
    const kgStock   = pickedUp.reduce((s, p) => s + (Number(p.estimatedWeight) || 0), 0);
    const co2       = kgStock * 1.44;
    const earnings  = completed.reduce((s, p) => s + (Number(p.baseAmount) || 0), 0);
    return { total: pickups.length, active: active.length, completed: completed.length, kgStock, co2, earnings };
  }, [pickups]);

  const inventory = useMemo(() => pickups.filter((p) => ["PICKED_UP","COMPLETED"].includes(p.status)), [pickups]);
  const active    = useMemo(() => pickups.filter((p) => ["ASSIGNED_TO_COLLECTOR","ACCEPTED_BY_CENTER","IN_PROGRESS","USER_ACCEPTED","ASSIGNED_TO_MEMBER"].includes(p.status)), [pickups]);
  const tabPickups = tab === "inventory" ? inventory : tab === "active" ? active : pickups;

  const handleMarkComplete = async (p) => {
    try {
      await updatePickupStatus(p.id, "COMPLETED");
      toast.success("Marked as completed ✅");
    } catch { toast.error("Failed"); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-800 via-emerald-800 to-green-800 px-4 pt-6 pb-24 relative overflow-hidden">
        <div className="relative max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-teal-300 text-xs font-semibold uppercase tracking-wider">Recycling Center</p>
              <h1 className="text-white text-2xl font-extrabold mt-0.5">{centerName}</h1>
            </div>
            <button onClick={logout}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl border border-white/20 transition">
              Logout
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: "KG Stock",     value: `${stats.kgStock.toFixed(1)} kg`,                 icon: "⚖️", color: "from-white/20 to-white/10" },
              { label: "Active Tasks", value: stats.active,                                      icon: "🔄", color: "from-amber-400/30 to-amber-500/20" },
              { label: "CO₂ Reduced",  value: `${stats.co2.toFixed(1)} kg`,                     icon: "🌿", color: "from-emerald-400/30 to-emerald-500/20" },
              { label: "Completed",    value: stats.completed,                                   icon: "✅", color: "from-teal-400/30 to-teal-500/20" },
              { label: "Earnings",     value: `₹${stats.earnings.toLocaleString("en-IN")}`,     icon: "💰", color: "from-green-400/30 to-green-500/20" },
            ].map((s) => (
              <div key={s.label} className={`bg-gradient-to-br ${s.color} backdrop-blur-sm border border-white/20 rounded-2xl p-4 text-white`}>
                <p className="text-xl mb-1">{s.icon}</p>
                <p className="text-xl font-extrabold leading-none">{s.value}</p>
                <p className="text-xs text-white/70 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 -mt-16 relative z-10 pb-10">
        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg p-1.5 flex gap-1 mb-5 border border-gray-100 overflow-x-auto">
          {TABS.map((t) => {
            const count = t.id === "inventory" ? inventory.length : t.id === "active" ? active.length : t.id === "all" ? pickups.length : 0;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                  tab === t.id ? "bg-teal-700 text-white shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}>
                {t.icon} {t.label}
                {count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    tab === t.id ? "bg-white/30 text-white" : "bg-teal-100 text-teal-700"
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Warehouse Supply tab */}
        {tab === "warehouse" ? (
          <BulkRequestsView centerId={centerId} centerName={centerName} />
        ) : loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <svg className="animate-spin h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Loading…
          </div>
        ) : tabPickups.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-3">{TABS.find((t) => t.id === tab)?.icon}</p>
            <p className="font-semibold text-gray-600">No items in {TABS.find((t) => t.id === tab)?.label}</p>
            {tab === "inventory" && <p className="text-sm text-gray-400 mt-1">Items appear here when collectors verify pickup PINs</p>}
          </div>
        ) : (
          <div className="space-y-3">
            {tabPickups.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-bold text-gray-900">{p.userName || "Customer"}</p>
                    <p className="text-xs text-gray-400 font-mono">{p.id?.slice(0,14)}…</p>
                  </div>
                  <Badge status={p.status} />
                </div>

                {p.imageUrl && (
                  <img src={p.imageUrl} alt="item" className="w-full h-32 object-cover rounded-xl mb-3" />
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-3">
                  {[
                    ["Type",    p.type || "—"],
                    ["Weight",  p.estimatedWeight ? `${p.estimatedWeight} kg` : "—"],
                    ["Picked",  p.pickedUpDate || "—"],
                    ["Value",   p.baseAmount ? `₹${p.baseAmount}` : "—"],
                  ].map(([l, v]) => (
                    <div key={l}><p className="text-gray-400">{l}</p><p className="font-medium text-gray-700">{v}</p></div>
                  ))}
                  <div className="col-span-2 sm:col-span-4">
                    <p className="text-gray-400">Address</p>
                    <p className="font-medium text-gray-700">{p.address || "—"}</p>
                  </div>
                </div>

                {p.description && <p className="text-xs text-gray-500 bg-gray-50 rounded-xl p-2 mb-3">{p.description}</p>}

                {p.status === "PICKED_UP" && (
                  <div className="flex gap-2">
                    <div className="flex-1 bg-lime-50 border border-lime-200 rounded-xl p-3">
                      <p className="text-xs text-lime-600 font-semibold">📦 In Your Inventory</p>
                      <p className="text-xs text-lime-500 mt-0.5">{p.estimatedWeight} kg · {p.type}</p>
                    </div>
                    <button onClick={() => handleMarkComplete(p)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition shadow-sm">
                      Complete ✅
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* CO2 impact card */}
        {stats.kgStock > 0 && tab !== "warehouse" && (
          <div className="mt-6 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white shadow-lg">
            <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-1">Environmental Impact</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-extrabold">{stats.co2.toFixed(1)} kg</p>
                <p className="text-emerald-200 text-sm">CO₂ emissions prevented</p>
              </div>
              <span className="text-6xl opacity-30">🌿</span>
            </div>
            <p className="text-xs text-emerald-200 mt-2">Equivalent to planting ~{Math.round(stats.co2 / 21)} trees 🌳</p>
          </div>
        )}
      </div>
    </div>
  );
}
