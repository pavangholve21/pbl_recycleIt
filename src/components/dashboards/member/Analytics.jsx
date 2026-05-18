import React, { useEffect, useState } from "react";
import { db } from "../../../firebase/config";
import { collection, getDocs } from "firebase/firestore";

const Analytics = () => {
  const [stats, setStats] = useState({
    totalRequests: 0,
    completedPickups: 0,
    activePickups: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [pickupsSnap] = await Promise.all([
          getDocs(collection(db, "pickups")),
        ]);

        const pickups = pickupsSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const completedPickups = pickups.filter((p) => p.status === "COMPLETED");
        const activePickups = pickups.filter((p) => p.status !== "COMPLETED");
        const totalRevenue = completedPickups.reduce(
          (sum, p) => sum + (Number(p.baseAmount) || 0),
          0
        );

        setStats({
          totalRequests: pickupsSnap.size,
          completedPickups: completedPickups.length,
          activePickups: activePickups.length,
          totalRevenue,
        });
      } catch (error) {
        console.error("Error fetching analytics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="p-6">Loading analytics...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card p-6 rounded-2xl shadow-soft">
          <p className="text-text-secondary">Total Requests</p>
          <p className="text-3xl font-bold">{stats.totalRequests}</p>
        </div>
        <div className="bg-card p-6 rounded-2xl shadow-soft">
          <p className="text-text-secondary">Completed Pickups</p>
          <p className="text-3xl font-bold">{stats.completedPickups}</p>
        </div>
        <div className="bg-card p-6 rounded-2xl shadow-soft">
          <p className="text-text-secondary">Active Pickups</p>
          <p className="text-3xl font-bold">{stats.activePickups}</p>
        </div>
        <div className="bg-card p-6 rounded-2xl shadow-soft">
          <p className="text-text-secondary">Total Revenue</p>
          <p className="text-3xl font-bold">₹{stats.totalRevenue.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

export default Analytics;