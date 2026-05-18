import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { db } from "../../../firebase/config";
import { collection, query, where, onSnapshot } from "firebase/firestore";

const PickupTracking = () => {
  const { currentUser } = useAuth();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, "pickups"),
      where("userId", "==", currentUser.uid)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        setPickups(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching pickups:", error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [currentUser]);

  const getStatusProgress = (status) => {
    const statuses = ["Requested", "Accepted", "Pickup Scheduled", "Completed"];
    const index = statuses.indexOf(status);
    return ((index + 1) / statuses.length) * 100;
  };

  if (loading) {
    return <div className="p-6">Loading pickups...</div>;
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Pickup Tracking</h2>

      {pickups.length === 0 ? (
        <p>No active pickups.</p>
      ) : (
        <div className="space-y-4">
          {pickups.map((pickup) => (
            <div key={pickup.id} className="bg-white p-6 rounded-lg shadow">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-sm text-gray-600">Pickup ID</p>
                  <p className="font-semibold">{pickup.id}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Waste Type</p>
                  <p className="font-semibold">{pickup.wasteType}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Assigned Recycler</p>
                  <p className="font-semibold">{pickup.assignedRecycler}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Pickup Date</p>
                  <p className="font-semibold">{pickup.pickupDate}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-2">Status: {pickup.status}</p>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${getStatusProgress(pickup.status)}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>Requested</span>
                  <span>Accepted</span>
                  <span>Scheduled</span>
                  <span>Completed</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PickupTracking;