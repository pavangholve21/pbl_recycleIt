import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { MEMBER_REQUEST_STATUS } from "./constants";

/**
 * Get available pickup requests (status: pending)
 */
export const getAvailableRequests = async () => {
  try {
    const q = query(
      collection(db, "requests"),
      where("status", "==", MEMBER_REQUEST_STATUS.PENDING)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error("Error fetching available requests:", error);
    throw error;
  }
};

/**
 * Accept a pickup request
 * Updates status to assigned and sets memberId
 */
export const acceptPickup = async (requestId, memberId) => {
  try {
    const requestRef = doc(db, "requests", requestId);
    await updateDoc(requestRef, {
      status: MEMBER_REQUEST_STATUS.ASSIGNED,
      memberId: memberId,
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error("Error accepting pickup:", error);
    throw error;
  }
};

/**
 * Get pickups assigned to a member
 */
export const getAssignedPickups = async (memberId) => {
  try {
    const q = query(
      collection(db, "requests"),
      where("memberId", "==", memberId),
      where("status", "in", [
        MEMBER_REQUEST_STATUS.ASSIGNED,
        MEMBER_REQUEST_STATUS.PICKED,
      ])
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error("Error fetching assigned pickups:", error);
    throw error;
  }
};

/**
 * Update pickup status
 * assigned -> picked -> completed
 */
export const updatePickupStatus = async (requestId, newStatus) => {
  try {
    const requestRef = doc(db, "requests", requestId);
    await updateDoc(requestRef, {
      status: newStatus,
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error("Error updating pickup status:", error);
    throw error;
  }
};

/**
 * Get member earnings from completed pickups
 */
export const getMemberEarnings = async (memberId) => {
  try {
    const q = query(
      collection(db, "requests"),
      where("memberId", "==", memberId),
      where("status", "==", MEMBER_REQUEST_STATUS.COMPLETED)
    );
    const snapshot = await getDocs(q);
    const earnings = [];

    for (const docSnap of snapshot.docs) {
      const request = { id: docSnap.id, ...docSnap.data() };
      const margin = await getMarginForCategory(request.category);
      const memberEarning = request.price - calculateMargin(request.price, margin);
      earnings.push({
        ...request,
        memberEarning,
      });
    }

    return earnings;
  } catch (error) {
    console.error("Error fetching member earnings:", error);
    throw error;
  }
};

/**
 * Helper: Get margin config for a category
 */
const getMarginForCategory = async (categoryId) => {
  try {
    const marginRef = doc(db, "margins", categoryId);
    const marginSnap = await getDoc(marginRef);
    return marginSnap.exists() ? marginSnap.data() : null;
  } catch (error) {
    console.error("Error fetching margin:", error);
    return null;
  }
};

/**
 * Helper: Calculate margin amount
 */
const calculateMargin = (price, marginConfig) => {
  if (!marginConfig) return 0;
  let margin = 0;
  if (marginConfig.marginType === "fixed") {
    margin = marginConfig.value;
  } else if (marginConfig.marginType === "percentage") {
    margin = (price * marginConfig.value) / 100;
  }
  // Apply min/max caps
  if (marginConfig.minMargin && margin < marginConfig.minMargin)
    margin = marginConfig.minMargin;
  if (marginConfig.maxMargin && margin > marginConfig.maxMargin)
    margin = marginConfig.maxMargin;
  return margin;
};