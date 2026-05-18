import React from "react";
import { EnvelopeIcon, PhoneIcon, MapPinIcon } from "@heroicons/react/24/outline";

export default function ProfileInfo({ profile, onEdit, onChangePassword, editing, onSave, onCancel, onChange }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-8">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Profile Information</h3>
          <p className="text-sm text-gray-500 mt-1">Manage your personal information.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onChangePassword}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-green-200 text-green-700 bg-white hover:bg-green-50 transition"
          >
            <span>Change Password</span>
          </button>
          <button
            onClick={editing ? onSave : onEdit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-600 text-white hover:bg-green-700 transition"
          >
            {editing ? "Save" : "Edit Profile"}
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6">
        <div className="flex items-center gap-3">
          <EnvelopeIcon className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="text-sm text-gray-900">{profile.email || "—"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PhoneIcon className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-xs text-gray-500">Phone</p>
            {editing ? (
              <input
                name="phone"
                value={profile.phone || ""}
                onChange={onChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            ) : (
              <p className="text-sm text-gray-900">{profile.phone || "—"}</p>
            )}
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPinIcon className="w-5 h-5 text-green-600 mt-1" />
          <div className="w-full">
            <p className="text-xs text-gray-500">Primary Pickup Address</p>
            {editing ? (
              <textarea
                name="address"
                value={profile.address || ""}
                onChange={onChange}
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            ) : (
              <p className="text-sm text-gray-900">{profile.address || "—"}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MapPinIcon className="w-5 h-5 text-green-600" />
          <div>
            <p className="text-xs text-gray-500">Member Since</p>
            <p className="text-sm text-gray-900">{profile.createdAt || "—"}</p>
          </div>
        </div>
      </div>

      {editing && (
        <div className="mt-6 flex gap-3">
          <button
            onClick={onSave}
            className="flex-1 bg-green-600 text-white py-2 rounded-lg"
          >
            Save Changes
          </button>
          <button
            onClick={onCancel}
            className="flex-1 bg-gray-100 text-gray-800 py-2 rounded-lg"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
