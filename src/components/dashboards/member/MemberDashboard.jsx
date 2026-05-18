import React, { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { collection, getDocs, onSnapshot, query, orderBy } from "firebase/firestore";
import {
  sendOffer, acceptOffer, assignCollector, resolveMismatch, updatePickupStatus,
  getCollectors, addCollector, normalizePickup, STATUS_LABELS, STATUS_COLORS
} from "../../../services/pickupService";
import {
  createBulkSale, subscribeToMemberBulkSales,
  acceptBulkOffer, rejectBulkOffer, cancelBulkSale, getAllCenters,
} from "../../../services/warehouseService";
import toast from "react-hot-toast";

// ─── Tabs ─────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "new",        label: "New Requests",  icon: "📥", statuses: ["PENDING_REVIEW"] },
  { id: "ongoing",    label: "Ongoing",       icon: "🔄", statuses: ["OFFER_SENT","USER_ACCEPTED","ASSIGNED_TO_COLLECTOR","PICKED_UP","ASSIGNED_TO_MEMBER","ACCEPTED_BY_CENTER","IN_PROGRESS"] },
  { id: "conflict",   label: "Conflicts",     icon: "⚠️", statuses: ["MISMATCH"] },
  { id: "stock",      label: "Stock / Bulk",  icon: "🏭", statuses: [] },
  { id: "finished",   label: "Finished",      icon: "✅", statuses: ["COMPLETED","REJECTED"] },
  { id: "collectors", label: "Collectors",    icon: "🚛", statuses: [] },
];

const CATEGORIES = ["Mixed","Laptops","Mobiles","Tablets","Monitors","Printers","TVs","Cables","Batteries","Other"];

const Badge = ({ status }) => {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${cls}`}>{STATUS_LABELS[status] || status}</span>;
};

// ─── Offer Modal ──────────────────────────────────────────────────────────────
const OfferModal = ({ pickup, onClose, onSent }) => {
  const [base, setBase] = useState("");
  const [margin, setMargin] = useState(20);
  const [busy, setBusy] = useState(false);

  const userAmt = base ? Math.round(Number(base) * (1 - margin / 100)) : 0;

  const handleSend = async () => {
    if (!base || Number(base) <= 0) return toast.error("Enter a valid base rate");
    setBusy(true);
    try {
      await sendOffer(pickup.id, Number(base), margin, userAmt);
      toast.success("Offer sent to customer ✅");
      onSent(); onClose();
    } catch { toast.error("Failed to send offer"); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <h3 className="text-xl font-bold mb-1">Send Offer</h3>
        <p className="text-sm text-gray-500 mb-4">{pickup.userName} · {pickup.type} · {pickup.estimatedWeight} kg</p>

        {pickup.imageUrl && (
          <img src={pickup.imageUrl} alt="item" className="w-full h-40 object-cover rounded-2xl mb-4" />
        )}

        <div className="space-y-3 mb-4">
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Base Rate (₹)</label>
            <input
              type="number" value={base} onChange={(e) => setBase(e.target.value)} min="0"
              placeholder="e.g. 5000"
              className="w-full mt-1 px-4 py-3 border border-gray-200 rounded-2xl text-lg font-bold focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Margin</label>
              <span className="text-xs font-bold text-emerald-600">{margin}%</span>
            </div>
            <input type="range" min="0" max="50" value={margin} onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-emerald-500" />
          </div>
          {base && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 flex justify-between items-center">
              <span className="text-sm text-gray-500">Customer receives</span>
              <span className="text-xl font-extrabold text-emerald-700">₹{userAmt.toLocaleString("en-IN")}</span>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm">Cancel</button>
          <button onClick={handleSend} disabled={busy || !base}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50">
            {busy ? "Sending…" : "Send Offer"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Assign Collector Modal ───────────────────────────────────────────────────
const AssignModal = ({ pickup, collectors, onClose, onAssigned }) => {
  const [selected, setSelected]   = useState("");
  const [schedDate, setSchedDate] = useState("");
  const [schedTime, setSchedTime] = useState("");
  const [busy, setBusy]           = useState(false);

  const handleAssign = async () => {
    if (!selected) return toast.error("Select a collector");
    if (!schedDate) return toast.error("Set a scheduled date");
    setBusy(true);
    try {
      const col = collectors.find((c) => c.id === selected);
      await assignCollector(pickup.id, selected, col?.name || selected, schedDate, schedTime);
      toast.success("Collector assigned! 🚛");
      onAssigned(); onClose();
    } catch { toast.error("Failed to assign collector"); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold mb-1">Assign Collector</h3>
        <p className="text-sm text-gray-400 mb-4">{pickup.userName} · ₹{pickup.userAmount}</p>

        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Select Collector</p>
        {collectors.length === 0 ? (
          <p className="text-sm text-rose-500 p-3 bg-rose-50 rounded-xl mb-4">No collectors found in system.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto mb-4">
            {collectors.map((c) => (
              <label key={c.id}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  selected === c.id ? "border-emerald-400 bg-emerald-50" : "border-gray-200 hover:bg-gray-50"
                }`}>
                <input type="radio" name="collector" value={c.id} checked={selected === c.id}
                  onChange={() => setSelected(c.id)} className="accent-emerald-600" />
                <div>
                  <p className="font-semibold text-sm">{c.name || c.username}</p>
                  <p className="text-xs text-gray-400">{c.phone || c.username}</p>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Date *</label>
            <input type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 block">Time</label>
            <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300" />
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm">Cancel</button>
          <button onClick={handleAssign} disabled={busy || !selected}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50">
            {busy ? "Assigning…" : "Assign 🚛"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Conflict / Resolve Modal ─────────────────────────────────────────────────
const ResolveModal = ({ pickup, onClose, onResolved }) => {
  const [newRate, setNewRate] = useState(pickup.baseAmount || "");
  const [margin, setMargin]   = useState(pickup.memberMargin || 20);
  const [busy, setBusy]       = useState(false);

  const userAmt = newRate ? Math.round(Number(newRate) * (1 - margin / 100)) : 0;

  const handleResolve = async () => {
    if (!newRate || Number(newRate) <= 0) return toast.error("Enter corrected rate");
    setBusy(true);
    try {
      await resolveMismatch(pickup.id, Number(newRate), margin, userAmt);
      toast.success("Resolved! New offer sent to customer.");
      onResolved(); onClose();
    } catch { toast.error("Failed to resolve"); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-3 mb-4">
          <p className="text-sm font-semibold text-rose-600">⚠️ Mismatch Report</p>
          <p className="text-sm text-rose-500 mt-1">{pickup.mismatchNote}</p>
        </div>
        <h3 className="text-xl font-bold mb-1">Resolve & Resume</h3>
        <p className="text-sm text-gray-400 mb-4">{pickup.userName} · {pickup.type}</p>

        <div className="space-y-3 mb-4">
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Corrected Rate (₹)</label>
            <input type="number" value={newRate} onChange={(e) => setNewRate(e.target.value)}
              placeholder="Corrected base rate"
              className="w-full mt-1 px-4 py-3 border border-gray-200 rounded-2xl text-lg font-bold focus:outline-none focus:ring-2 focus:ring-emerald-300" />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Margin</label>
              <span className="text-xs font-bold text-emerald-600">{margin}%</span>
            </div>
            <input type="range" min="0" max="50" value={margin} onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-emerald-500" />
          </div>
          {newRate && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 flex justify-between">
              <span className="text-sm text-gray-500">Customer receives</span>
              <span className="text-xl font-extrabold text-emerald-700">₹{userAmt.toLocaleString("en-IN")}</span>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm">Cancel</button>
          <button onClick={handleResolve} disabled={busy || !newRate}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50">
            {busy ? "Resolving…" : "Resolve & Resume"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Create Bulk Sale Modal (Step 1: waste rows → Step 2: select centers) ─────
// Mirrors BulkSaleActivity (step 1) + SelectCentersActivity (step 2)
const CreateBulkSaleModal = ({ onClose, onCreated, memberId, memberName }) => {
  const [step, setStep]         = useState(1);
  const [rows, setRows]         = useState([{ type: "", weight: "" }]);
  const [centers, setCenters]   = useState([]);
  const [selected, setSelected] = useState([]);
  const [loadingC, setLoadingC] = useState(false);
  const [busy, setBusy]         = useState(false);

  const inp = "w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-gray-50 focus:bg-white transition";

  const addRow = () => setRows((r) => [...r, { type: "", weight: "" }]);
  const removeRow = (i) => { if (rows.length > 1) setRows((r) => r.filter((_, idx) => idx !== i)); };
  const updateRow = (i, field, val) =>
    setRows((r) => r.map((row, idx) => idx === i ? { ...row, [field]: val } : row));

  const goToStep2 = async () => {
    for (const r of rows) {
      if (!r.type.trim()) return toast.error("Enter a waste type for each row");
      if (!r.weight || Number(r.weight) <= 0) return toast.error("Enter a valid weight for each row");
    }
    setLoadingC(true);
    try {
      const list = await getAllCenters();
      setCenters(list);
      setStep(2);
    } catch { toast.error("Failed to load centers"); }
    finally { setLoadingC(false); }
  };

  const toggleCenter = (id) =>
    setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);

  const handleSend = async () => {
    if (selected.length === 0) return toast.error("Select at least one recycling center");
    setBusy(true);
    const wasteWeights = {};
    rows.forEach((r) => { wasteWeights[r.type.trim()] = Number(r.weight); });
    try {
      await createBulkSale({ memberId, memberName, wasteWeights, targetCenterIds: selected });
      toast.success("Bulk sale request sent to selected centers!");
      onCreated(); onClose();
    } catch (err) { console.error(err); toast.error("Failed to send bulk sale request"); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl">♻️</div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {step === 1 ? "Add Waste Items" : "Select Recycling Centers"}
            </h3>
            <p className="text-xs text-gray-400">Step {step} of 2</p>
          </div>
        </div>

        {/* Step 1 — waste rows */}
        {step === 1 && (
          <div className="space-y-3">
            {rows.map((row, i) => (
              <div key={i} className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Waste Type</label>
                  <input value={row.type} onChange={(e) => updateRow(i, "type", e.target.value)}
                    placeholder="e.g. Mobile, Laptop" className={inp} />
                </div>
                <div className="w-28">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Weight (kg)</label>
                  <input type="number" value={row.weight} min="0.1" step="0.1"
                    onChange={(e) => updateRow(i, "weight", e.target.value)}
                    placeholder="e.g. 10" className={inp} />
                </div>
                {rows.length > 1 && (
                  <button type="button" onClick={() => removeRow(i)}
                    className="mb-0.5 w-9 h-9 flex items-center justify-center rounded-xl bg-rose-50 text-rose-400 hover:bg-rose-100 transition text-lg font-bold">
                    ×
                  </button>
                )}
              </div>
            ))}

            <button type="button" onClick={addRow}
              className="w-full py-2.5 border-2 border-dashed border-emerald-200 text-emerald-600 font-semibold text-sm rounded-2xl hover:bg-emerald-50 transition">
              + Add Another Item
            </button>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose}
                className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50 transition">
                Cancel
              </button>
              <button type="button" onClick={goToStep2} disabled={loadingC}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition">
                {loadingC ? "Loading…" : "Next: Select Centers →"}
              </button>
            </div>
          </div>
        )}

        {/* Step 2 — select centers */}
        {step === 2 && (
          <div>
            {centers.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p className="text-3xl mb-2">🏭</p>
                <p className="text-sm">No registered recycling centers found</p>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {centers.map((c) => {
                  const isSelected = selected.includes(c.id);
                  return (
                    <button key={c.id} type="button" onClick={() => toggleCenter(c.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition ${
                        isSelected
                          ? "border-emerald-400 bg-emerald-50"
                          : "border-gray-200 hover:border-emerald-200"
                      }`}>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${
                        isSelected ? "border-emerald-500 bg-emerald-500" : "border-gray-300"
                      }`}>
                        {isSelected && <span className="text-white text-xs font-bold">✓</span>}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{c.name}</p>
                        {c.email && c.email !== c.name && (
                          <p className="text-xs text-gray-400">{c.email}</p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-gray-400 mb-4 text-center">
              {selected.length} center{selected.length !== 1 ? "s" : ""} selected
            </p>

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)}
                className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50 transition">
                ← Back
              </button>
              <button type="button" onClick={handleSend} disabled={busy || selected.length === 0}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition">
                {busy ? "Sending…" : "Send Request"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Manage Offers Modal (member views & accepts/rejects center offers) ────────
// Mirrors MemberBulkSaleManageActivity + BulkOfferAdapter
const ManageOffersModal = ({ sale, onClose }) => {
  const [busy, setBusy] = useState("");
  const [centerNames, setCenterNames] = useState({});

  const offers       = sale.centerOffers     || {};
  const statuses     = sale.centerStatuses   || {};
  const finalCenter  = sale.finalCenterId;
  const offerEntries = Object.entries(offers); // [centerId, amount][]

  useEffect(() => {
    getAllCenters().then((list) => {
      const map = {};
      list.forEach((c) => { map[c.id] = c.name; });
      setCenterNames(map);
    }).catch(() => {});
  }, []);

  const wasteBreakdown = Object.entries(sale.wasteWeights || {});

  const handleAccept = async (centerId) => {
    if (!window.confirm(`Accept offer from ${centerNames[centerId] || centerId}?`)) return;
    setBusy(centerId + "_accept");
    try {
      await acceptBulkOffer(sale.id, centerId, sale.targetCenterIds || []);
      toast.success("Sale completed! Center notified.");
      onClose();
    } catch (err) { console.error(err); toast.error("Failed to accept offer"); }
    finally { setBusy(""); }
  };

  const handleReject = async (centerId) => {
    setBusy(centerId + "_reject");
    try {
      await rejectBulkOffer(sale.id, centerId);
      toast.success("Offer rejected");
    } catch { toast.error("Failed"); }
    finally { setBusy(""); }
  };

  const saleStatusColor = {
    SENT:      "bg-amber-100 text-amber-700 border-amber-200",
    COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-gray-100 text-gray-500 border-gray-200",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">

        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Bulk Sale Offers</h3>
            <p className="text-xs text-gray-400">
              {sale.targetCenterIds?.length || 0} center{(sale.targetCenterIds?.length || 0) !== 1 ? "s" : ""} contacted
            </p>
          </div>
          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${saleStatusColor[sale.status] || "bg-gray-100 text-gray-500 border-gray-200"}`}>
            {sale.status}
          </span>
        </div>

        {/* Waste breakdown */}
        {wasteBreakdown.length > 0 && (
          <div className="bg-gray-50 rounded-2xl p-3 mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Waste Breakdown</p>
            <div className="space-y-1">
              {wasteBreakdown.map(([type, weight]) => (
                <div key={type} className="flex justify-between text-sm">
                  <span className="text-gray-600">{type}</span>
                  <span className="font-semibold text-gray-800">{weight} kg</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Offers */}
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          {offerEntries.length} Offer{offerEntries.length !== 1 ? "s" : ""} Received
        </p>

        {offerEntries.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p className="text-3xl mb-2">⏳</p>
            <p className="text-sm">Waiting for centers to respond…</p>
          </div>
        ) : (
          <div className="space-y-3 mb-4">
            {offerEntries.map(([centerId, amount]) => {
              const status = statuses[centerId];
              const isFinal = finalCenter === centerId;
              const isActionable = sale.status === "SENT" && status === "ACCEPTED" && !finalCenter;

              return (
                <div key={centerId} className={`border rounded-2xl p-4 ${
                  isFinal                                    ? "border-emerald-400 bg-emerald-50" :
                  status === "MEMBER_REJECTED"               ? "border-gray-200 bg-gray-50 opacity-60" :
                  isActionable                               ? "border-amber-300 bg-amber-50" :
                  "border-gray-200"
                }`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{centerNames[centerId] || centerId.slice(0, 10) + "…"}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {isFinal ? "SOLD TO THIS CENTER" :
                         status === "MEMBER_REJECTED" ? "YOU REJECTED" :
                         status}
                      </p>
                    </div>
                    <p className="text-xl font-extrabold text-emerald-700">₹{Number(amount).toLocaleString("en-IN")}</p>
                  </div>

                  {isActionable && (
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleReject(centerId)} disabled={!!busy}
                        className="flex-1 py-2 border border-rose-200 text-rose-500 hover:bg-rose-50 rounded-xl text-sm font-semibold transition disabled:opacity-50">
                        {busy === centerId + "_reject" ? "…" : "Reject"}
                      </button>
                      <button onClick={() => handleAccept(centerId)} disabled={!!busy}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition disabled:opacity-50">
                        {busy === centerId + "_accept" ? "…" : "Accept ✅"}
                      </button>
                    </div>
                  )}
                  {isFinal && (
                    <p className="text-center text-sm font-semibold text-emerald-700 mt-1">🎉 Sale Completed</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <button onClick={onClose}
          className="w-full py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50 transition">
          Close
        </button>
      </div>
    </div>
  );
};

// ─── Bulk Sale View (member's bulk sales list) ────────────────────────────────
// Mirrors BulkSalesFragment + MemberBulkSalesActivity
const BulkSaleView = ({ memberId, memberName }) => {
  const [sales,     setSales]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [manageSale, setManageSale] = useState(null);

  useEffect(() => {
    if (!memberId) return;
    const unsub = subscribeToMemberBulkSales(memberId, (data) => {
      setSales(data); setLoading(false);
    });
    return unsub;
  }, [memberId]);

  const handleCancel = async (sale) => {
    if (!window.confirm("Cancel this bulk sale request?")) return;
    try {
      await cancelBulkSale(sale.id);
      toast.success("Bulk sale cancelled");
    } catch { toast.error("Failed to cancel"); }
  };

  const statusColor = {
    SENT:      "bg-amber-100 text-amber-700 border-amber-200",
    COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-gray-100 text-gray-500 border-gray-200",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="font-bold text-gray-900 text-lg">Bulk Sales</p>
          <p className="text-sm text-gray-400">Send bulk e-waste requests to recycling centers for offers</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-2xl transition shadow-sm shadow-emerald-200">
          <span className="text-base">+</span> New Request
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading…
        </div>
      ) : sales.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
          <p className="text-5xl mb-3">♻️</p>
          <p className="font-semibold text-gray-600">No bulk sale requests yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-4">Send a request to recycling centers — they'll send you offers</p>
          <button onClick={() => setShowCreate(true)}
            className="px-6 py-2.5 bg-emerald-600 text-white font-bold rounded-2xl text-sm">
            Create Your First Request
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sales.map((sale) => {
            const wasteItems     = Object.entries(sale.wasteWeights || {});
            const offerCount     = Object.keys(sale.centerOffers || {}).length;
            const pendingCenters = Object.values(sale.centerStatuses || {}).filter((s) => s === "PENDING").length;
            const acceptedOffers = Object.values(sale.centerStatuses || {}).filter((s) => s === "ACCEPTED").length;

            return (
              <div key={sale.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {wasteItems.slice(0, 3).map(([type]) => (
                        <span key={type} className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-lg">{type}</span>
                      ))}
                      {wasteItems.length > 3 && (
                        <span className="text-xs text-gray-400">+{wasteItems.length - 3} more</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {sale.targetCenterIds?.length || 0} center{(sale.targetCenterIds?.length || 0) !== 1 ? "s" : ""} contacted
                    </p>
                  </div>
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border flex-shrink-0 ${statusColor[sale.status] || "bg-gray-100 text-gray-500 border-gray-200"}`}>
                    {sale.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                  {wasteItems.map(([type, weight]) => (
                    <div key={type} className="bg-gray-50 rounded-xl px-3 py-2">
                      <p className="text-gray-400">{type}</p>
                      <p className="font-bold text-gray-800">{weight} kg</p>
                    </div>
                  ))}
                </div>

                {/* Offer status */}
                {sale.status === "SENT" && (
                  <div className="flex items-center gap-2 text-xs mb-3">
                    {pendingCenters > 0 && (
                      <span className="px-2 py-1 bg-amber-50 text-amber-600 border border-amber-200 rounded-lg font-semibold">
                        ⏳ {pendingCenters} awaiting response
                      </span>
                    )}
                    {acceptedOffers > 0 && (
                      <span className="px-2 py-1 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg font-semibold">
                        ✅ {acceptedOffers} offer{acceptedOffers !== 1 ? "s" : ""} received
                      </span>
                    )}
                  </div>
                )}

                {sale.status === "COMPLETED" && sale.finalCenterId && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2 mb-3 text-xs">
                    <p className="font-semibold text-emerald-700">🎉 Completed — offer accepted</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={() => setManageSale(sale)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                      sale.status === "SENT" && offerCount > 0
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                        : "bg-gray-100 hover:bg-gray-200 text-gray-600"
                    }`}>
                    {offerCount > 0 ? `View ${offerCount} Offer${offerCount !== 1 ? "s" : ""}` : "View Details"}
                  </button>
                  {sale.status === "SENT" && (
                    <button onClick={() => handleCancel(sale)}
                      className="px-4 py-2.5 border border-rose-200 text-rose-500 hover:bg-rose-50 rounded-xl text-sm font-semibold transition">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateBulkSaleModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {}}
          memberId={memberId}
          memberName={memberName}
        />
      )}
      {manageSale && (
        <ManageOffersModal sale={manageSale} onClose={() => setManageSale(null)} />
      )}
    </div>
  );
};

// ─── Add Collector Modal ──────────────────────────────────────────────────────
const AddCollectorModal = ({ onClose, onAdded }) => {
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, email, phone, password } = form;
    if (!name || !email || !phone || !password) return toast.error("All fields are required");
    if (password.length < 4) return toast.error("Password must be at least 4 characters");
    setBusy(true);
    try {
      await addCollector({ name, email, phone, password });
      toast.success(`Collector "${name}" added! 🚛`);
      onAdded();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to add collector. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const inp = "w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-gray-50 focus:bg-white transition";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl">🚛</div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Add Collector</h3>
            <p className="text-xs text-gray-400">Create field agent credentials</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Full Name *</label>
            <input name="name" value={form.name} onChange={handle}
              placeholder="e.g. Ravi Kumar" required className={inp} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Email Address *</label>
            <input name="email" type="email" value={form.email} onChange={handle}
              placeholder="ravi@example.com" required className={inp} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Mobile Number *</label>
            <input name="phone" type="tel" value={form.phone} onChange={handle}
              placeholder="+91 98765 43210" required className={inp} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Password *</label>
            <div className="relative">
              <input name="password" type={showPwd ? "text" : "password"} value={form.password} onChange={handle}
                placeholder="Min. 4 characters" required className={inp + " pr-16"} />
              <button type="button" onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-600">
                {showPwd ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-xs text-emerald-700 mt-1">
            💡 The collector will log in at the <strong>Collector tab</strong> on the login page using their <strong>email + password</strong>.
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 border border-gray-200 rounded-2xl text-gray-600 font-semibold text-sm hover:bg-gray-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={busy}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-sm disabled:opacity-50 transition">
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Adding…
                </span>
              ) : "Add Collector 🚛"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Collectors List View ─────────────────────────────────────────────────────
const CollectorsList = ({ collectors, onAdd, loading }) => (
  <div>
    <div className="flex items-center justify-between mb-4">
      <div>
        <p className="font-bold text-gray-900 text-lg">Field Collectors</p>
        <p className="text-sm text-gray-400">{collectors.length} registered agent{collectors.length !== 1 ? "s" : ""}</p>
      </div>
      <button onClick={onAdd}
        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-2xl transition shadow-sm shadow-emerald-200">
        <span className="text-base">+</span> Add Collector
      </button>
    </div>

    {loading ? (
      <div className="flex items-center justify-center py-12 text-gray-400">
        <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        Loading collectors…
      </div>
    ) : collectors.length === 0 ? (
      <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
        <p className="text-5xl mb-3">🚛</p>
        <p className="font-semibold text-gray-600">No collectors yet</p>
        <p className="text-sm text-gray-400 mt-1">Add your first field agent above</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {collectors.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 flex items-center justify-center font-bold text-indigo-600 text-lg">
                {(c.name || c.username || "?")[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-900 truncate">{c.name || c.username}</p>
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                  c.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
                }`}>{c.status || "active"}</span>
              </div>
            </div>
            <div className="space-y-1.5 text-xs text-gray-500">
              {c.email && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">📧</span>
                  <span className="truncate">{c.email}</span>
                </div>
              )}
              {(c.phone || c.mobile) && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">📞</span>
                  <span>{c.phone || c.mobile}</span>
                </div>
              )}
              {c.username && c.username !== c.email && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">👤</span>
                  <span>@{c.username}</span>
                </div>
              )}
              {c.createdAt && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">📅</span>
                  <span>{c.createdAt?.toDate?.()?.toLocaleDateString() || "—"}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

// ─── Pickup Card ──────────────────────────────────────────────────────────────
const PickupCard = ({ pickup, onOffer, onAssign, onResolve, onComplete }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Color strip */}
      <div className={`h-1 w-full ${
        pickup.status === "MISMATCH"              ? "bg-rose-400" :
        pickup.status === "COMPLETED"             ? "bg-emerald-500" :
        pickup.status === "PENDING_REVIEW"        ? "bg-amber-400" :
        pickup.status === "OFFER_SENT"            ? "bg-blue-400" :
        pickup.status === "USER_ACCEPTED"         ? "bg-teal-400" :
        pickup.status === "ASSIGNED_TO_COLLECTOR" ? "bg-indigo-400" :
        pickup.status === "PICKED_UP"             ? "bg-lime-400" :
                                                     "bg-gray-300"
      }`} />

      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <p className="font-bold text-gray-900">{pickup.userName || "Customer"}</p>
            <p className="text-xs text-gray-400 font-mono">{pickup.id?.slice(0,12)}…</p>
          </div>
          <Badge status={pickup.status} />
        </div>

        {/* Image thumbnail */}
        {pickup.imageUrl && (
          <img src={pickup.imageUrl} alt="item" className="w-full h-32 object-cover rounded-xl mb-3" />
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-gray-500 mb-3">
          {[
            ["Type",    pickup.type || "—"],
            ["Weight",  pickup.estimatedWeight ? `${pickup.estimatedWeight} kg` : "—"],
            ["Contact", pickup.userContact || "—"],
            ["Date",    pickup.preferredDate || pickup.scheduledDate || "—"],
            ["Base",    pickup.baseAmount ? `₹${pickup.baseAmount}` : "—"],
            ["Offer",   pickup.userAmount  ? `₹${pickup.userAmount}` : "—"],
          ].map(([l, v]) => (
            <div key={l}><p className="text-gray-400">{l}</p><p className="font-medium text-gray-700">{v}</p></div>
          ))}
          {pickup.collectorName && (
            <div className="col-span-2">
              <p className="text-gray-400">Collector</p>
              <p className="font-medium text-indigo-600">🚛 {pickup.collectorName}</p>
            </div>
          )}
          <div className="col-span-2 sm:col-span-3">
            <p className="text-gray-400">Address</p>
            <p className="font-medium text-gray-700">{pickup.address || "—"}</p>
          </div>
        </div>

        {/* Mismatch Alert */}
        {pickup.status === "MISMATCH" && pickup.mismatchNote && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-3 text-sm text-rose-600">
            <span className="font-semibold">⚠️ Collector Report: </span>{pickup.mismatchNote}
          </div>
        )}

        {/* PIN display if available */}
        {pickup.pickupPin && (
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-2 mb-3 flex items-center gap-2">
            <span className="text-xs text-indigo-400">Pickup PIN</span>
            <span className="font-bold text-indigo-600 tracking-widest text-base">{pickup.pickupPin}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          {pickup.status === "PENDING_REVIEW" && (
            <button onClick={() => onOffer(pickup)}
              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition shadow-sm shadow-emerald-200">
              💰 Send Offer
            </button>
          )}
          {pickup.status === "USER_ACCEPTED" && (
            <button onClick={() => onAssign(pickup)}
              className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition">
              🚛 Assign Collector
            </button>
          )}
          {pickup.status === "MISMATCH" && (
            <button onClick={() => onResolve(pickup)}
              className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold rounded-xl transition">
              🔧 Resolve & Resume
            </button>
          )}
          {pickup.status === "PICKED_UP" && (
            <button onClick={() => onComplete(pickup)}
              className="flex-1 py-2 bg-lime-600 hover:bg-lime-700 text-white text-sm font-bold rounded-xl transition">
              ✅ Mark Completed
            </button>
          )}
          <button onClick={() => setExpanded((v) => !v)}
            className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm rounded-xl transition">
            {expanded ? "Less ↑" : "More ↓"}
          </button>
        </div>

        {expanded && (
          <div className="mt-3 p-3 bg-gray-50 rounded-xl text-xs text-gray-600 space-y-1">
            {pickup.description && <p><strong>Description:</strong> {pickup.description}</p>}
            {pickup.scheduledDate && <p><strong>Scheduled:</strong> {pickup.scheduledDate} {pickup.scheduledTime}</p>}
            {pickup.createdAt && <p><strong>Created:</strong> {pickup.createdAt?.toDate?.()?.toLocaleString()}</p>}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function MemberDashboard() {
  const { currentUser, logout } = useAuth();
  const [pickups,       setPickups]       = useState([]);
  const [collectors,    setCollectors]    = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [collLoading,   setCollLoading]   = useState(true);
  const [tab,           setTab]           = useState("new");
  const [offerPickup,   setOfferPickup]   = useState(null);
  const [assignPickup,  setAssignPickup]  = useState(null);
  const [resolvePickup, setResolvePickup] = useState(null);
  const [showAddColl,   setShowAddColl]   = useState(false);

  useEffect(() => {
    const q = query(collection(db, "pickups"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setPickups(snap.docs.map((d) => normalizePickup(d.id, d.data())));
      setLoading(false);
    });
    return unsub;
  }, []);

  const refreshCollectors = () => {
    setCollLoading(true);
    getCollectors()
      .then(setCollectors)
      .catch(console.error)
      .finally(() => setCollLoading(false));
  };

  useEffect(() => { refreshCollectors(); }, []);

  const tabPickups = useMemo(() => {
    const t = TABS.find((t) => t.id === tab);
    if (!t) return pickups;
    return pickups.filter((p) => t.statuses.includes(p.status));
  }, [pickups, tab]);

  const counts = useMemo(() =>
    TABS.reduce((acc, t) => {
      acc[t.id] = pickups.filter((p) => t.statuses.includes(p.status)).length;
      return acc;
    }, {}),
  [pickups]);

  const totalKg   = pickups.filter((p) => p.status === "COMPLETED").reduce((s, p) => s + (Number(p.estimatedWeight) || 0), 0);
  const revenue   = pickups.filter((p) => p.status === "COMPLETED").reduce((s, p) => s + (Number(p.baseAmount) || 0), 0);

  const handleComplete = async (pickup) => {
    try {
      await updatePickupStatus(pickup.id, "COMPLETED");
      toast.success("Marked as Completed ✅");
    } catch { toast.error("Failed"); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-green-800 to-teal-800 px-4 pt-6 pb-24 relative overflow-hidden">
        <div className="relative max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-emerald-300 text-xs font-semibold uppercase tracking-wider">HQ / Admin</p>
              <h1 className="text-white text-2xl font-extrabold mt-0.5">RecycleIt Dashboard</h1>
            </div>
            <button onClick={logout}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl border border-white/20 transition">
              Logout
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total",     value: pickups.length,                icon: "📋", color: "from-white/20 to-white/10" },
              { label: "Pending",   value: counts["new"] || 0,            icon: "📥", color: "from-amber-400/30 to-amber-500/20" },
              { label: "KG Collected", value: `${totalKg.toFixed(1)} kg`, icon: "⚖️", color: "from-teal-400/30 to-teal-500/20" },
              { label: "Revenue",   value: `₹${revenue.toLocaleString("en-IN")}`, icon: "💰", color: "from-emerald-400/30 to-emerald-500/20" },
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
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                tab === t.id ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}>
              {t.icon} {t.label}
              {counts[t.id] > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                  tab === t.id ? "bg-white/30 text-white" : "bg-emerald-100 text-emerald-700"
                }`}>{counts[t.id]}</span>
              )}
            </button>
          ))}
        </div>

        {tab === "collectors" ? (
          <CollectorsList
            collectors={collectors}
            loading={collLoading}
            onAdd={() => setShowAddColl(true)}
          />
        ) : tab === "stock" ? (
          <BulkSaleView memberId={currentUser?.uid} memberName={currentUser?.displayName || "Member"} />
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
            <p className="font-semibold text-gray-600">No {TABS.find((t) => t.id === tab)?.label} requests</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {tabPickups.map((p) => (
              <PickupCard
                key={p.id} pickup={p}
                onOffer={setOfferPickup}
                onAssign={setAssignPickup}
                onResolve={setResolvePickup}
                onComplete={handleComplete}
              />
            ))}
          </div>
        )}
      </div>

      {offerPickup   && <OfferModal   pickup={offerPickup}  onClose={() => setOfferPickup(null)}  onSent={() => {}} />}
      {assignPickup  && <AssignModal  pickup={assignPickup} collectors={collectors} onClose={() => setAssignPickup(null)} onAssigned={() => {}} />}
      {resolvePickup && <ResolveModal pickup={resolvePickup} onClose={() => setResolvePickup(null)} onResolved={() => {}} />}
      {showAddColl   && <AddCollectorModal onClose={() => setShowAddColl(false)} onAdded={refreshCollectors} />}
    </div>
  );
}
