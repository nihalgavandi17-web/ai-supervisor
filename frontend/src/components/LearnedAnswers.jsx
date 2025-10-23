import React, { useState } from 'react';
import { RefreshCw, TrendingDown } from 'lucide-react';

/**
 * LearnedAnswers Component
 * 
 * Displays the AI's knowledge base of learned answers from supervisor escalations.
 * Features:
 * - Search/filter functionality
 * - Refresh button
 * - Stats summary (total entries, usage, active entries)
 * - List of knowledge entries with question, answer, usage, and last used date
 */
function LearnedAnswers({ knowledge, onRefresh }) {
  // -------------------- State --------------------
  const [searchTerm, setSearchTerm] = useState(''); // Filter term for searching questions/answers

  // -------------------- Filtered Knowledge --------------------
  // Filters the knowledge array based on searchTerm matching question or answer (case-insensitive)
  const filteredKnowledge = knowledge.filter((item) =>
    item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Header Section */}
      <div className="pb-4 border-b border-border">
        <h2 className="text-3xl font-extrabold text-primary mb-2.5">
          Learned Answers (Knowledge Base)
        </h2>
        <p className="text-text-muted text-md">
          The AI automatically learns from supervisor responses to customer escalations.
        </p>
      </div>

      {/* Controls: Search & Refresh */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search input */}
        <input
          type="text"
          placeholder="Search questions or answers in knowledge base..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input grow"
        />

        {/* Refresh Button */}
        <button 
          onClick={onRefresh} 
          className="btn btn-ghost whitespace-nowrap"
        >
          <RefreshCw className="w-5 h-5 mr-2" />
          Refresh List
        </button>
      </div>

      {/* Statistics Section */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Total entries */}
        <div className="card-subtle p-4 text-center">
          <span className="block text-3xl font-extrabold text-primary">
            {knowledge.length}
          </span>
          <span className="text-sm text-text-muted">Total Entries</span>
        </div>

        {/* Total usage count */}
        <div className="card-subtle p-4 text-center">
          <span className="block text-3xl font-extrabold text-secondary">
            {knowledge.reduce((sum, k) => sum + k.usageCount, 0)}
          </span>
          <span className="text-sm text-text-muted">Total Usage</span>
        </div>

        {/* Active (used recently) */}
        <div className="col-span-2 md:col-span-1 card-subtle p-4 text-center">
          <span className="block text-3xl font-extrabold text-success">
            {knowledge.filter(k => k.lastUsedAt).length}
          </span>
          <span className="text-sm text-text-muted">Active (Used Recently)</span>
        </div>
      </div>

      {/* Knowledge List */}
      <div className="space-y-4">
        {filteredKnowledge.map((item) => (
          <div
            key={item.id}
            className="card-subtle p-5 border-l-4 border-success/70 hover:border-success transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
          >
            {/* Metadata (added date & usage count) */}
            <div className="flex flex-col sm:flex-row justify-between text-xs text-text-muted mb-3 border-b border-border pb-2">
              <span>
                Added: <strong className="text-base-light">{new Date(item.createdAt).toLocaleDateString()}</strong>
              </span>
              {item.usageCount > 0 && (
                <span className="text-warning font-bold">
                  <span className="badge-warning inline-block mr-1">{item.usageCount}</span>
                  Time{item.usageCount !== 1 ? 's' : ''} Used
                </span>
              )}
            </div>

            {/* Question */}
            <div className="mb-3 text-base text-base-light">
              <strong className="text-primary font-semibold mr-1">Q:</strong> {item.question}
            </div>

            {/* Answer */}
            <div className="mb-3 p-3 bg-surface-dark rounded-lg border border-border text-base text-base-light/90">
              <strong className="text-secondary font-semibold mr-1">A:</strong> {item.answer}
            </div>

            {/* Last Used */}
            {item.lastUsedAt && (
              <div className="text-xs text-text-muted pt-2 border-t border-border/50">
                Last used: <strong className="text-base-light/80">{new Date(item.lastUsedAt).toLocaleString()}</strong>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredKnowledge.length === 0 && (
        <div className="text-center p-16 card bg-surface-dark border-dashed border-2 border-border">
          <TrendingDown className="w-12 h-12 mx-auto mb-4 text-text-muted/50" strokeWidth={1.5} />
          <p className="text-lg font-medium text-text-muted">No matching knowledge entries found</p>
          <small className="text-sm text-text-muted/80 mt-1 block">Try clearing your search filter or check the Pending Requests tab.</small>
        </div>
      )}
    </div>
  );
}

export default LearnedAnswers;


