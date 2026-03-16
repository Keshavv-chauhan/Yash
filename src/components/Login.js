import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './Login.css';

const Login = () => {
  const { login, availableUsers } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showCredentials, setShowCredentials] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }

    const result = login(username, password);
    if (!result.success) {
      setError(result.message);
    }
  };

  const quickLogin = (user) => {
    setUsername(user);
    // Just set username, user still needs to enter password
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo-container">
            <svg className="logo-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
            <h1>Parts Management System</h1>
          </div>
          <p className="subtitle">Industrial Supply Chain Management</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-button">
            Sign In
          </button>
        </form>

        <div className="divider">
          <span>Demo Accounts</span>
        </div>

        <button
          className="show-credentials-btn"
          onClick={() => setShowCredentials(!showCredentials)}
        >
          {showCredentials ? 'Hide' : 'Show'} Test Credentials
        </button>

        {showCredentials && (
          <div className="credentials-list">
            {availableUsers.map((user, index) => (
              <div key={index} className="credential-item">
                <div className="credential-info">
                  <span className="credential-username">{user.username}</span>
                  <span className="credential-role">{user.role}</span>
                </div>
                <button
                  className="quick-login-btn"
                  onClick={() => quickLogin(user.username)}
                >
                  Use
                </button>
              </div>
            ))}
            <div className="credential-note">
              <strong>Note:</strong> All test accounts use the format: username + "123" as password
              <br />
              (e.g., admin/admin123, supervisor/super123)
            </div>
          </div>
        )}

        <div className="login-footer">
          <p>© 2026 Industrial Parts Management System</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
