import React, { useEffect, useState } from "react";
import { db } from "../../../firebase/config";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "../../../context/AuthContext";

const CenterAnalytics = () => {
  const { currentUser } = useAuth();
  const [analytics, setAnalytics] = useState({
    totalRequests: 0,
    acceptedRequests: 0,
    rejectedRequests: 0,
    completedPickups: 0,
    totalRevenue: 0,
    averagePricePerKg: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const q = query(
          collection(db, "pickups"),
          where("centerId", "==", currentUser.uid)
        );
        const snapshot = await getDocs(q);
        const requests = snapshot.docs.map((doc) => doc.data());

        const totalRequests = requests.length;
        const acceptedRequests = requests.filter((r) => r.status === "ACCEPTED_BY_CENTER" || r.status === "ASSIGNED" || r.status === "PICKED" || r.status === "IN_TRANSIT" || r.status === "COMPLETED").length;
        const rejectedRequests = requests.filter((r) => r.status === "REJECTED").length;
        const completedPickups = requests.filter((r) => r.status === "COMPLETED").length;

        let totalRevenue = 0;
        let totalWeight = 0;
        requests.forEach((r) => {
          if (r.status === "COMPLETED" && r.centerPrice) {
            totalRevenue += r.centerPrice.estimatedPrice || 0;
            totalWeight += r.estimatedWeight || r.formData?.weight || 0;
          }
        });

        const averagePricePerKg = totalWeight > 0 ? totalRevenue / totalWeight : 0;

        setAnalytics({
          totalRequests,
          acceptedRequests,
          rejectedRequests,
          completedPickups,
          totalRevenue,
          averagePricePerKg,
        });
      } catch (error) {
        console.error("Error fetching analytics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [currentUser.uid]);

  if (loading) {
    return <div className="p-6">Loading analytics...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Center Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Total Requests Handled</h3>
          <p className="text-2xl font-bold text-blue-600">{analytics.totalRequests}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Accepted Requests</h3>
          <p className="text-2xl font-bold text-green-600">{analytics.acceptedRequests}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Rejected Requests</h3>
          <p className="text-2xl font-bold text-red-600">{analytics.rejectedRequests}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Completed Pickups</h3>
          <p className="text-2xl font-bold text-purple-600">{analytics.completedPickups}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Total Revenue</h3>
          <p className="text-2xl font-bold text-yellow-600">₹{analytics.totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-white shadow rounded-xl p-4">
          <h3 className="text-lg font-semibold mb-2">Average Price per Kg</h3>
          <p className="text-2xl font-bold text-indigo-600">₹{analytics.averagePricePerKg.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

export default CenterAnalytics;