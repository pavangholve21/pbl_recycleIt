import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { getUserPickups } from "../../../services/pickupService";

const TransactionHistory = () => {
  const { currentUser } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUserPickups(currentUser.uid, (data) => {
      setTransactions(data.filter((p) => p.status === "COMPLETED"));
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const totalEarnings = transactions.reduce((s, t) => s + (Number(t.userAmount) || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-gray-400">
        <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
        </svg>
        Loading transactions…
      </div>
    );
  }

  return (
    <div>
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl p-4 text-white">
          <p className="text-xs text-emerald-100">Total Transactions</p>
          <p className="text-3xl font-bold mt-1">{transactions.length}</p>
        </div>
        <div className="bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl p-4 text-white">
          <p className="text-xs text-teal-100">Total Earnings</p>
          <p className="text-3xl font-bold mt-1">₹{totalEarnings.toFixed(2)}</p>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 text-gray-400">
          <p className="text-4xl mb-2">💳</p>
          <p className="font-medium">No completed transactions yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {["ID", "Type", "Weight", "Amount", "Date", "Status"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {transactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{txn.id.slice(0, 10)}…</td>
                    <td className="px-4 py-3 font-medium text-gray-700">{txn.type || "—"}</td>
                    <td className="px-4 py-3 text-gray-600">{txn.estimatedWeight ? `${txn.estimatedWeight} kg` : "—"}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {txn.userAmount ? `₹${txn.userAmount}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {txn.createdAt?.toDate?.()?.toLocaleDateString() || txn.preferredDate || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                        Completed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionHistory;