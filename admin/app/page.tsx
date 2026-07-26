"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

interface AdminStats {
  totalUsers: number;
  totalInvitations: number;
  totalMatches: number;
  scheduledDates: number;
}

const TILES: { key: keyof AdminStats; label: string }[] = [
  { key: "totalUsers", label: "Registered Users" },
  { key: "totalInvitations", label: "Invitations Created" },
  { key: "totalMatches", label: "Matches Made" },
  { key: "scheduledDates", label: "Scheduled Dates" },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdminStats>("/admin/stats")
      .then(setStats)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {!stats && !error && (
        <p className="mt-4 text-sm text-gray-600">Loading stats...</p>
      )}
      {stats && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TILES.map((tile) => (
            <div
              key={tile.key}
              className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="text-sm font-medium text-gray-600">
                {tile.label}
              </div>
              <div className="mt-2 text-3xl font-bold tracking-tight">
                {stats[tile.key]}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}