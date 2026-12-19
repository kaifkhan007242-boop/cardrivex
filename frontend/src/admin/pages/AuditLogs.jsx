import React, { useState, useEffect, useCallback } from 'react';
import { useAdminApi } from '../hooks/useAdminApi';
import './AuditLogs.css';

export default function AuditLogs() {
  const { getAuditLogs } = useAdminApi();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [expandedLogId, setExpandedLogId] = useState(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const res = await getAuditLogs({ action: actionFilter || null, limit: 30 });
    if (res.success && Array.isArray(res.data)) {
      setLogs(res.data);
    }
    setLoading(false);
  }, [getAuditLogs, actionFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const toggleExpand = (id) => {
    setExpandedLogId(prev => prev === id ? null : id);
  };

  const formatIST = (isoString) => {
    if (!isoString) return 'N/A';
    return new Date(isoString).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionBadgeClass = (action) => {
    switch (action) {
      case 'ADMIN_LOGIN': return 'action-login';
      case 'ADMIN_LOGOUT': return 'action-logout';
      case 'DISPATCH_ASSIGN': return 'action-dispatch';
      case 'STATUS_CHANGE': return 'action-status';
      case 'PASSWORD_ROTATED': return 'action-password';
      default: return 'action-default';
    }
  };

  return (
    <div className="audit-page-container">
      {/* 1. CONTROLS BAR */}
      <div className="audit-controls-bar">
        <div className="audit-filters-left">
          <select
            className="audit-select"
            value={actionFilter}
            onChange={e => setActionFilter(e.target.value)}
          >
            <option value="">All Administrative Actions</option>
            <option value="DISPATCH_ASSIGN">Dispatch Assignments</option>
            <option value="STATUS_CHANGE">Booking Status Changes</option>
            <option value="ADMIN_LOGIN">Admin Authentications</option>
            <option value="ADMIN_LOGOUT">Admin Logouts</option>
            <option value="PASSWORD_ROTATED">Password Rotations</option>
            <option value="DRIVER_CREATED">Chauffeur Registrations</option>
            <option value="VEHICLE_STATUS_UPDATE">Fleet Toggles</option>
          </select>
        </div>

        <div className="audit-integrity-badge">
          🛡️ Append-Only Immutable Security Ledger
        </div>
      </div>

      {/* 2. AUDIT LOG TABLE */}
      <div className="audit-table-card">
        {loading ? (
          <div className="audit-loading">
            <div className="spinner-large"></div>
            <p>Loading security audit stream...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="audit-empty">
            <span>🛡️</span>
            <h3>No Audit Logs Found</h3>
            <p>No operational events recorded for the selected filter.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="admin-data-table full-table">
              <thead>
                <tr>
                  <th>Timestamp (IST)</th>
                  <th>Administrator</th>
                  <th>Action</th>
                  <th>Target Type</th>
                  <th>Target Identifier</th>
                  <th>IP Address</th>
                  <th>Payload</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => {
                  const isExpanded = expandedLogId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr>
                        <td className="font-mono text-muted text-xs">
                          {formatIST(log.created_at)}
                        </td>
                        <td>
                          <span className="admin-user-pill">
                            👤 {log.admin_username || 'admin'}
                          </span>
                        </td>
                        <td>
                          <span className={`audit-badge ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                        </td>
                        <td>
                          <span className="target-type-tag">{log.target_type}</span>
                        </td>
                        <td className="font-mono text-xs text-gold">
                          {log.target_id ? log.target_id.slice(0, 18) : 'N/A'}
                        </td>
                        <td className="font-mono text-xs text-muted">
                          {log.ip_address}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="inspect-json-btn"
                            onClick={() => toggleExpand(log.id)}
                          >
                            {isExpanded ? 'Hide Details' : 'View Payload'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="expanded-json-row">
                          <td colSpan="7">
                            <pre className="json-pre-block">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

