import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase/config";

const PICKUPS_COLLECTION = "pickups";
const NOTIFICATIONS_COLLECTION = "notifications";

// ─── CREATE ───────────────────────────────────────────────────────────────────
export const createPickup = async (data) => {
  const docRef = await addDoc(collection(db, PICKUPS_COLLECTION), {
    ...data,
    status: "PENDING",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

// ─── READ – real-time ─────────────────────────────────────────────────────────
export const getAllPickups = (callback) => {
  const q = query(collection(db, PICKUPS_COLLECTION), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
};

export const getUserPickups = (userId, callback) => {
  const q = query(
    collection(db, PICKUPS_COLLECTION),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
};

export const getCenterPickups = (centerId, callback) => {
  const q = query(
    collection(db, PICKUPS_COLLECTION),
    where("centerId", "==", centerId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
};

export const getMemberPickups = (memberId, callback) => {
  const q = query(
    collection(db, PICKUPS_COLLECTION),
    where("assignedMemberId", "==", memberId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
};

export const getUserNotifications = (userId, callback) => {
  const q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────

/**
 * Update pickup status + optional extra fields (e.g. assignedMemberId, assignedMemberName).
 * @param {string} id - Pickup document ID
 * @param {string} status - New status string
 * @param {object} extraData - Additional fields to merge (optional)
 */
export const updatePickupStatus = async (id, status, extraData = {}) => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    status,
    updatedAt: serverTimestamp(),
    ...extraData,
  });
};

export const assignPickupToMember = async (id, memberId, memberName = "") => {
  await updateDoc(doc(db, PICKUPS_COLLECTION, id), {
    assignedMemberId: memberId,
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
    userId,
    message,
    pickupId,
    read: false,
    createdAt: serverTimestamp(),
  });
};

export const markNotificationRead = async (notifId) => {
  await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, notifId), { read: true });
};