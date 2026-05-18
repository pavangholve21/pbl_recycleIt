import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

const COLLECTOR_KEY = "recycleit_collector_session";

export function AuthProvider({ children }) {
  const [currentUser,       setCurrentUser]       = useState(null);
  const [userRole,          setUserRole]           = useState(null);
  const [collectorSession,  setCollectorSession]   = useState(null);
  const [loading,           setLoading]            = useState(true);

  const refreshUserRole = async (uid) => {
    if (!uid) { setUserRole(null); return null; }
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) {
        const role = snap.data().role ?? null;
        setUserRole(role);
        return role;
      }
      setUserRole(null);
      return null;
    } catch (err) {
      console.error("Error fetching user role:", err);
      setUserRole(null);
      return null;
    }
  };

  // Collector login — checks `collectors` Firestore collection
  const loginCollector = (collectorData) => {
    const session = { ...collectorData, role: "collector" };
    localStorage.setItem(COLLECTOR_KEY, JSON.stringify(session));
    setCollectorSession(session);
  };

  const logoutCollector = () => {
    localStorage.removeItem(COLLECTOR_KEY);
    setCollectorSession(null);
  };

  const logout = async () => {
    logoutCollector();
    return signOut(auth);
  };

  // Restore collector session from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLLECTOR_KEY);
      if (saved) setCollectorSession(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        await refreshUserRole(user.uid);
      } else {
        setCurrentUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const value = {
    currentUser,
    userRole,
    setUserRole,
    refreshUserRole,
    collectorSession,
    loginCollector,
    logoutCollector,
    logout,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
