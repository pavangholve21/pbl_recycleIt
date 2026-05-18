import React, { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import { getUserNotifications, markNotificationRead } from "../../../services/pickupService";

const Notifications = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = getUserNotifications(currentUser.uid, (data) => {
      setNotifications(data);
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const handleRead = async (id) => {
    try { await markNotificationRead(id); } catch { /* silent */ }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-5">
        <h2 className="text-xl font-bold text-gray-800">Notifications</h2>
        {unreadCount > 0 && (
          <span className="bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
            {unreadCount} new
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-3 py-10 text-gray-400">
          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading notifications…
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
          <p className="text-4xl mb-2">🔔</p>
          <p className="font-medium">No notifications yet</p>
          <p className="text-sm mt-1">You'll see status updates here as your pickups are processed.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.read && handleRead(n.id)}
              className={`flex items-start gap-3 p-4 rounded-xl border transition cursor-pointer ${
                n.read
                  ? "bg-white border-gray-100 opacity-60"
                  : "bg-emerald-50 border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              <span className="text-xl mt-0.5">{n.read ? "📭" : "🔔"}</span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${n.read ? "text-gray-500" : "text-gray-800 font-medium"}`}>
                  {n.message}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {n.createdAt?.toDate?.()?.toLocaleString() || "Just now"}
                </p>
              </div>
              {!n.read && (
                <span className="shrink-0 w-2 h-2 mt-1.5 rounded-full bg-emerald-500" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;