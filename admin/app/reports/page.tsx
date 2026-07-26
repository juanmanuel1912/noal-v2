"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";

interface ReportEntry {
  userId: string;
  name: string | null;
  email: string;
  suspended: true;
}

// BR-ADMIN-09: reports = the list of currently suspended users, nothing more.
export default function ReportsPage() {
  const [reports, setReports] = useState<ReportEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ReportEntry[]>("/admin/reports")
      .then(setReports)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="mt-1 text-sm text-gray-600">Currently suspended users.</p>
      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {!reports && !error && (
        <p className="mt-4 text-sm text-gray-600">Loading reports...</p>
      )}
      {reports && reports.length === 0 && (
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
          No suspended users
        </div>
      )}
      {reports && reports.length > 0 && (
        <ul className="mt-6 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white shadow-sm">
          {reports.map((entry) => (
            <li
              key={entry.userId}
              className="flex items-center justify-between px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium">{entry.name ?? "—"}</div>
                <div className="text-sm text-gray-600">{entry.email}</div>
              </div>
              <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">
                Suspended
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}