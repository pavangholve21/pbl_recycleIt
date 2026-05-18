import React, { useEffect, useState, useRef } from "react";
import { db, auth } from "../../../firebase/config";
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc, getDoc } from "firebase/firestore";
import { useAuth } from "../../../context/AuthContext";
import toast from "react-hot-toast";

const ActiveOrders = () => {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    const fetchCenterIdAndOrders = async () => {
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

          const activeOrders = pickups.filter(p =>
            ["ACCEPTED_BY_CENTER", "ASSIGNED_TO_MEMBER", "IN_PROGRESS"].includes(p.status)
          );

          setOrders(activeOrders);
          setLoading(false);
        });
      } catch (error) {
        console.error("Error fetching active orders:", error);
        toast.error("Failed to load orders");
        setLoading(false);
      }
    };

    fetchCenterIdAndOrders();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, []);

  const markCompleted = async (orderId) => {
    const confirmed = window.confirm("Mark this order as completed?");
    if (!confirmed) return;

    try {
      await updateDoc(doc(db, "pickups", orderId), {
        status: "COMPLETED",
        completedAt: new Date(),
      });
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      toast.success("Order marked as completed");
    } catch (error) {
      console.error("Error updating order:", error);
      toast.error("Failed to update order");
    }
  };

  if (loading) {
    return <div className="p-6">Loading orders...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Active Orders</h1>

      {orders.length === 0 ? (
        <p className="text-text-secondary">No active orders.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full bg-white shadow rounded-xl">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">User</th>
                <th className="px-4 py-2 text-left">Type</th>
                <th className="px-4 py-2 text-left">Weight (kg)</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Accepted At</th>
                <th className="px-4 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="px-4 py-2">
                    {order.userName || order.userId}
                  </td>
                  <td className="px-4 py-2">
                    {order.type || order.category}
                  </td>
                  <td className="px-4 py-2">
                    {order.estimatedWeight ?? order.formData?.weight ?? "-"}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      order.status === "ACCEPTED_BY_CENTER" ? "bg-yellow-100 text-yellow-800" :
                      order.status === "ASSIGNED" ? "bg-blue-100 text-blue-800" :
                      order.status === "PICKED" ? "bg-purple-100 text-purple-800" :
                      "bg-gray-100 text-gray-800"
                    }`}>
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {order.acceptedAt?.toDate?.()?.toLocaleDateString() || "-"}
                  </td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => markCompleted(order.id)}
                      className="bg-green-600 text-white px-3 py-1 rounded-xl text-sm"
                    >
                      Mark Completed
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ActiveOrders;