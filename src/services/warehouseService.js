import {
  collection, doc, updateDoc, getDocs, query,
  where, onSnapshot, serverTimestamp, setDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";

const BULK_SALES_COL = "bulk_sales";
const CENTERS_COL    = "centers";
const NOTIFS_COL     = "notifications";

const _notify = async (userId, title, message) => {
  const ref = doc(collection(db, NOTIFS_COL));
  await setDoc(ref, {
    userId, title, message, read: false, timestamp: serverTimestamp(),
  });
};

// ─── Load all centers (for center-select UI) ──────────────────────────────────
export const getAllCenters = async () => {
  const snap = await getDocs(collection(db, CENTERS_COL));
  return snap.docs.map((d) => {
    const data = d.data();
    const name =
      data.centerName || data.name || data.center_name || data.email ||
      `Center ${d.id.substring(0, 5)}`;
    return { id: d.id, centerId: data.centerId || d.id, name, ...data };
  });
};

// ─── Member: create bulk sale → send to selected centers ──────────────────────
// Mirrors SelectCentersActivity.sendBulkRequest()
export const createBulkSale = async ({ memberId, memberName, wasteWeights, targetCenterIds }) => {
  const centerStatuses = {};
  targetCenterIds.forEach((cid) => { centerStatuses[cid] = "PENDING"; });
  const ref = doc(collection(db, BULK_SALES_COL));
  await setDoc(ref, {
    memberId,
    memberName,
    wasteWeights,       // Map<string, double> e.g. { "Mobile": 10.5, "Laptop": 50.0 }
    pickupIds:          [],
    targetCenterIds,
    centerOffers:       {},
    centerStatuses,
    finalCenterId:      null,
    status:             "SENT",
    createdAt:          serverTimestamp(),
  });
  for (const centerId of targetCenterIds) {
    await _notify(centerId, "New Bulk Waste Request",
      "A member has sent a new bulk sale request. Tap to view.");
  }
  return ref.id;
};

// ─── Member: listen to own bulk sales ─────────────────────────────────────────
// Mirrors BulkSalesFragment.loadBulkSales()
export const subscribeToMemberBulkSales = (memberId, callback) => {
  const q = query(
    collection(db, BULK_SALES_COL),
    where("memberId", "==", memberId)
  );
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    data.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    callback(data);
  });
};

// ─── Member: accept one center's offer ────────────────────────────────────────
// Mirrors MemberBulkSaleManageActivity.acceptOffer()
export const acceptBulkOffer = async (bulkSaleId, centerId, targetCenterIds) => {
  await updateDoc(doc(db, BULK_SALES_COL, bulkSaleId), {
    finalCenterId: centerId,
    status: "COMPLETED",
  });
  await _notify(centerId, "Bulk Sale Won!", "Your offer was accepted for the bulk inventory.");
  for (const cid of (targetCenterIds || [])) {
    if (cid !== centerId) {
      await _notify(cid, "Bulk Offer Not Selected",
        "The member chose another offer for their bulk waste.");
    }
  }
};

// ─── Member: reject one center's offer ────────────────────────────────────────
// Mirrors MemberBulkSaleManageActivity.rejectOffer()
export const rejectBulkOffer = async (bulkSaleId, centerId) => {
  await updateDoc(doc(db, BULK_SALES_COL, bulkSaleId), {
    [`centerStatuses.${centerId}`]: "MEMBER_REJECTED",
  });
};

// ─── Member: cancel the whole bulk sale ───────────────────────────────────────
export const cancelBulkSale = async (bulkSaleId) => {
  await updateDoc(doc(db, BULK_SALES_COL, bulkSaleId), { status: "CANCELLED" });
};

// ─── Center: listen to bulk sales sent to this center ─────────────────────────
// Mirrors BulkSaleActivity (center browses sales sent to them via targetCenterIds)
export const subscribeToCenterBulkSales = (centerId, callback) => {
  const q = query(
    collection(db, BULK_SALES_COL),
    where("targetCenterIds", "array-contains", centerId)
  );
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    data.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    callback(data);
  });
};

// ─── Center: submit offer (Accept + set price) ────────────────────────────────
// Mirrors BulkSaleDetailActivity.submitOffer()
export const submitCenterOffer = async (bulkSaleId, centerId, offerAmount, memberId) => {
  await updateDoc(doc(db, BULK_SALES_COL, bulkSaleId), {
    [`centerStatuses.${centerId}`]: "ACCEPTED",
    [`centerOffers.${centerId}`]: Number(offerAmount),
  });
  if (memberId) {
    await _notify(memberId, "Bulk Request Accepted",
      `A recycling center has accepted your request and offered ₹${offerAmount}`);
  }
};

// ─── Center: reject bulk sale request ─────────────────────────────────────────
// Mirrors BulkSaleDetailActivity.rejectRequest()
export const rejectCenterBulkSale = async (bulkSaleId, centerId) => {
  await updateDoc(doc(db, BULK_SALES_COL, bulkSaleId), {
    [`centerStatuses.${centerId}`]: "REJECTED",
  });
};
