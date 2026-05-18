import {
  collection,
  query,
  where,
  orderBy,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  onSnapshot,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";

const PICKUPS_COLLECTION = "pickups";
const NOTIFICATIONS_COLLECTION = "notifications";

// ─── CREATE ───────────────────────────────────────────────────────────────────
// status stored as "PENDING" (Android-native format).
// The web normalizer maps PENDING → PENDING_REVIEW for display, so both
// platforms read/display the same way.  Fields that are not yet assigned are
// omitted entirely (not stored as null) so Android's Firestore queries match.
export const createPickup = async (data) => {
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  const docRef = await addDoc(collection(db, PICKUPS_COLLECTION), {
    userId:          data.userId       || "",
    userName:        data.userName     || "",
    userContact:     data.userContact  || "",
    phone:           data.userContact  || "",   // Android reads "phone" field
    category:        data.category     || data.type || "",
    type:            data.type         || data.category || "",
    address:         data.address      || "",
    area:            data.area         || "",
    estimatedWeight: Number(data.estimatedWeight) || 0,
    description:     data.description  || "",
    imageUrl:        data.imageUrl     || "",
    preferredDate:   data.preferredDate || "",
    preferredTime:   data.preferredTime || "",
    // "PENDING_REVIEW" is the exact status string the Android app writes and queries.
    // AvailablePickupsFragment queries: .whereEqualTo("status", "PENDING_REVIEW")
    status:          "PENDING_REVIEW",
    baseAmount:      0,
    userAmount:      0,
    memberMargin:    0,
    pickupPin:       pin,
    // Unassigned fields are intentionally omitted (not set to null) so that
    // Android Firestore queries behave identically to Android-created docs.
    createdAt:       serverTimestamp(),
    updatedAt:       serverTimestamp(),
  });
  return { id: docRef.id, pin };
};

// ─── READ ─────────────────────────────────────────────────────────────────────
export const getAllPickups = (callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => normalizePickup(d.id, d.data())));
  });
};

export const getUserPickups = (userId, callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const data = snap.docs
      .map((d) => normalizePickup(d.id, d.data()))
      .sort((a, b) => (b._createdMs || 0) - (a._createdMs || 0));
    callback(data);
  });
};

export const getCenterPickups = (centerId, callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), where("centerId", "==", centerId));
  return onSnapshot(q, (snap) => {
    const data = snap.docs
      .map((d) => normalizePickup(d.id, d.data()))
      .sort((a, b) => (b._createdMs || 0) - (a._createdMs || 0));
    callback(data);
  });
};

export const getMemberPickups = (memberId, callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), where("memberId", "==", memberId));
  return onSnapshot(q, (snap) => {
    const data = snap.docs
      .map((d) => normalizePickup(d.id, d.data()))
      .sort((a, b) => (b._createdMs || 0) - (a._createdMs || 0));
    callback(data);
  });
};

export const getCollectorPickups = (collectorId, callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), where("collectorId", "==", collectorId));
  return onSnapshot(q, (snap) => {
    const data = snap.docs
      .map((d) => normalizePickup(d.id, d.data()))
      .sort((a, b) => (b._createdMs || 0) - (a._createdMs || 0));
    callback(data);
  });
};

export const getUserNotifications = (userId, callback) => {
  const q = query(collection(db, NOTIFICATIONS_COLLECTION), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const data = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    callback(data);
  });
};

export const getCollectors = async () => {
  const snap = await getDocs(collection(db, "collectors"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const addCollector = async ({ name, email, phone, password }) => {
  const ref = await addDoc(collection(db, "collectors"), {
    name:      name.trim(),
    email:     email.trim().toLowerCase(),
    username:  email.trim().toLowerCase(),
    phone:     phone.trim(),
    password:  password,
    status:    "active",
    createdAt: serverTimestamp(),
  });
  return ref.id;
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────
export const updatePickupStatus = async (id, status, extraData = {}) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status,
    updatedAt: serverTimestamp(),
    ...extraData,
  });
};

export const sendOffer = async (id, baseAmount, memberMargin, userAmount) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "OFFER_SENT",
    baseAmount: Number(baseAmount),
    memberMargin: Number(memberMargin),
    userAmount: Number(userAmount),
    updatedAt: serverTimestamp(),
  });
};

export const acceptOffer = async (id) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "USER_ACCEPTED",
    updatedAt: serverTimestamp(),
  });
};

export const rejectOffer = async (id) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "REJECTED",
    updatedAt: serverTimestamp(),
  });
};

export const assignCollector = async (id, collectorId, collectorName, scheduledDate, scheduledTime) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    collectorId,
    collectorName,
    scheduledDate: scheduledDate || "",
    scheduledTime: scheduledTime || "",
    // "PICKUP_SCHEDULED" is the exact status Android's CollectorDashboardActivity
    // isPendingStatus() checks for — it shows the pickup in the "To Pick" tab.
    status: "PICKUP_SCHEDULED",
    updatedAt: serverTimestamp(),
  });
};

export const verifyPickupPin = async (id, enteredPin, storedPin) => {
  if (String(enteredPin) !== String(storedPin)) {
    throw new Error("PIN does not match");
  }
  const now = new Date();
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "PICKED_UP",
    pickedUpDate: now.toLocaleDateString("en-IN"),
    pickedUpTime: now.toLocaleTimeString("en-IN"),
    updatedAt: serverTimestamp(),
  });
};

export const reportMismatch = async (id, note) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    // "MISMATCH_REPORTED" is the exact string Android's isMismatchStatus() checks for.
    status: "MISMATCH_REPORTED",
    mismatchNote: note,
    updatedAt: serverTimestamp(),
  });
};

export const resolveMismatch = async (id, correctedAmount, memberMargin, userAmount) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "OFFER_SENT",
    baseAmount: Number(correctedAmount),
    memberMargin: Number(memberMargin),
    userAmount: Number(userAmount),
    mismatchNote: null,
    updatedAt: serverTimestamp(),
  });
};

export const assignPickupToMember = async (id, memberId, memberName = "") => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    memberId,
    assignedMemberId:   memberId,
    assignedMemberName: memberName,
    status: "ASSIGNED_TO_MEMBER",
    updatedAt: serverTimestamp(),
  });
};

export const assignPickupToCenter = async (id, centerId, pickupPin) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    centerId,
    pickupPin,
    status: "ACCEPTED_BY_CENTER",
    updatedAt: serverTimestamp(),
  });
};

export const cancelPickup = async (id) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status: "REJECTED",
    cancelledByUser: true,
    updatedAt: serverTimestamp(),
  });
};

// ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
export const createNotification = async (userId, message, pickupId = null) => {
  await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
    userId, message, pickupId, read: false, createdAt: serverTimestamp(),
  });
};

export const markNotificationRead = async (notifId) => {
  await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, notifId), { read: true });
};

// ─── NORMALIZER ───────────────────────────────────────────────────────────────
export const normalizePickup = (id, data) => {
  let status = data.status || "PENDING_REVIEW";

  // Map Android-native / legacy status strings → canonical web display names
  // These must stay in sync with the Android source status constants.
  if (status === "PENDING")              status = "PENDING_REVIEW";   // legacy web
  if (status === "ASSIGNED_TO_CENTER")   status = "ACCEPTED_BY_CENTER";
  if (status === "PICKUP_SCHEDULED")     status = "ASSIGNED_TO_COLLECTOR"; // Android: assigned to collector
  if (status === "MISMATCH_REPORTED")    status = "MISMATCH";              // Android: collector mismatch
  if (status === "COLLECTED")            status = "PICKED_UP";             // Android: collector swipe-left

  const assignedMemberId   = data.assignedMemberId   || data.memberId        || null;
  const assignedMemberName = data.assignedMemberName || data.memberName      || null;
  const type = data.type || data.category || "—";

  return {
    id,
    _createdMs: data.createdAt?.toMillis?.() ?? 0,

    userId:      data.userId      || "",
    userName:    data.userName    || "",
    userContact: data.userContact || "",

    category:        data.category        || "",
    type,
    estimatedWeight: data.estimatedWeight ?? null,
    description:     data.description     || "",
    extraDetails:    data.extraDetails    || null,
    imageUrl:        data.imageUrl        || null,

    address: data.address || "",
    area:    data.area    || "",

    preferredDate: data.preferredDate || "",
    preferredTime: data.preferredTime || "",
    scheduledDate: data.scheduledDate || "",
    scheduledTime: data.scheduledTime || "",

    status,

    baseAmount:   data.baseAmount   ?? 0,
    userAmount:   data.userAmount   ?? 0,
    memberMargin: data.memberMargin ?? 0,

    centerId:           data.centerId    || null,
    memberId:           data.memberId    || null,
    assignedMemberId,
    assignedMemberName,
    collectorId:        data.collectorId  || null,
    collectorName:      data.collectorName || null,
    pickupPin:          data.pickupPin   || null,
    pickedUpDate:       data.pickedUpDate || null,
    pickedUpTime:       data.pickedUpTime || null,
    mismatchNote:       data.mismatchNote || null,

    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
};

// ─── STATUS HELPERS ───────────────────────────────────────────────────────────
export const STATUS_LABELS = {
  PENDING_REVIEW:       "Pending Review",
  OFFER_SENT:           "Offer Sent",
  USER_ACCEPTED:        "Accepted",
  ASSIGNED_TO_MEMBER:   "Assigned",
  ASSIGNED_TO_COLLECTOR:"Out for Pickup",
  ACCEPTED_BY_CENTER:   "At Center",
  IN_PROGRESS:          "In Progress",
  PICKED_UP:            "Picked Up",
  MISMATCH:             "Mismatch",
  COMPLETED:            "Completed",
  REJECTED:             "Rejected/Cancelled",
};

export const STATUS_COLORS = {
  PENDING_REVIEW:        "bg-amber-100 text-amber-700 border-amber-200",
  OFFER_SENT:            "bg-blue-100 text-blue-700 border-blue-200",
  USER_ACCEPTED:         "bg-teal-100 text-teal-700 border-teal-200",
  ASSIGNED_TO_MEMBER:    "bg-violet-100 text-violet-700 border-violet-200",
  ASSIGNED_TO_COLLECTOR: "bg-indigo-100 text-indigo-700 border-indigo-200",
  ACCEPTED_BY_CENTER:    "bg-sky-100 text-sky-700 border-sky-200",
  IN_PROGRESS:           "bg-orange-100 text-orange-700 border-orange-200",
  PICKED_UP:             "bg-lime-100 text-lime-700 border-lime-200",
  MISMATCH:              "bg-rose-100 text-rose-700 border-rose-200",
  COMPLETED:             "bg-emerald-100 text-emerald-700 border-emerald-200",
  REJECTED:              "bg-gray-100 text-gray-600 border-gray-200",
};
