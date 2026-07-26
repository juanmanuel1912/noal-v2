"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";

interface AdminInvitation {
  id: string;
  creatorName: string;
  restaurantName: string;
  date: string;
  state: string;
}

// Same state labels the mobile app uses (Unit 3 conventions).
const STATE_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  AVAILABLE: "Available",
  CLOSED: "Closed",
  CONFIRMED: "Confirmed",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

export default function InvitationsPage() {
  const [invitations, setInvitations] = useState<AdminInvitation[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdminInvitation[]>("/admin/invitations")
      .then(setInvitations)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Invitations</h1>
      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {!invitations && !error && (
        <p className="mt-4 text-sm text-gray-600">Loading invitations...</p>
      )}
      {invitations && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Restaurant</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">State</th>
              </tr>
            </thead>
            <tbody>
              {invitations.map((inv) => (
                <tr key={inv.id} className="border-b border-gray-100">
                  <td className="px-4 py-3 font-medium">{inv.creatorName}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {inv.restaurantName}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(inv.date).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {STATE_LABELS[inv.state] ?? inv.state}
                  </td>
                </tr>
              ))}
              {invitations.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                    No invitations yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}