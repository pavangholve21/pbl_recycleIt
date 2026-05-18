import React, { useEffect, useState, useRef } from "react";
import { db, auth } from "../../../firebase/config";
import { collection, query, where, onSnapshot, orderBy, doc, getDoc } from "firebase/firestore";
import { assignPickupToCenter, updatePickupStatus } from "../../../services/pickupService";
import { useAuth } from "../../../context/AuthContext";
import toast from "react-hot-toast";

const NewPickups = () => {
  const { currentUser } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [centerId, setCenterId] = useState(null);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    const fetchCenterIdAndPickups = async () => {
      if (!auth.currentUser) return;

      try {
        const userRef = doc(db, "users", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          console.error("User document not found");
          setLoading(false);
          return;
        }

        const centerId = userSnap.data().centerId;
        console.log("Center ID:", centerId);
        setCenterId(centerId);

        if (!centerId) {
          console.error("Center ID not found in user document");
          setLoading(false);
          return;
        }

        const q = query(
          collection(db, "pickups"),
          where("centerId", "==", centerId),
          orderBy("createdAt", "desc")
        );

        unsubscribeRef.current = onSnapshot(q, (snapshot) => {
          const pickups = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));

          const newPickups = pickups.filter(p => p.status === "PENDING");
          setPickups(newPickups);
          setLoading(false);
        });
      } catch (error) {
        console.error("Error fetching center pickups:", error);
        setLoading(false);
      }
    };

    fetchCenterIdAndPickups();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, []);

  const acceptPickup = async (pickupId) => {
    if (!centerId) {
      toast.error("Center ID not available");
      return;
    }
    const pickupPin = Math.floor(1000 + Math.random() * 9000).toString(); // Generate 4-digit pin
    try {
      await assignPickupToCenter(pickupId, centerId, pickupPin);
      toast.success(`Pickup accepted. PIN: ${pickupPin}`);
    } catch (error) {
      console.error("Error accepting pickup:", error);
      toast.error("Failed to accept pickup");
    }
  };

  const rejectPickup = async (pickupId) => {
    const confirmed = window.confirm("Reject this pickup?");
    if (!confirmed) return;

    try {
      await updatePickupStatus(pickupId, "REJECTED");
      toast.success("Pickup rejected");
    } catch (error) {
      console.error("Error rejecting pickup:", error);
      toast.error("Failed to reject pickup");
    }
  };

  if (loading) {
    return <div className="p-6">Loading pickups...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">New Pickups</h1>

      {pickups.length === 0 ? (
        <p className="text-text-secondary">No new pickups.</p>
      ) : (
        <div className="space-y-4">
          {pickups.map((pickup) => (
            <div key={pickup.id} className="bg-white shadow rounded-xl p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
                <div>
                  <p className="text-sm text-text-secondary">User Name</p>
                  <p>{pickup.userName || pickup.userId || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-text-secondary">Contact</p>
                  <p>{pickup.userContact || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-text-secondary">Type</p>
                  <p>{pickup.type || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-text-secondary">Estimated Weight</p>
                  <p>{pickup.estimatedWeight || "-"} kg</p>
                </div>
                <div>
                  <p className="text-sm text-text-secondary">Address</p>
                  <p>{pickup.address || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-text-secondary">Description</p>
                  <p>{pickup.description || "-"}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-sm text-text-secondary">Created At</p>
                  <p>
                    {pickup.createdAt?.toDate?.()?.toLocaleString() || pickup.createdAt || "-"}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedPickup(pickup)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl"
                >
                  View Details
                </button>
                <button
                  onClick={() => acceptPickup(pickup.id)}
                  className="bg-green-600 text-white px-4 py-2 rounded-xl"
                >
                  Accept
                </button>
                <button
                  onClick={() => rejectPickup(pickup.id)}
                  className="bg-red-600 text-white px-4 py-2 rounded-xl"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPickup && (
        <div className="mt-8 bg-card p-6 rounded-2xl shadow-soft">
          <h2 className="text-xl font-bold mb-4">Pickup Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-text-secondary">User Name</p>
              <p>{selectedPickup.userName || selectedPickup.userId}</p>
            </div>
            <div>
              <p className="text-sm text-text-secondary">Contact</p>
              <p>{selectedPickup.userContact}</p>
            </div>
            <div>
              <p className="text-sm text-text-secondary">Type</p>
              <p>{selectedPickup.type}</p>
            </div>
            <div>
              <p className="text-sm text-text-secondary">Estimated Weight</p>
              <p>{selectedPickup.estimatedWeight} kg</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-sm text-text-secondary">Address</p>
              <p>{selectedPickup.address}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-sm text-text-secondary">Description</p>
              <p>{selectedPickup.description}</p>
            </div>
            {selectedPickup.extraDetails && (
              <div className="md:col-span-2">
                <p className="text-sm text-text-secondary">Extra Details</p>
                <p>{JSON.stringify(selectedPickup.extraDetails, null, 2)}</p>
              </div>
            )}
          </div>
          <div className="mt-4">
            <button
              onClick={() => setSelectedPickup(null)}
              className="bg-gray-200 text-text-primary px-4 py-2 rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewPickups;
