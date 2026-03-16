import React, { useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAdmin } from '../contexts/AdminContext';
import { useParts } from '../contexts/PartsContext';
import { formatRelativeTime, getRoleDisplayName } from '../utils/helpers';
import PartsList from './PartsList';
import SupervisorReview from './SupervisorReview';
import DashboardHome from './DashboardHome';
import AdminControlPanel from './AdminControlPanel';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout, hasPermission } = useAuth();
  const { systemNotifications, markNotificationRead, markAllNotificationsRead } = useAdmin();
  const { notifications } = useParts();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const unreadNotifications = notifications.filter(n => !n.read).length;
  const unreadSystemNotifications = systemNotifications.filter(notification => !notification.read).length;

  const getPageTitle = () => {
    if (location.pathname.startsWith('/dashboard/admin')) return 'Admin Control Panel';
    if (location.pathname.startsWith('/dashboard/parts')) return 'Projects';
    if (location.pathname.startsWith('/dashboard/review')) return 'Review Parts';
    return 'Dashboard';
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
    }
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-header">
          <div className="logo">
            <svg className="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
            <span className="logo-text">Parts<br/>Management</span>
          </div>
          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        <div className={`nav-links ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <Link
            to="/dashboard"
            className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            <span>Dashboard</span>
          </Link>

          <Link
            to="/dashboard/parts"
            className={`nav-link ${isActive('/dashboard/parts') ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
            <span>Projects</span>
          </Link>

          {hasPermission('review_parts') && (
            <Link
              to="/dashboard/review"
              className={`nav-link ${isActive('/dashboard/review') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <svg viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Review Parts</span>
              {unreadNotifications > 0 && (
                <span className="notification-badge">{unreadNotifications}</span>
              )}
            </Link>
          )}

          {hasPermission('manage_users') && (
            <Link
              to="/dashboard/admin"
              className={`nav-link ${isActive('/dashboard/admin') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <svg viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 2a3 3 0 00-3 3v1.126A4.002 4.002 0 004 10v5a3 3 0 003 3h6a3 3 0 003-3v-5a4.002 4.002 0 00-3-3.874V5a3 3 0 00-3-3zm1 5V5a1 1 0 10-2 0v2h2zm-4 3a1 1 0 011-1h4a1 1 0 110 2H8a1 1 0 01-1-1z" />
              </svg>
              <span>Admin Control</span>
            </Link>
          )}

          <div className="nav-divider"></div>

          <div className="user-section">
            <div className="user-info">
              <div className="user-avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{getRoleDisplayName(user.role)}</div>
              </div>
            </div>
            <button className="logout-btn" onClick={handleLogout}>
              <svg viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="dashboard-content">
        <div className="dashboard-toolbar">
          <div className="toolbar-copy">
            <h1>{getPageTitle()}</h1>
            <p>Monitor parts workflows, team activity, and system access from one workspace.</p>
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`toolbar-notification-btn ${notificationsOpen ? 'open' : ''}`}
              onClick={() => setNotificationsOpen(open => !open)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0a3 3 0 11-6 0m6 0H9" />
              </svg>
              {unreadSystemNotifications > 0 && (
                <span className="toolbar-notification-badge">{unreadSystemNotifications}</span>
              )}
            </button>

            {notificationsOpen && (
              <div className="toolbar-notification-menu">
                <div className="toolbar-notification-header">
                  <div>
                    <strong>Notifications</strong>
                    <span>{unreadSystemNotifications} unread alerts</span>
                  </div>
                  <button type="button" className="ghost-toolbar-action" onClick={markAllNotificationsRead}>
                    Mark all read
                  </button>
                </div>

                <div className="toolbar-notification-list">
                  {systemNotifications.slice(0, 6).map(notification => (
                    <button
                      key={notification.id}
                      type="button"
                      className={`toolbar-notification-item ${notification.read ? 'read' : 'unread'}`}
                      onClick={() => markNotificationRead(notification.id)}
                    >
                      <div className="toolbar-notification-item-top">
                        <strong>{notification.title}</strong>
                        <span>{formatRelativeTime(notification.timestamp)}</span>
                      </div>
                      <p>{notification.message}</p>
                      <small>{notification.userName} · {notification.module}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-page">
          <Routes>
            <Route
              path="/"
              element={
                hasPermission('manage_users')
                  ? <Navigate to="/dashboard/admin" replace />
                  : <DashboardHome />
              }
            />
            <Route path="/parts" element={<PartsList />} />
            {hasPermission('review_parts') && (
              <Route path="/review" element={<SupervisorReview />} />
            )}
            {hasPermission('manage_users') && (
              <Route path="/admin" element={<AdminControlPanel />} />
            )}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
