import React from "react";
import { UserIcon, CheckBadgeIcon } from "@heroicons/react/24/outline";

export default function ProfileHeader({ name, role, userId }) {
  const initial = name ? name.charAt(0).toUpperCase() : "U";

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8">
      <div className="flex flex-col items-center text-center">
        <div className="w-28 h-28 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-lg">
          <span className="text-4xl font-bold text-white">{initial}</span>
        </div>
        <h2 className="mt-5 text-2xl font-semibold text-gray-900">{name || "User"}</h2>
        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-green-100 text-green-800 px-4 py-1 text-sm font-medium">
            <CheckBadgeIcon className="w-4 h-4" />
            {role || "Member"}
          </span>
        </div>
        <p className="mt-2 text-sm text-gray-500">ID: {userId || "—"}</p>
      </div>
    </div>
  );
}
