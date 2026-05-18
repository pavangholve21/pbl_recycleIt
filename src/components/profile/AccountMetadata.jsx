import React from "react";

export default function AccountMetadata({ role, joinDate, lastActivity }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-8">
      <h3 className="text-xl font-semibold text-gray-900">Account Metadata</h3>
      <div className="mt-6 grid grid-cols-1 gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">Account Role</span>
          <span className="text-sm font-medium text-gray-900">{role || "—"}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">Join Date</span>
          <span className="text-sm font-medium text-gray-900">{joinDate || "—"}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">Last Activity</span>
          <span className="text-sm font-medium text-gray-900">{lastActivity || "—"}</span>
        </div>
      </div>
    </div>
  );
}
