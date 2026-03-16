import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useParts } from '../contexts/PartsContext';
import { getStatusColor, getStatusText, getRoleDisplayName } from '../utils/helpers';
import './DashboardHome.css';

const DashboardHome = () => {
  const { user, hasPermission } = useAuth();
  const { parts } = useParts();

  const pendingParts = parts.filter(p => p.status === 'pending');
  const goodParts = parts.filter(p => p.status === 'good');
  const notGoodParts = parts.filter(p => p.status === 'not_good');
  const recentParts = [...parts].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5);

  return (
    <div className="dashboard-home">
      <div className="welcome-banner">
        <div className="welcome-content">
          <h1>Welcome back, {user.name}!</h1>
          <p className="welcome-subtitle">
            You're logged in as <strong>{getRoleDisplayName(user.role)}</strong>
          </p>
        </div>
        <div className="welcome-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card total-stat">
          <div className="stat-icon-wrapper">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-value">{parts.length}</div>
            <div className="stat-label">Total Parts</div>
          </div>
        </div>

        <div className="stat-card pending-stat">
          <div className="stat-icon-wrapper">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-value">{pendingParts.length}</div>
            <div className="stat-label">Pending Review</div>
          </div>
        </div>

        <div className="stat-card good-stat">
          <div className="stat-icon-wrapper">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-value">{goodParts.length}</div>
            <div className="stat-label">Approved Parts</div>
          </div>
        </div>

        <div className="stat-card rejected-stat">
          <div className="stat-icon-wrapper">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="stat-info">
            <div className="stat-value">{notGoodParts.length}</div>
            <div className="stat-label">Rejected Parts</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-section">
          <div className="section-header">
            <h3>Recent Parts</h3>
            <Link to="/dashboard/parts" className="view-all-link">Open Projects</Link>
          </div>
          <div className="recent-parts-list">
            {recentParts.length === 0 ? (
              <div className="empty-message">No parts submitted yet</div>
            ) : (
              recentParts.map(part => (
                <div key={part.id} className="recent-part-item">
                  <div className="part-item-info">
                    <div className="part-item-name">{part.partName}</div>
                    <div className="part-item-meta">
                      <span className="part-item-number">{part.partNumber}</span>
                      <span className="part-item-separator">•</span>
                      <span className="part-item-supplier">{part.addedBy}</span>
                    </div>
                  </div>
                  <span 
                    className="part-item-status"
                    style={{ backgroundColor: getStatusColor(part.status) }}
                  >
                    {getStatusText(part.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="actions-grid">
          {hasPermission('add_parts') && (
            <Link to="/dashboard/parts" className="action-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>Add Part In Project</span>
            </Link>
          )}
          
          <Link to="/dashboard/parts" className="action-card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span>View Projects</span>
          </Link>

          {hasPermission('review_parts') && (
            <Link to="/dashboard/review" className="action-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Review Parts</span>
              {pendingParts.length > 0 && (
                <span className="action-badge">{pendingParts.length}</span>
              )}
            </Link>
          )}

          {hasPermission('manage_users') && (
            <Link to="/dashboard/admin" className="action-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a4 4 0 100 8m0-8a4 4 0 110 8m0 0v2m0-2h6m-6 0H6" />
              </svg>
              <span>Open Admin Panel</span>
            </Link>
          )}

        </div>
      </div>

      {hasPermission('review_parts') && pendingParts.length > 0 && (
        <div className="alert-banner">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <span>
            <strong>Action Required:</strong> {pendingParts.length} part{pendingParts.length !== 1 ? 's' : ''} waiting for your review
          </span>
          <Link to="/dashboard/review" className="alert-link">Review Now →</Link>
        </div>
      )}
    </div>
  );
};

export default DashboardHome;
