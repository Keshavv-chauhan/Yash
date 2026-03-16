import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAdmin } from './AdminContext';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const {
    users,
    groups,
    sanitizeUser,
    getEffectivePermissions,
    logActivity,
    addNotification,
    updateUser
  } = useAdmin();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentUserId = user?.id;

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      const currentUser = users.find(existingUser => existingUser.id === parsedUser.id);

      if (currentUser && currentUser.isActive) {
        const safeUser = sanitizeUser(currentUser);
        setUser(safeUser);
        localStorage.setItem('currentUser', JSON.stringify(safeUser));
      } else {
        localStorage.removeItem('currentUser');
      }
    }
    setLoading(false);
  }, [sanitizeUser, users]);

  useEffect(() => {
    if (!currentUserId) {
      return;
    }

    const currentUser = users.find(existingUser => existingUser.id === currentUserId);
    if (!currentUser || !currentUser.isActive) {
      setUser(null);
      localStorage.removeItem('currentUser');
      return;
    }

    const safeUser = sanitizeUser(currentUser);
    setUser(safeUser);
    localStorage.setItem('currentUser', JSON.stringify(safeUser));
  }, [currentUserId, sanitizeUser, users]);

  const login = (username, password) => {
    const foundUser = users.find(
      existingUser =>
        existingUser.username === username &&
        existingUser.password === password &&
        existingUser.isActive
    );

    if (foundUser) {
      const safeUser = sanitizeUser(foundUser);
      setUser(safeUser);
      localStorage.setItem('currentUser', JSON.stringify(safeUser));
      updateUser(foundUser.id, { lastLoginAt: new Date().toISOString() }, { suppressAudit: true });
      addNotification({
        type: 'login',
        title: 'User login',
        message: `${foundUser.name} signed in successfully.`,
        module: 'Authentication',
        severity: 'info',
        userId: foundUser.id,
        userName: foundUser.name
      });
      logActivity({
        type: 'auth',
        username: foundUser.username,
        userId: foundUser.id,
        action: 'Logged in',
        module: 'Authentication',
        details: `${foundUser.role} user authenticated.`
      });
      return { success: true };
    }

    return { success: false, message: 'Invalid username or password' };
  };

  const logout = () => {
    if (user) {
      addNotification({
        type: 'logout',
        title: 'User logout',
        message: `${user.name} signed out.`,
        module: 'Authentication',
        severity: 'info',
        userId: user.id,
        userName: user.name
      });
      logActivity({
        type: 'auth',
        username: user.username,
        userId: user.id,
        action: 'Logged out',
        module: 'Authentication',
        details: `${user.role} user ended the session.`
      });
    }

    setUser(null);
    localStorage.removeItem('currentUser');
  };

  const hasPermission = (permission) => {
    if (!user) return false;

    return getEffectivePermissions(user.id).includes(permission);
  };

  const value = {
    user,
    login,
    logout,
    hasPermission,
    loading,
    availableUsers: users
      .filter(existingUser => existingUser.isActive)
      .map(existingUser => ({
        username: existingUser.username,
        role: existingUser.role,
        name: existingUser.name,
        groups: (existingUser.groupIds || [])
          .map(groupId => groups.find(group => group.id === groupId)?.name)
          .filter(Boolean)
      }))
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
