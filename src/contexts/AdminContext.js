import React, { createContext, useContext, useEffect, useState } from 'react';

const AdminContext = createContext();

const STORAGE_KEYS = {
  users: 'adminUsers',
  groups: 'adminGroups',
  tasks: 'adminTasks',
  activityLogs: 'activityLogs',
  notifications: 'systemNotifications'
};

export const PERMISSION_DEFINITIONS = [
  { key: 'view_parts', label: 'View Parts', module: 'Parts' },
  { key: 'add_parts', label: 'Add Parts', module: 'Parts' },
  { key: 'review_parts', label: 'Review Parts', module: 'Quality' },
  { key: 'manage_tasks', label: 'Manage Tasks', module: 'Tasks' },
  { key: 'view_logs', label: 'View Logs', module: 'Monitoring' },
  { key: 'manage_users', label: 'Manage Users', module: 'Administration' },
  { key: 'manage_groups', label: 'Manage Groups', module: 'Administration' },
  { key: 'delete_parts', label: 'Delete Parts', module: 'Parts' },
  { key: 'override', label: 'Override Decisions', module: 'Administration' },
  { key: 'monitor_system', label: 'Monitor System', module: 'Monitoring' }
];

const ALL_PERMISSIONS = PERMISSION_DEFINITIONS.map(permission => permission.key);

export const ROLE_DEFAULT_PERMISSIONS = {
  worker: ['view_parts', 'add_parts'],
  head: ['view_parts', 'add_parts', 'review_parts', 'manage_tasks'],
  admin: ALL_PERMISSIONS
};

const ALLOWED_ROLES = ['admin', 'head', 'worker'];

const normalizeRole = role => {
  if (role === 'admin' || role === 'head' || role === 'worker') {
    return role;
  }

  if (role === 'supervisor') {
    return 'head';
  }

  return 'worker';
};

const loadStoredState = (key, fallback) => {
  try {
    const storedValue = localStorage.getItem(key);
    if (!storedValue) {
      return fallback;
    }

    return JSON.parse(storedValue);
  } catch (error) {
    console.error(`Failed to parse localStorage value for ${key}`, error);
    return fallback;
  }
};

const sanitizeUser = user => {
  if (!user) {
    return null;
  }

  const { password, ...safeUser } = user;
  return safeUser;
};

const uniqueValues = values => [...new Set(values)];

const TEAM_GROUP_DEFINITIONS = [
  {
    id: 201,
    name: 'Designer',
    description: 'Design team for part drawings and specification updates',
    permissions: ['view_parts', 'add_parts']
  },
  {
    id: 202,
    name: 'R & D',
    description: 'Research and development team for new component validation',
    permissions: ['view_parts', 'add_parts', 'review_parts']
  },
  {
    id: 203,
    name: 'Production Head',
    description: 'Production planning and manufacturing coordination team',
    permissions: ['view_parts', 'review_parts', 'manage_tasks']
  },
  {
    id: 204,
    name: 'Assembly Head',
    description: 'Assembly process ownership and execution tracking team',
    permissions: ['view_parts', 'manage_tasks']
  }
];

const TEAM_GROUP_NAME_SET = new Set(TEAM_GROUP_DEFINITIONS.map(group => group.name));

const areIdListsEqual = (left = [], right = []) => {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => value === right[index]);
};

const getCurrentActor = () => {
  try {
    const storedUser = localStorage.getItem('currentUser');
    return storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    return null;
  }
};

const createDefaultGroups = () => {
  const createdAt = new Date('2026-03-01T08:00:00').toISOString();

  return TEAM_GROUP_DEFINITIONS.map(group => ({
    ...group,
    members: [],
    headId: null,
    createdAt
  }));
};

const normalizeStoredGroups = storedGroups => {
  const groupsByName = new Map((storedGroups || []).map(group => [group.name, group]));

  return TEAM_GROUP_DEFINITIONS.map(defaultGroup => {
    const existingGroup = groupsByName.get(defaultGroup.name);
    const normalizedMembers = uniqueValues(Array.isArray(existingGroup?.members) ? existingGroup.members : []);
    const normalizedHeadId = normalizedMembers.includes(existingGroup?.headId) ? existingGroup.headId : null;

    return {
      ...defaultGroup,
      id: existingGroup?.id || defaultGroup.id,
      members: normalizedMembers,
      headId: normalizedHeadId,
      createdAt: existingGroup?.createdAt || new Date('2026-03-01T08:00:00').toISOString()
    };
  });
};

const normalizeStoredUsers = storedUsers =>
  (storedUsers || []).map(user => ({
    ...user,
    role: normalizeRole(user.role)
  }));

const createDefaultUsers = () => {
  const defaultGroups = createDefaultGroups();
  const designerGroup = defaultGroups.find(group => group.name === 'Designer');
  const rndGroup = defaultGroups.find(group => group.name === 'R & D');
  const productionGroup = defaultGroups.find(group => group.name === 'Production Head');
  const assemblyGroup = defaultGroups.find(group => group.name === 'Assembly Head');

  return [
  {
    id: 1,
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    name: 'Admin User',
    groupIds: [],
    permissions: [],
    isActive: true,
    createdAt: new Date('2026-03-01T08:00:00').toISOString(),
    lastLoginAt: null
  },
  {
    id: 2,
    username: 'designer.head',
    password: 'super123',
    role: 'head',
    name: 'Designer Head',
    groupIds: designerGroup ? [designerGroup.id] : [],
    permissions: ['view_logs'],
    isActive: true,
    createdAt: new Date('2026-03-01T08:30:00').toISOString(),
    lastLoginAt: null
  },
  {
    id: 3,
    username: 'rnd.head',
    password: 'party123',
    role: 'head',
    name: 'R&D Head',
    groupIds: rndGroup ? [rndGroup.id] : [],
    permissions: [],
    isActive: true,
    createdAt: new Date('2026-03-01T09:00:00').toISOString(),
    lastLoginAt: null
  },
  {
    id: 4,
    username: 'production.head',
    password: 'view123',
    role: 'head',
    name: 'Production Head',
    groupIds: productionGroup ? [productionGroup.id] : [],
    permissions: [],
    isActive: true,
    createdAt: new Date('2026-03-01T09:30:00').toISOString(),
    lastLoginAt: null
  },
  {
    id: 5,
    username: 'assembly.head',
    password: 'party456',
    role: 'head',
    name: 'Assembly Head',
    groupIds: assemblyGroup ? [assemblyGroup.id] : [],
    permissions: [],
    isActive: true,
    createdAt: new Date('2026-03-01T10:00:00').toISOString(),
    lastLoginAt: null
  }
];
};

const createDefaultTasks = () => [
  {
    id: 301,
    title: 'Audit rejected bearing set',
    description: 'Verify supplier corrective action for BR-5500-X and close the quality ticket.',
    assignedTo: 2,
    priority: 'high',
    deadline: '2026-03-18',
    status: 'in_progress',
    createdAt: new Date('2026-03-12T09:00:00').toISOString(),
    updatedAt: new Date('2026-03-14T14:00:00').toISOString()
  },
  {
    id: 302,
    title: 'Confirm packaging specs',
    description: 'Review packaging checklist for the next hydraulic shipment.',
    assignedTo: 4,
    priority: 'medium',
    deadline: '2026-03-20',
    status: 'pending',
    createdAt: new Date('2026-03-13T11:30:00').toISOString(),
    updatedAt: new Date('2026-03-13T11:30:00').toISOString()
  }
];

const createDefaultNotifications = () => [
  {
    id: 401,
    type: 'system_alert',
    title: 'System ready',
    message: 'Admin monitoring services are active for the industrial parts environment.',
    module: 'System',
    severity: 'info',
    userId: 1,
    userName: 'Admin User',
    timestamp: new Date('2026-03-15T08:00:00').toISOString(),
    read: false
  }
];

const createDefaultActivityLogs = () => [
  {
    id: 501,
    type: 'system',
    username: 'system',
    userId: null,
    action: 'Initialized admin control panel data',
    module: 'System',
    details: 'Default users, groups, tasks, and monitoring data were provisioned.',
    timestamp: new Date('2026-03-15T08:00:00').toISOString()
  }
];

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};

export const AdminProvider = ({ children }) => {
  const [users, setUsers] = useState(() => {
    const storedUsers = loadStoredState(STORAGE_KEYS.users, createDefaultUsers());
    return normalizeStoredUsers(storedUsers);
  });
  const [groups, setGroups] = useState(() => {
    const storedGroups = loadStoredState(STORAGE_KEYS.groups, createDefaultGroups());
    return normalizeStoredGroups(storedGroups);
  });
  const [tasks, setTasks] = useState(() => loadStoredState(STORAGE_KEYS.tasks, createDefaultTasks()));
  const [activityLogs, setActivityLogs] = useState(() => loadStoredState(STORAGE_KEYS.activityLogs, createDefaultActivityLogs()));
  const [systemNotifications, setSystemNotifications] = useState(() => loadStoredState(STORAGE_KEYS.notifications, createDefaultNotifications()));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.groups, JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activityLogs, JSON.stringify(activityLogs));
  }, [activityLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(systemNotifications));
  }, [systemNotifications]);

  useEffect(() => {
    const validGroupIds = new Set(groups.map(group => group.id));

    setUsers(prevUsers => {
      let hasChanges = false;
      const nextUsers = prevUsers.map(existingUser => {
        const nextGroupIds = uniqueValues((existingUser.groupIds || []).filter(groupId => validGroupIds.has(groupId)));

        if (areIdListsEqual(existingUser.groupIds || [], nextGroupIds)) {
          return existingUser;
        }

        hasChanges = true;
        return {
          ...existingUser,
          groupIds: nextGroupIds
        };
      });

      return hasChanges ? nextUsers : prevUsers;
    });
  }, [groups]);

  useEffect(() => {
    setGroups(prevGroups => {
      let hasChanges = false;

      const nextGroups = prevGroups.map(group => {
        const nextMembers = uniqueValues(
          users.filter(existingUser => (existingUser.groupIds || []).includes(group.id)).map(existingUser => existingUser.id)
        );
        let nextHeadId = nextMembers.includes(group.headId) ? group.headId : null;

        if (!nextHeadId && nextMembers.length > 0) {
          const headCandidate = users.find(
            existingUser => nextMembers.includes(existingUser.id) && existingUser.role === 'head'
          );
          nextHeadId = headCandidate?.id || nextMembers[0];
        }

        if (areIdListsEqual(group.members || [], nextMembers) && group.headId === nextHeadId) {
          return group;
        }

        hasChanges = true;
        return {
          ...group,
          members: nextMembers,
          headId: nextHeadId
        };
      });

      return hasChanges ? nextGroups : prevGroups;
    });
  }, [users]);

  const logActivity = ({ type = 'activity', username, userId = null, action, module, details = '' }) => {
    const newEntry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      username,
      userId,
      action,
      module,
      details,
      timestamp: new Date().toISOString()
    };

    setActivityLogs(prevLogs => [newEntry, ...prevLogs].slice(0, 500));
    return newEntry;
  };

  const addNotification = ({
    type = 'info',
    title,
    message,
    module,
    severity = 'info',
    userId = null,
    userName = 'System'
  }) => {
    const newNotification = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      title,
      message,
      module,
      severity,
      userId,
      userName,
      timestamp: new Date().toISOString(),
      read: false
    };

    setSystemNotifications(prevNotifications => [newNotification, ...prevNotifications].slice(0, 100));
    return newNotification;
  };

  const markNotificationRead = notificationId => {
    setSystemNotifications(prevNotifications =>
      prevNotifications.map(notification =>
        notification.id === notificationId ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllNotificationsRead = () => {
    setSystemNotifications(prevNotifications =>
      prevNotifications.map(notification => ({ ...notification, read: true }))
    );
  };

  const getUserById = userId => users.find(existingUser => existingUser.id === userId);

  const getEffectivePermissions = userOrId => {
    const targetUser = typeof userOrId === 'object' ? userOrId : getUserById(userOrId);

    if (!targetUser || !targetUser.isActive) {
      return [];
    }

    if (targetUser.role === 'admin') {
      return ALL_PERMISSIONS;
    }

    const groupPermissions = (targetUser.groupIds || []).flatMap(groupId => {
      const group = groups.find(existingGroup => existingGroup.id === groupId);
      return group?.permissions || [];
    });

    return uniqueValues([
      ...(ROLE_DEFAULT_PERMISSIONS[targetUser.role] || []),
      ...(targetUser.permissions || []),
      ...groupPermissions
    ]);
  };

  const syncGroupsForUser = (userId, nextGroupIds) => {
    setGroups(prevGroups =>
      prevGroups.map(group => {
        const shouldContainUser = nextGroupIds.includes(group.id);
        const members = shouldContainUser
          ? uniqueValues([...(group.members || []), userId])
          : (group.members || []).filter(memberId => memberId !== userId);
        const headId = members.includes(group.headId) ? group.headId : null;

        return {
          ...group,
          members,
          headId
        };
      })
    );
  };

  const createUser = userData => {
    const actor = getCurrentActor();
    const normalizedUsername = userData.username.trim();
    const normalizedRole = normalizeRole(userData.role);
    const usernameExists = users.some(existingUser => existingUser.username.toLowerCase() === normalizedUsername.toLowerCase());

    if (usernameExists) {
      return { success: false, message: 'Username already exists.' };
    }

    if (!ALLOWED_ROLES.includes(normalizedRole)) {
      return { success: false, message: 'Invalid role selected.' };
    }

    const newUser = {
      id: Date.now(),
      name: userData.name.trim(),
      username: normalizedUsername,
      password: userData.password,
      role: normalizedRole,
      groupIds: userData.groupIds || [],
      permissions: userData.permissions || [],
      isActive: userData.isActive ?? true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null
    };

    setUsers(prevUsers => [...prevUsers, newUser]);
    syncGroupsForUser(newUser.id, newUser.groupIds);
    addNotification({
      type: 'user_created',
      title: 'User account created',
      message: `${newUser.name} was added with the ${newUser.role} role.`,
      module: 'Users',
      severity: 'success',
      userId: newUser.id,
      userName: newUser.name
    });
    logActivity({
      type: 'user',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Created user account',
      module: 'Users',
      details: `${newUser.username} (${newUser.role}) was created.`
    });

    return { success: true, user: sanitizeUser(newUser) };
  };

  const updateUser = (userId, updates, options = {}) => {
    const existingUser = getUserById(userId);
    if (!existingUser) {
      return { success: false, message: 'User not found.' };
    }

    const nextGroupIds = updates.groupIds || existingUser.groupIds || [];
    const nextUsername = updates.username ? updates.username.trim() : existingUser.username;
    const duplicateUsername = users.some(existing =>
      existing.id !== userId && existing.username.toLowerCase() === nextUsername.toLowerCase()
    );

    if (duplicateUsername) {
      return { success: false, message: 'Username already exists.' };
    }

    if (existingUser.role === 'admin' && updates.isActive === false) {
      const otherActiveAdmins = users.filter(user => user.id !== userId && user.role === 'admin' && user.isActive);
      if (otherActiveAdmins.length === 0) {
        return { success: false, message: 'At least one active admin account is required.' };
      }
    }

    const nextRole = updates.role ? normalizeRole(updates.role) : existingUser.role;
    if (!ALLOWED_ROLES.includes(nextRole)) {
      return { success: false, message: 'Invalid role selected.' };
    }

    const nextUser = {
      ...existingUser,
      ...updates,
      username: nextUsername,
      name: updates.name ? updates.name.trim() : existingUser.name,
      role: nextRole,
      groupIds: nextGroupIds,
      permissions: updates.permissions || existingUser.permissions
    };

    setUsers(prevUsers => prevUsers.map(user => (user.id === userId ? nextUser : user)));
    syncGroupsForUser(userId, nextGroupIds);
    if (!options.suppressAudit) {
      const actor = getCurrentActor();
      addNotification({
        type: 'user_updated',
        title: 'User updated',
        message: `${nextUser.name}'s access and profile were updated.`,
        module: 'Users',
        severity: 'info',
        userId,
        userName: nextUser.name
      });
      logActivity({
        type: 'user',
        username: actor?.username || 'admin',
        userId: actor?.id || null,
        action: 'Modified user account',
        module: 'Users',
        details: `${nextUser.username} was updated.`
      });
    }

    return { success: true, user: sanitizeUser(nextUser) };
  };

  const resetUserPassword = (userId, password) => {
    if (!password) {
      return { success: false, message: 'Password is required.' };
    }

    const actor = getCurrentActor();
    const result = updateUser(userId, { password }, { suppressAudit: true });
    if (!result.success) {
      return result;
    }

    logActivity({
      type: 'security',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Reset user password',
      module: 'Users',
      details: `${result.user.username} password was reset.`
    });

    return result;
  };

  const toggleUserStatus = userId => {
    const existingUser = getUserById(userId);
    if (!existingUser) {
      return { success: false, message: 'User not found.' };
    }

    return updateUser(userId, { isActive: !existingUser.isActive });
  };

  const deleteUser = userId => {
    const actor = getCurrentActor();
    const existingUser = getUserById(userId);
    if (!existingUser) {
      return { success: false, message: 'User not found.' };
    }

    if (existingUser.role === 'admin') {
      const remainingAdmins = users.filter(user => user.id !== userId && user.role === 'admin' && user.isActive);
      if (remainingAdmins.length === 0) {
        return { success: false, message: 'You cannot delete the last active admin account.' };
      }
    }

    setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
    setGroups(prevGroups =>
      prevGroups.map(group => ({
        ...group,
        headId: group.headId === userId ? null : group.headId,
        members: (group.members || []).filter(memberId => memberId !== userId)
      }))
    );
    setTasks(prevTasks => prevTasks.filter(task => task.assignedTo !== userId));
    addNotification({
      type: 'user_deleted',
      title: 'User removed',
      message: `${existingUser.name} was removed from the system.`,
      module: 'Users',
      severity: 'warning',
      userId,
      userName: existingUser.name
    });
    logActivity({
      type: 'user',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Deleted user account',
      module: 'Users',
      details: `${existingUser.username} was deleted.`
    });

    return { success: true };
  };

  const createGroup = groupData => {
    const actor = getCurrentActor();
    const normalizedGroupName = groupData.name.trim();

    if (!TEAM_GROUP_NAME_SET.has(normalizedGroupName)) {
      return { success: false, message: 'Only predefined groups can be managed in this system.' };
    }

    if (groups.some(group => group.name === normalizedGroupName)) {
      return { success: false, message: 'This predefined group already exists.' };
    }

    const newGroup = {
      id: Date.now(),
      name: normalizedGroupName,
      description: groupData.description.trim(),
      permissions: groupData.permissions || [],
      members: groupData.members || [],
      headId: groupData.headId || null,
      createdAt: new Date().toISOString()
    };

    setGroups(prevGroups => [...prevGroups, newGroup]);
    setUsers(prevUsers =>
      prevUsers.map(user => ({
        ...user,
        groupIds: newGroup.members.includes(user.id)
          ? uniqueValues([...(user.groupIds || []), newGroup.id])
          : user.groupIds || []
      }))
    );
    addNotification({
      type: 'group_created',
      title: 'Group created',
      message: `${newGroup.name} is now available for role-based access assignment.`,
      module: 'Groups',
      severity: 'success',
      userName: actor?.name || 'Admin User'
    });
    logActivity({
      type: 'group',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Created group',
      module: 'Groups',
      details: `${newGroup.name} was created.`
    });

    return { success: true, group: newGroup };
  };

  const updateGroup = (groupId, updates) => {
    const actor = getCurrentActor();
    const existingGroup = groups.find(group => group.id === groupId);
    if (!existingGroup) {
      return { success: false, message: 'Group not found.' };
    }

    const nextGroup = {
      ...existingGroup,
      ...updates,
      name: updates.name ? updates.name.trim() : existingGroup.name,
      description: updates.description ? updates.description.trim() : existingGroup.description,
      permissions: updates.permissions || existingGroup.permissions,
      members: updates.members || existingGroup.members,
      headId: updates.headId ?? existingGroup.headId
    };

    if (nextGroup.headId && !nextGroup.members.includes(nextGroup.headId)) {
      nextGroup.members = uniqueValues([...nextGroup.members, nextGroup.headId]);
    }

    setGroups(prevGroups => prevGroups.map(group => (group.id === groupId ? nextGroup : group)));
    setUsers(prevUsers =>
      prevUsers.map(user => {
        const shouldContainGroup = nextGroup.members.includes(user.id);
        const groupIds = shouldContainGroup
          ? uniqueValues([...(user.groupIds || []), groupId])
          : (user.groupIds || []).filter(existingGroupId => existingGroupId !== groupId);

        return {
          ...user,
          groupIds
        };
      })
    );
    addNotification({
      type: 'group_updated',
      title: 'Group updated',
      message: `${nextGroup.name} membership or access rules changed.`,
      module: 'Groups',
      severity: 'info',
      userName: actor?.name || 'Admin User'
    });
    logActivity({
      type: 'group',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Updated group',
      module: 'Groups',
      details: `${nextGroup.name} was updated.`
    });

    return { success: true, group: nextGroup };
  };

  const deleteGroup = groupId => {
    const actor = getCurrentActor();
    const existingGroup = groups.find(group => group.id === groupId);
    if (!existingGroup) {
      return { success: false, message: 'Group not found.' };
    }

    setGroups(prevGroups => prevGroups.filter(group => group.id !== groupId));
    setUsers(prevUsers =>
      prevUsers.map(user => ({
        ...user,
        groupIds: (user.groupIds || []).filter(existingGroupId => existingGroupId !== groupId)
      }))
    );
    addNotification({
      type: 'group_deleted',
      title: 'Group removed',
      message: `${existingGroup.name} was removed and member assignments were cleared.`,
      module: 'Groups',
      severity: 'warning',
      userName: actor?.name || 'Admin User'
    });
    logActivity({
      type: 'group',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Deleted group',
      module: 'Groups',
      details: `${existingGroup.name} was deleted.`
    });

    return { success: true };
  };

  const createTask = taskData => {
    const actor = getCurrentActor();
    const newTask = {
      id: Date.now(),
      title: taskData.title.trim(),
      description: taskData.description.trim(),
      assignedTo: Number(taskData.assignedTo),
      priority: taskData.priority,
      deadline: taskData.deadline,
      status: taskData.status,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setTasks(prevTasks => [newTask, ...prevTasks]);
    const assignee = getUserById(newTask.assignedTo);
    addNotification({
      type: 'task_created',
      title: 'Task assigned',
      message: `${newTask.title} was assigned to ${assignee?.name || 'an employee'}.`,
      module: 'Tasks',
      severity: 'info',
      userId: assignee?.id || null,
      userName: assignee?.name || 'System'
    });
    logActivity({
      type: 'task',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Assigned task',
      module: 'Tasks',
      details: `${newTask.title} assigned to ${assignee?.username || 'unknown user'}.`
    });

    return { success: true, task: newTask };
  };

  const updateTask = (taskId, updates) => {
    const actor = getCurrentActor();
    const existingTask = tasks.find(task => task.id === taskId);
    if (!existingTask) {
      return { success: false, message: 'Task not found.' };
    }

    const nextTask = {
      ...existingTask,
      ...updates,
      assignedTo: updates.assignedTo ? Number(updates.assignedTo) : existingTask.assignedTo,
      updatedAt: new Date().toISOString()
    };

    setTasks(prevTasks => prevTasks.map(task => (task.id === taskId ? nextTask : task)));
    const assignee = getUserById(nextTask.assignedTo);
    addNotification({
      type: 'task_updated',
      title: 'Task updated',
      message: `${nextTask.title} is now ${nextTask.status.replace('_', ' ')}.`,
      module: 'Tasks',
      severity: nextTask.status === 'completed' ? 'success' : 'info',
      userId: assignee?.id || null,
      userName: assignee?.name || 'System'
    });
    logActivity({
      type: 'task',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Updated task',
      module: 'Tasks',
      details: `${nextTask.title} changed to ${nextTask.status}.`
    });

    return { success: true, task: nextTask };
  };

  const deleteTask = taskId => {
    const actor = getCurrentActor();
    const existingTask = tasks.find(task => task.id === taskId);
    if (!existingTask) {
      return { success: false, message: 'Task not found.' };
    }

    setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
    addNotification({
      type: 'task_deleted',
      title: 'Task removed',
      message: `${existingTask.title} was removed from the assignment queue.`,
      module: 'Tasks',
      severity: 'warning',
      userName: actor?.name || 'Admin User'
    });
    logActivity({
      type: 'task',
      username: actor?.username || 'admin',
      userId: actor?.id || null,
      action: 'Deleted task',
      module: 'Tasks',
      details: `${existingTask.title} was deleted.`
    });

    return { success: true };
  };

  const exportActivityLogs = logsToExport => {
    const headers = ['Username', 'Action', 'Module', 'Details', 'Timestamp'];
    const csv = [
      headers.join(','),
      ...logsToExport.map(log => [
        log.username,
        log.action,
        log.module,
        log.details || '',
        log.timestamp
      ].map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'activity-logs.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const value = {
    users,
    groups,
    tasks,
    activityLogs,
    systemNotifications,
    permissionDefinitions: PERMISSION_DEFINITIONS,
    allPermissions: ALL_PERMISSIONS,
    roleDefaultPermissions: ROLE_DEFAULT_PERMISSIONS,
    sanitizeUser,
    getUserById,
    getEffectivePermissions,
    createUser,
    updateUser,
    resetUserPassword,
    toggleUserStatus,
    deleteUser,
    createGroup,
    updateGroup,
    deleteGroup,
    createTask,
    updateTask,
    deleteTask,
    logActivity,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    exportActivityLogs
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};