import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';

export const AdminAuditPage: React.FC = () => {
  const { auditLogs } = useDatabase();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditLogs.filter((log) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.trim().toLowerCase();
    return (
      (log.action || '').toLowerCase().includes(term) ||
      (log.targetCollection || '').toLowerCase().includes(term) ||
      (log.actorEmail || '').toLowerCase().includes(term) ||
      (log.targetId || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="border-b border-[#2A2E3D] pb-4">
        <h1 className="text-xl font-bold text-white">Security &amp; Operations Audit Trail</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Real-time immutable log of all user signups, administrative creations, member updates, copy approvals, and permission events.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by action, email, UID, or target collection..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md bg-[#14161D] border border-[#2A2E3D] text-white focus:outline-none focus:border-amber-500 font-mono"
        />
      </div>

      <div className="rounded-xl border border-[#2A2E3D] bg-[#14161D] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#1F222E] border-b border-[#2A2E3D] text-gray-400 uppercase font-mono text-[10px]">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">Actor</th>
              <th className="p-3">Action</th>
              <th className="p-3">Target Collection</th>
              <th className="p-3">Audit Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2E3D] font-mono">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#1F222E]/50 transition-colors">
                  <td className="p-3 text-gray-400 whitespace-nowrap">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                  </td>
                  <td className="p-3 text-white">
                    {log.actorEmail}
                    <span className="block text-[10px] text-amber-400">({log.actorRole})</span>
                  </td>
                  <td className="p-3 text-emerald-400 font-bold">{log.action}</td>
                  <td className="p-3 text-gray-300">{log.targetCollection}</td>
                  <td className="p-3 text-[11px] text-gray-400 max-w-xs truncate">
                    {JSON.stringify(log.details || log.after || {})}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-400 font-sans">
                  {auditLogs.length === 0
                    ? 'No live audit events recorded in this session yet. New user signups and management actions will appear here automatically.'
                    : 'No audit events match your current search filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
