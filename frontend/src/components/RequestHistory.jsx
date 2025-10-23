import React, { useState } from 'react';
import { FileSearch } from 'lucide-react';

/**
 * RequestHistory Component
 * 
 * Displays a table of all past help requests (escalations) with filtering options.
 * Features:
 * - Filter by status: All, Resolved, Unresolved
 * - Shows caller info, question, supervisor answer, status, and answered by
 * - Handles empty state with a visual cue
 */
function RequestHistory({ requests }) {
  // -------------------- State --------------------
  const [filter, setFilter] = useState('all'); // Tracks the currently selected status filter

  // -------------------- Filtered Requests --------------------
  const filteredRequests = requests.filter((req) => {
    if (filter === 'all') return true;          // Show all requests
    return req.status === filter;               // Show only requests matching selected status
  });

  // -------------------- Badge Helper --------------------
  // Returns an object with label and CSS class for status badges
  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'Pending', className: 'badge-warning' },
      resolved: { label: 'Resolved', className: 'badge-success' },
      unresolved: { label: 'Unresolved', className: 'badge-error' }
    };
    return badges[status] || badges.pending;  // Default to pending if unknown
  };

  // -------------------- Render --------------------
  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">

      {/* Header & Filter Buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-4 border-b border-border">
        <h2 className="text-3xl font-extrabold text-primary">
          Escalation History
        </h2>
        <div className="flex flex-wrap gap-2">
          {/* All Filter */}
          <button
            onClick={() => setFilter('all')}
            className={`btn-group ${
              filter === 'all'
                ? 'bg-primary text-white border-primary/50'
                : 'bg-surface-dark text-text-muted hover:bg-card hover:text-base-light'
            }`}
          >
            All ({requests.length})
          </button>

          {/* Resolved Filter */}
          <button
            onClick={() => setFilter('resolved')}
            className={`btn-group ${
              filter === 'resolved'
                ? 'bg-success text-white border-success/50'
                : 'bg-surface-dark text-text-muted hover:bg-card hover:text-base-light'
            }`}
          >
            Resolved ({requests.filter(r => r.status === 'resolved').length})
          </button>

          {/* Unresolved Filter */}
          <button
            onClick={() => setFilter('unresolved')}
            className={`btn-group ${
              filter === 'unresolved'
                ? 'bg-error text-white border-error/50'
                : 'bg-surface-dark text-text-muted hover:bg-card hover:text-base-light'
            }`}
          >
            Unresolved ({requests.filter(r => r.status === 'unresolved').length})
          </button>
        </div>
      </div>

      {/* Table of Requests */}
      <div className="overflow-x-auto card p-0">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-surface-dark/70 border-b border-border">
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[100px]">Date</th>
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[150px]">Caller</th>
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[200px]">Question</th>
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[250px]">Answer</th>
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[100px]">Status</th>
              <th className="p-4 text-left text-xs font-bold text-text-muted uppercase tracking-wider min-w-[120px]">Answered By</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((request) => {
              const badge = getStatusBadge(request.status);
              return (
                <tr
                  key={request.id}
                  className="border-b border-border hover:bg-surface-dark transition-colors"
                >
                  {/* Date */}
                  <td className="p-4 text-sm text-base-light">
                    {new Date(request.createdAt).toLocaleDateString()}
                  </td>

                  {/* Caller Info */}
                  <td className="p-4">
                    <div>
                      <strong className="block text-base-light font-medium">{request.callerName}</strong>
                      <small className="text-xs text-text-muted">{request.callerPhone}</small>
                    </div>
                  </td>

                  {/* Question */}
                  <td className="p-4 max-w-xs">
                    <p className="text-sm italic text-base-light/80 line-clamp-2">{request.question}</p>
                  </td>

                  {/* Supervisor Answer */}
                  <td className="p-4 max-w-md">
                    <p className="text-sm text-text-muted/90">
                      {request.supervisorAnswer || <span className="text-error italic">- Not Answered -</span>}
                    </p>
                  </td>

                  {/* Status Badge */}
                  <td className="p-4">
                    <span className={badge.className}>
                      {badge.label}
                    </span>
                  </td>

                  {/* Answered By */}
                  <td className="p-4 text-sm text-base-light">
                    {request.answeredBy || '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {filteredRequests.length === 0 && (
        <div className="text-center p-12 card border-dashed border-2 border-border/50">
          <FileSearch className="w-12 h-12 mx-auto mb-4 text-text-muted/50" />
          <p className="text-lg font-medium text-text-muted">
            No requests found for the <strong>{filter}</strong> filter.
          </p>
          <small className="text-sm text-text-muted/80 mt-1 block">
            Try switching the filter or check the Pending Requests tab.
          </small>
        </div>
      )}
    </div>
  );
}

export default RequestHistory;
