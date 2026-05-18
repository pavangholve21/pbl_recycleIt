import React, { useEffect, useState, useMemo } from "react";
import { db } from "../../../firebase/config";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import toast from "react-hot-toast";

const ROLE_TABS = [
  { id: "all", label: "All Users", icon: "👥", roles: [] },
  { id: "user", label: "Users", icon: "👤", roles: ["user"] },
  { id: "center", label: "Centers", icon: "🏢", roles: ["center"] },
  { id: "member", label: "Recycler Members", icon: "👷", roles: ["member"] },
];

const ROLE_BADGE = {
  user: "bg-sky-100 text-sky-700 border border-sky-200",
  center: "bg-amber-100 text-amber-700 border border-amber-200",
  member: "bg-violet-100 text-violet-700 border border-violet-200",
};

const ROLE_DOT = {
  user: "bg-sky-400",
  center: "bg-amber-400",
  member: "bg-violet-400",
};

const UserCard = ({ user, onToggleStatus, onChangeRole, onDelete }) => {
  const roleBadge = ROLE_BADGE[user.role] || "bg-gray-100 text-gray-700 border border-gray-200";
  const roleDot = ROLE_DOT[user.role] || "bg-gray-400";
  const isActive = !user.status || user.status === "active";

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
            {(user.name || user.email || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800 text-sm truncate">{user.name || "-"}</p>
            <p className="text-xs text-gray-400 truncate">{user.email || "-"}</p>
          </div>
        </div>

        <span
          className={`mt-1 shrink-0 w-2.5 h-2.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-gray-300"}`}
          title={isActive ? "Active" : "Inactive"}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
        <div>
          <span className="text-gray-400">Phone</span>
          <p className="font-medium text-gray-700">{user.phone || "-"}</p>
        </div>
        <div>
          <span className="text-gray-400">Eco Points</span>
          <p className="font-medium text-emerald-600">{user.ecoPoints ?? 0} pts</p>
        </div>
        <div>
          <span className="text-gray-400">Role</span>
          <span className={`inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full text-xs font-semibold ${roleBadge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${roleDot}`}></span>
            {user.role || "user"}
          </span>
        </div>
        <div>
          <span className="text-gray-400">Status</span>
          <p className={`font-medium ${isActive ? "text-emerald-600" : "text-gray-400"}`}>
            {isActive ? "Active" : "Inactive"}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2">
        <select
          value={user.role || "user"}
          onChange={(e) => onChangeRole(user.id, e.target.value)}
          className="flex-1 min-w-[90px] text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-gray-50 text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          <option value="user">User</option>
          <option value="center">Center</option>
          <option value="member">Recycler Member</option>
        </select>

        <button
          onClick={() => onToggleStatus(user)}
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
            isActive
              ? "bg-amber-100 hover:bg-amber-200 text-amber-700"
              : "bg-emerald-100 hover:bg-emerald-200 text-emerald-700"
          }`}
        >
          {isActive ? "Deactivate" : "Activate"}
        </button>

        <button
          onClick={() => onDelete(user.id)}
          className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-medium transition"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleTab, setRoleTab] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleStatus = async (user) => {
    const newStatus = !user.status || user.status === "active" ? "inactive" : "active";
    await updateDoc(doc(db, "users", user.id), { status: newStatus });
    toast.success(`User ${newStatus}`);
    fetchUsers();
  };

  const changeRole = async (id, role) => {
    await updateDoc(doc(db, "users", id), { role });
    toast.success("Role updated");
    fetchUsers();
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Delete this user? This cannot be undone.")) return;
    await deleteDoc(doc(db, "users", id));
    toast.success("User deleted");
    fetchUsers();
  };

  const countsByTab = useMemo(() => {
    return ROLE_TABS.reduce((acc, tab) => {
      acc[tab.id] = tab.roles.length === 0
        ? users.length
        : users.filter((u) => tab.roles.includes(u.role)).length;
      return acc;
    }, {});
  }, [users]);

  const filteredUsers = useMemo(() => {
    const activeTab = ROLE_TABS.find((t) => t.id === roleTab);
    let list = users;

    if (activeTab && activeTab.roles.length > 0) {
      list = list.filter((u) => activeTab.roles.includes(u.role));
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.phone?.includes(q)
      );
    }

    return list;
  }, [users, roleTab, search]);

  return (
    <div className="p-4 sm:p-6">
      <div className="rounded-3xl bg-gradient-to-r from-teal-600 via-emerald-600 to-green-600 p-6 text-white shadow-lg">
        <h1 className="text-2xl sm:text-3xl font-bold">Recycler Member Panel</h1>
        <p className="text-sm text-emerald-50 mt-1">
          View and manage all users - recycler members, customers, and centers.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {ROLE_TABS.map((tab) => {
          const isActive = roleTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setRoleTab(tab.id)}
              className={`rounded-xl border px-3 py-3 text-left transition ${
                isActive
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                  : "bg-white text-gray-700 border-gray-100 hover:bg-emerald-50"
              }`}
            >
              <p className="text-xs uppercase tracking-wide opacity-70">{tab.icon} {tab.label}</p>
              <p className="text-xl font-bold mt-1">{countsByTab[tab.id] || 0}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-4 relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
        <input
          type="text"
          placeholder="Search by name, email, or phone..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-white"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {!loading && (
        <p className="mt-3 text-xs text-gray-400 ml-1">
          Showing <span className="font-semibold text-gray-600">{filteredUsers.length}</span>{" "}
          {roleTab !== "all" ? ROLE_TABS.find((t) => t.id === roleTab)?.label : "users"}
          {search && ` matching "${search}"`}
        </p>
      )}

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
        {loading ? (
          <div className="col-span-full flex items-center justify-center gap-3 py-12 text-gray-400">
            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            Loading users...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">👤</p>
            <p>No users found{search ? ` for "${search}"` : ""}.</p>
          </div>
        ) : (
          filteredUsers.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              onToggleStatus={toggleStatus}
              onChangeRole={changeRole}
              onDelete={deleteUser}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default UserManagement;
