import React from "react";
import { useAuth } from "../context/AuthContext";
import UserDashboard    from "../components/dashboards/user/UserDashboard";
import MemberDashboard  from "../components/dashboards/member/MemberDashboard";
import CenterDashboard  from "../components/dashboards/center/CenterDashboard";
import CollectorDashboard from "../components/dashboards/collector/CollectorDashboard";

export default function DashboardRouter() {
  const { userRole, collectorSession } = useAuth();

  if (collectorSession?.role === "collector") return <CollectorDashboard />;

  switch (userRole) {
    case "user":   return <UserDashboard />;
    case "member": return <MemberDashboard />;
    case "center": return <CenterDashboard />;
    default:
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <p className="text-4xl mb-4">🔒</p>
            <p className="text-gray-600 font-semibold">Access Denied</p>
            <p className="text-gray-400 text-sm mt-1">Your account role is not configured.</p>
          </div>
        </div>
      );
  }
}
