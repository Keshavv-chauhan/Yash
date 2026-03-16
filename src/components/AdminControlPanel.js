import React, { useEffect, useMemo, useState } from 'react';
import { useAdmin } from '../contexts/AdminContext';
import { useParts } from '../contexts/PartsContext';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, formatRelativeTime, getRoleDisplayName } from '../utils/helpers';
import './AdminControlPanel.css';

const USER_FORM_TEMPLATE = {
  id: null,
  name: '',
  username: '',
  password: '',
  role: 'worker',
  groupIds: [],
  permissions: [],
  isActive: true
};

const TEAM_GROUPS = ['Designer', 'R & D', 'Production Head', 'Assembly Head'];

const EMPLOYEE_FORM_TEMPLATE = {
  name: '',
  username: '',
  password: '',
  role: 'worker'
};

const TASK_FORM_TEMPLATE = {
  id: null,
  title: '',
  description: '',
  assignedTo: '',
  priority: 'medium',
  deadline: '',
  status: 'pending'
};

const PANEL_OPTIONS = [
  { key: 'users', label: 'User Management' },
  { key: 'groups', label: 'Group Management' },
  { key: 'employees', label: 'Employee Management' },
  { key: 'tasks', label: 'Task Assignment' },
  { key: 'logs', label: 'Activity Logs' },
  { key: 'downloadApprovals', label: 'Download Approvals' },
  { key: 'notifications', label: 'Notification Center' },
  { key: 'monitoring', label: 'System Monitoring' }
];

const TASK_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'incomplete', label: 'Incomplete' }
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' }
];

const AdminControlPanel = () => {
  const { user } = useAuth();
  const {
    users,
    groups,
    tasks,
    activityLogs,
    systemNotifications,
    permissionDefinitions,
    createUser,
    updateUser,
    resetUserPassword,
    toggleUserStatus,
    deleteUser,
    updateGroup,
    createTask,
    updateTask,
    deleteTask,
    getEffectivePermissions,
    exportActivityLogs,
    markNotificationRead,
    markAllNotificationsRead
  } = useAdmin();
  const { parts, downloadRequests, reviewDownloadRequest } = useParts();
  const [activePanel, setActivePanel] = useState('users');
  const [userForm, setUserForm] = useState(USER_FORM_TEMPLATE);
  const [taskForm, setTaskForm] = useState(TASK_FORM_TEMPLATE);
  const [userFeedback, setUserFeedback] = useState('');
  const [groupFeedback, setGroupFeedback] = useState('');
  const [taskFeedback, setTaskFeedback] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [employeeForm, setEmployeeForm] = useState(EMPLOYEE_FORM_TEMPLATE);
  const [headCandidateId, setHeadCandidateId] = useState('');
  const [existingMemberId, setExistingMemberId] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [logUserFilter, setLogUserFilter] = useState('all');
  const [logTypeFilter, setLogTypeFilter] = useState('all');

  const employees = useMemo(
    () => users.filter(user => user.role !== 'admin'),
    [users]
  );

  const teamGroups = useMemo(
    () => TEAM_GROUPS.map(groupName => groups.find(group => group.name === groupName)).filter(Boolean),
    [groups]
  );

  const selectedGroup = useMemo(
    () => teamGroups.find(group => group.id === selectedGroupId) || null,
    [selectedGroupId, teamGroups]
  );

  const selectedGroupMembers = useMemo(
    () => {
      if (!selectedGroup) {
        return [];
      }

      return employees.filter(employee => (selectedGroup.members || []).includes(employee.id));
    },
    [employees, selectedGroup]
  );

  const selectedGroupHead = useMemo(
    () => selectedGroupMembers.find(member => member.id === selectedGroup?.headId) || null,
    [selectedGroup?.headId, selectedGroupMembers]
  );

  const selectedGroupWorkers = useMemo(
    () => selectedGroupMembers.filter(member => member.id !== selectedGroup?.headId),
    [selectedGroup?.headId, selectedGroupMembers]
  );

  const assignableEmployees = useMemo(
    () => {
      if (!selectedGroup) {
        return [];
      }

      const memberIds = new Set(selectedGroup.members || []);
      return employees.filter(employee => !memberIds.has(employee.id));
    },
    [employees, selectedGroup]
  );

  useEffect(() => {
    if (!teamGroups.length) {
      setSelectedGroupId(null);
      return;
    }

    const selectedStillExists = teamGroups.some(group => group.id === selectedGroupId);
    if (!selectedStillExists) {
      setSelectedGroupId(teamGroups[0].id);
    }
  }, [selectedGroupId, teamGroups]);

  const filteredLogs = useMemo(() => {
    const query = logSearch.trim().toLowerCase();

    return activityLogs.filter(log => {
      const matchesUser = logUserFilter === 'all' || log.username === logUserFilter;
      const matchesType = logTypeFilter === 'all' || log.type === logTypeFilter;
      const searchableContent = `${log.username} ${log.action} ${log.module} ${log.details}`.toLowerCase();
      const matchesSearch = !query || searchableContent.includes(query);

      return matchesUser && matchesType && matchesSearch;
    });
  }, [activityLogs, logSearch, logTypeFilter, logUserFilter]);

  const employeeMetrics = useMemo(
    () => employees.map(employee => {
      const assignedTasks = tasks.filter(task => task.assignedTo === employee.id);
      const completedTasks = assignedTasks.filter(task => task.status === 'completed');
      const recentActivity = activityLogs.find(log => log.userId === employee.id || log.username === employee.username);

      return {
        ...employee,
        assignedTasks: assignedTasks.length,
        completedTasks: completedTasks.length,
        openTasks: assignedTasks.filter(task => task.status !== 'completed').length,
        groups: (employee.groupIds || [])
          .map(groupId => groups.find(group => group.id === groupId)?.name)
          .filter(Boolean),
        recentActivity
      };
    }),
    [activityLogs, employees, groups, tasks]
  );

  const monitoringStats = useMemo(() => {
    const activeUsers = users.filter(user => user.isActive).length;
    const pendingTasks = tasks.filter(task => task.status === 'pending' || task.status === 'in_progress').length;
    const overdueTasks = tasks.filter(task => task.deadline && task.status !== 'completed' && new Date(task.deadline) < new Date()).length;
    const pendingReviews = parts.filter(part => part.status === 'pending').length;
    const unreadNotifications = systemNotifications.filter(notification => !notification.read).length;
    const pendingDownloadApprovals = downloadRequests.filter(request => request.status === 'pending').length;

    return [
      { label: 'Total Users', value: users.length, tone: 'steel' },
      { label: 'Active Accounts', value: activeUsers, tone: 'teal' },
      { label: 'Groups', value: groups.length, tone: 'amber' },
      { label: 'Open Tasks', value: pendingTasks, tone: 'red' },
      { label: 'Pending Reviews', value: pendingReviews, tone: 'teal' },
      { label: 'Unread Alerts', value: unreadNotifications, tone: 'amber' },
      { label: 'Pending Downloads', value: pendingDownloadApprovals, tone: 'steel' },
      { label: 'Overdue Tasks', value: overdueTasks, tone: 'red' }
    ];
  }, [downloadRequests, groups.length, parts, systemNotifications, tasks, users]);

  const pendingDownloadRequests = useMemo(
    () => downloadRequests.filter(request => request.status === 'pending'),
    [downloadRequests]
  );

  const recentDownloadRequests = useMemo(
    () => [...downloadRequests].slice(0, 20),
    [downloadRequests]
  );

  const handleDownloadApproval = (requestId, status) => {
    const result = reviewDownloadRequest({
      requestId,
      status,
      reviewedBy: user?.name || 'Admin'
    });

    if (!result.success) {
      setTaskFeedback(result.message);
    }
  };

  const resetUserForm = () => {
    setUserForm(USER_FORM_TEMPLATE);
  };

  const resetTaskForm = () => {
    setTaskForm(TASK_FORM_TEMPLATE);
  };

  const toggleSelection = (collection, value) => (
    collection.includes(value)
      ? collection.filter(item => item !== value)
      : [...collection, value]
  );

  const handleUserPermissionToggle = permissionKey => {
    setUserForm(currentForm => ({
      ...currentForm,
      permissions: toggleSelection(currentForm.permissions, permissionKey)
    }));
  };

  const handleUserGroupToggle = groupId => {
    setUserForm(currentForm => ({
      ...currentForm,
      groupIds: toggleSelection(currentForm.groupIds, groupId)
    }));
  };

  const handleSubmitUser = event => {
    event.preventDefault();
    setUserFeedback('');

    if (!userForm.name.trim() || !userForm.username.trim()) {
      setUserFeedback('Name and username are required.');
      return;
    }

    if (!userForm.id && !userForm.password.trim()) {
      setUserFeedback('Password is required for new users.');
      return;
    }

    const payload = {
      name: userForm.name,
      username: userForm.username,
      role: userForm.role,
      groupIds: userForm.groupIds,
      permissions: userForm.permissions,
      isActive: userForm.isActive
    };

    const result = userForm.id
      ? updateUser(userForm.id, payload)
      : createUser({ ...payload, password: userForm.password });

    if (!result.success) {
      setUserFeedback(result.message);
      return;
    }

    if (userForm.id && userForm.password.trim()) {
      const passwordResult = resetUserPassword(userForm.id, userForm.password.trim());
      if (!passwordResult.success) {
        setUserFeedback(passwordResult.message);
        return;
      }
    }

    const successMessage = userForm.id ? 'User updated successfully.' : 'User created successfully.';
    resetUserForm();
    setUserFeedback(successMessage);
  };

  const handleEditUser = user => {
    setActivePanel('users');
    setUserForm({
      id: user.id,
      name: user.name,
      username: user.username,
      password: '',
      role: user.role,
      groupIds: user.groupIds || [],
      permissions: user.permissions || [],
      isActive: user.isActive
    });
    setUserFeedback('Editing selected user.');
  };

  const handleDeleteUser = userId => {
    if (!window.confirm('Delete this user account?')) {
      return;
    }

    const result = deleteUser(userId);
    setUserFeedback(result.success ? 'User deleted successfully.' : result.message);
  };

  const handleSelectGroup = groupId => {
    setSelectedGroupId(groupId);
    setHeadCandidateId('');
    setExistingMemberId('');
    setGroupFeedback('');
  };

  const handleSetGroupHead = () => {
    if (!selectedGroup) {
      setGroupFeedback('Select a group first.');
      return;
    }

    if (!headCandidateId) {
      setGroupFeedback('Select an employee to set as group head.');
      return;
    }

    const nextHeadId = Number(headCandidateId);
    const previousHeadId = selectedGroup.headId;
    const nextMembers = [...new Set([...(selectedGroup.members || []), nextHeadId])];
    const result = updateGroup(selectedGroup.id, {
      members: nextMembers,
      headId: nextHeadId
    });

    if (result.success) {
      updateUser(nextHeadId, { role: 'head' }, { suppressAudit: true });
      if (previousHeadId && previousHeadId !== nextHeadId) {
        updateUser(previousHeadId, { role: 'worker' }, { suppressAudit: true });
      }
    }

    setGroupFeedback(result.success ? 'Group head updated.' : result.message);
  };

  const handleAssignExistingEmployee = () => {
    if (!selectedGroup) {
      setGroupFeedback('Select a group first.');
      return;
    }

    if (!existingMemberId) {
      setGroupFeedback('Choose an employee to add.');
      return;
    }

    const nextUserId = Number(existingMemberId);
    const nextMembers = [...new Set([...(selectedGroup.members || []), nextUserId])];
    const result = updateGroup(selectedGroup.id, { members: nextMembers });

    if (result.success) {
      setExistingMemberId('');
    }
    setGroupFeedback(result.success ? 'Employee added to group.' : result.message);
  };

  const handleRemoveEmployeeFromGroup = userId => {
    if (!selectedGroup) {
      return;
    }

    const nextMembers = (selectedGroup.members || []).filter(memberId => memberId !== userId);
    const nextHeadId = selectedGroup.headId === userId ? null : selectedGroup.headId;
    const result = updateGroup(selectedGroup.id, {
      members: nextMembers,
      headId: nextHeadId
    });

    setGroupFeedback(result.success ? 'Employee removed from group.' : result.message);
  };

  const handleCreateEmployeeInGroup = event => {
    event.preventDefault();

    if (!selectedGroup) {
      setGroupFeedback('Select a group first.');
      return;
    }

    if (!employeeForm.name.trim() || !employeeForm.username.trim() || !employeeForm.password.trim()) {
      setGroupFeedback('Name, username, and password are required to add an employee.');
      return;
    }

    const result = createUser({
      name: employeeForm.name,
      username: employeeForm.username,
      password: employeeForm.password,
      role: employeeForm.role,
      groupIds: [selectedGroup.id],
      permissions: [],
      isActive: true
    });

    if (!result.success) {
      setGroupFeedback(result.message);
      return;
    }

    setEmployeeForm(EMPLOYEE_FORM_TEMPLATE);
    setGroupFeedback('Employee created and assigned to selected group.');
  };

  const handleSubmitTask = event => {
    event.preventDefault();
    setTaskFeedback('');

    if (!taskForm.title.trim() || !taskForm.assignedTo) {
      setTaskFeedback('Task title and assigned employee are required.');
      return;
    }

    const payload = {
      title: taskForm.title,
      description: taskForm.description,
      assignedTo: taskForm.assignedTo,
      priority: taskForm.priority,
      deadline: taskForm.deadline,
      status: taskForm.status
    };

    const result = taskForm.id
      ? updateTask(taskForm.id, payload)
      : createTask(payload);

    if (!result.success) {
      setTaskFeedback(result.message);
      return;
    }

    const successMessage = taskForm.id ? 'Task updated successfully.' : 'Task assigned successfully.';
    resetTaskForm();
    setTaskFeedback(successMessage);
  };

  const handleEditTask = task => {
    setActivePanel('tasks');
    setTaskForm({
      id: task.id,
      title: task.title,
      description: task.description,
      assignedTo: String(task.assignedTo),
      priority: task.priority,
      deadline: task.deadline || '',
      status: task.status
    });
    setTaskFeedback('Editing selected task.');
  };

  const handleDeleteTask = taskId => {
    if (!window.confirm('Delete this task?')) {
      return;
    }

    const result = deleteTask(taskId);
    setTaskFeedback(result.success ? 'Task deleted successfully.' : result.message);
  };

  const handleExportLogs = () => {
    exportActivityLogs(filteredLogs);
  };

  return (
    <div className="admin-control-panel">
      <section className="admin-hero">
        <div>
          <p className="admin-eyebrow">Industrial administration</p>
          <h2>Admin Control Panel</h2>
          <p className="admin-hero-copy">
            Control users, groups, permissions, employee workloads, activity history, and live operational alerts from one dashboard.
          </p>
        </div>
        <div className="admin-hero-metrics">
          {monitoringStats.slice(0, 4).map(stat => (
            <div key={stat.label} className={`hero-metric-card ${stat.tone}`}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-panel-tabs">
        {PANEL_OPTIONS.map(panel => (
          <button
            key={panel.key}
            type="button"
            className={`admin-panel-tab ${activePanel === panel.key ? 'active' : ''}`}
            onClick={() => setActivePanel(panel.key)}
          >
            {panel.label}
          </button>
        ))}
      </section>

      {activePanel === 'users' && (
        <section className="admin-section-grid">
          <div className="admin-card admin-form-card">
            <div className="admin-card-header">
              <h3>{userForm.id ? 'Edit User' : 'Create New User'}</h3>
              {userForm.id && (
                <button type="button" className="ghost-action" onClick={resetUserForm}>
                  Clear
                </button>
              )}
            </div>

            <form className="admin-form" onSubmit={handleSubmitUser}>
              <label>
                <span>Name</span>
                <input
                  type="text"
                  value={userForm.name}
                  onChange={event => setUserForm(currentForm => ({ ...currentForm, name: event.target.value }))}
                  placeholder="Employee or supplier name"
                />
              </label>

              <label>
                <span>Username</span>
                <input
                  type="text"
                  value={userForm.username}
                  onChange={event => setUserForm(currentForm => ({ ...currentForm, username: event.target.value }))}
                  placeholder="Login username"
                />
              </label>

              <div className="admin-form-row">
                <label>
                  <span>{userForm.id ? 'New Password' : 'Password'}</span>
                  <input
                    type="text"
                    value={userForm.password}
                    onChange={event => setUserForm(currentForm => ({ ...currentForm, password: event.target.value }))}
                    placeholder={userForm.id ? 'Leave blank to keep current password' : 'Temporary password'}
                  />
                </label>

                <label>
                  <span>Role</span>
                  <select
                    value={userForm.role}
                    onChange={event => setUserForm(currentForm => ({ ...currentForm, role: event.target.value }))}
                  >
                    <option value="worker">Worker</option>
                    <option value="head">Head</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
              </div>

              <div className="admin-toggle-block">
                <div className="admin-block-header">
                  <h4>Group Assignment</h4>
                  <span>{userForm.groupIds.length} selected</span>
                </div>
                <div className="chip-selector-grid">
                  {groups.map(group => (
                    <button
                      key={group.id}
                      type="button"
                      className={`selector-chip ${userForm.groupIds.includes(group.id) ? 'selected' : ''}`}
                      onClick={() => handleUserGroupToggle(group.id)}
                    >
                      {group.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-toggle-block">
                <div className="admin-block-header">
                  <h4>Permission Toggles</h4>
                  <span>{userForm.permissions.length} direct permissions</span>
                </div>
                <div className="permission-toggle-grid">
                  {permissionDefinitions.map(permission => (
                    <label key={permission.key} className="permission-toggle-card">
                      <div>
                        <strong>{permission.label}</strong>
                        <span>{permission.module}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={userForm.permissions.includes(permission.key)}
                        onChange={() => handleUserPermissionToggle(permission.key)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-checkbox">
                <input
                  type="checkbox"
                  checked={userForm.isActive}
                  onChange={event => setUserForm(currentForm => ({ ...currentForm, isActive: event.target.checked }))}
                />
                <span>Account enabled</span>
              </label>

              {userFeedback && <div className="admin-feedback">{userFeedback}</div>}

              <button type="submit" className="primary-action">
                {userForm.id ? 'Save User Changes' : 'Create User'}
              </button>
            </form>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Existing Users</h3>
              <span>{users.length} total accounts</span>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Groups</th>
                    <th>Access</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>
                        <div className="table-primary">{user.name}</div>
                        <div className="table-secondary">@{user.username}</div>
                      </td>
                      <td>{getRoleDisplayName(user.role)}</td>
                      <td>
                        <div className="mini-chip-list">
                          {(user.groupIds || []).map(groupId => groups.find(group => group.id === groupId)?.name).filter(Boolean).map(groupName => (
                            <span key={groupName} className="mini-chip">{groupName}</span>
                          ))}
                        </div>
                      </td>
                      <td>{getEffectivePermissions(user.id).length} permissions</td>
                      <td>
                        <span className={`status-pill ${user.isActive ? 'success' : 'muted'}`}>
                          {user.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="ghost-action" onClick={() => handleEditUser(user)}>
                            Edit
                          </button>
                          <button type="button" className="ghost-action" onClick={() => toggleUserStatus(user.id)}>
                            {user.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button type="button" className="danger-action" onClick={() => handleDeleteUser(user.id)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activePanel === 'groups' && (
        <section className="admin-section-grid">
          <div className="admin-card admin-form-card group-selector-panel">
            <div className="admin-card-header">
              <h3>Teams</h3>
              <span>{teamGroups.length} predefined groups</span>
            </div>

            <div className="group-card-grid">
              {teamGroups.map(group => {
                const head = users.find(existingUser => existingUser.id === group.headId);

                return (
                  <article
                    key={group.id}
                    className={`group-card ${selectedGroupId === group.id ? 'active' : ''}`}
                  >
                    <button
                      type="button"
                      className="group-card-select"
                      onClick={() => handleSelectGroup(group.id)}
                    >
                      <div className="group-card-top">
                        <div>
                          <h4>{group.name}</h4>
                          <p>{group.description}</p>
                        </div>
                        <span className="status-pill steel">{(group.members || []).length} members</span>
                      </div>
                      <div className="group-card-meta">
                        <p>Head: {head?.name || 'Not assigned'}</p>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Selected Group Details</h3>
              <span>{selectedGroup?.name || 'Select a group'}</span>
            </div>

            {!selectedGroup ? (
              <p className="table-secondary">Select a group card to manage team head and employees.</p>
            ) : (
              <div className="group-management-detail">
                <div className="admin-toggle-block">
                  <div className="admin-block-header">
                    <h4>Group Head</h4>
                    <span>One head per group</span>
                  </div>
                  <div className="group-head-card">
                    <div>
                      <strong>{selectedGroupHead?.name || 'No head assigned'}</strong>
                      <p>{selectedGroupHead ? `@${selectedGroupHead.username}` : 'Choose an employee below to set as head.'}</p>
                    </div>
                    {selectedGroupHead && <span className="status-pill success">Head</span>}
                  </div>
                  <div className="admin-form-row">
                    <label>
                      <span>Set Head</span>
                      <select value={headCandidateId} onChange={event => setHeadCandidateId(event.target.value)}>
                        <option value="">Select employee</option>
                        {selectedGroupMembers.map(member => (
                          <option key={member.id} value={member.id}>{member.name}</option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="primary-action" onClick={handleSetGroupHead}>
                      Save Head
                    </button>
                  </div>
                </div>

                <div className="admin-toggle-block">
                  <div className="admin-block-header">
                    <h4>Employees</h4>
                    <span>{selectedGroupWorkers.length} workers</span>
                  </div>
                  <div className="group-worker-list">
                    {selectedGroupWorkers.length === 0 && <p className="table-secondary">No workers in this group yet.</p>}
                    {selectedGroupWorkers.map(worker => (
                      <article key={worker.id} className="group-worker-card">
                        <div>
                          <strong>{worker.name}</strong>
                          <span>@{worker.username} · {getRoleDisplayName(worker.role)}</span>
                        </div>
                        <button
                          type="button"
                          className="danger-action"
                          onClick={() => handleRemoveEmployeeFromGroup(worker.id)}
                        >
                          Remove
                        </button>
                      </article>
                    ))}
                  </div>

                  <div className="admin-form-row group-existing-row">
                    <label>
                      <span>Add Existing Employee</span>
                      <select value={existingMemberId} onChange={event => setExistingMemberId(event.target.value)}>
                        <option value="">Select employee</option>
                        {assignableEmployees.map(employee => (
                          <option key={employee.id} value={employee.id}>{employee.name}</option>
                        ))}
                      </select>
                    </label>
                    <button type="button" className="ghost-action" onClick={handleAssignExistingEmployee}>
                      Add Existing
                    </button>
                  </div>

                  <form className="admin-form" onSubmit={handleCreateEmployeeInGroup}>
                    <div className="admin-form-row">
                      <label>
                        <span>Employee Name</span>
                        <input
                          type="text"
                          value={employeeForm.name}
                          onChange={event => setEmployeeForm(currentForm => ({ ...currentForm, name: event.target.value }))}
                          placeholder="Worker name"
                        />
                      </label>
                      <label>
                        <span>Username</span>
                        <input
                          type="text"
                          value={employeeForm.username}
                          onChange={event => setEmployeeForm(currentForm => ({ ...currentForm, username: event.target.value }))}
                          placeholder="Login username"
                        />
                      </label>
                    </div>

                    <div className="admin-form-row">
                      <label>
                        <span>Password</span>
                        <input
                          type="text"
                          value={employeeForm.password}
                          onChange={event => setEmployeeForm(currentForm => ({ ...currentForm, password: event.target.value }))}
                          placeholder="Temporary password"
                        />
                      </label>
                      <label>
                        <span>Role</span>
                        <select
                          value={employeeForm.role}
                          onChange={event => setEmployeeForm(currentForm => ({ ...currentForm, role: event.target.value }))}
                        >
                          <option value="worker">Worker</option>
                          <option value="head">Head</option>
                        </select>
                      </label>
                    </div>

                    <button type="submit" className="primary-action">Add Employee To Group</button>
                  </form>
                </div>

                {groupFeedback && <div className="admin-feedback">{groupFeedback}</div>}
              </div>
            )}
          </div>
        </section>
      )}

      {activePanel === 'employees' && (
        <section className="admin-card">
          <div className="admin-card-header">
            <h3>Employee Management</h3>
            <span>Productivity and assignment overview</span>
          </div>

          <div className="employee-grid">
            {employeeMetrics.map(employee => (
              <article key={employee.id} className="employee-card">
                <div className="employee-card-top">
                  <div>
                    <h4>{employee.name}</h4>
                    <p>{getRoleDisplayName(employee.role)}</p>
                  </div>
                  <span className={`status-pill ${employee.isActive ? 'success' : 'muted'}`}>
                    {employee.isActive ? 'Available' : 'Disabled'}
                  </span>
                </div>

                <div className="employee-stats">
                  <div>
                    <span>Groups</span>
                    <strong>{employee.groups.join(', ') || 'Unassigned'}</strong>
                  </div>
                  <div>
                    <span>Tasks</span>
                    <strong>{employee.assignedTasks} assigned</strong>
                  </div>
                  <div>
                    <span>Completed</span>
                    <strong>{employee.completedTasks}</strong>
                  </div>
                  <div>
                    <span>Open</span>
                    <strong>{employee.openTasks}</strong>
                  </div>
                </div>

                <div className="employee-activity-line">
                  <span>Recent activity</span>
                  <strong>
                    {employee.recentActivity
                      ? `${employee.recentActivity.action} · ${formatRelativeTime(employee.recentActivity.timestamp)}`
                      : 'No recent activity'}
                  </strong>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {activePanel === 'tasks' && (
        <section className="admin-section-grid">
          <div className="admin-card admin-form-card">
            <div className="admin-card-header">
              <h3>{taskForm.id ? 'Update Task' : 'Assign New Task'}</h3>
              {taskForm.id && (
                <button type="button" className="ghost-action" onClick={resetTaskForm}>
                  Clear
                </button>
              )}
            </div>

            <form className="admin-form" onSubmit={handleSubmitTask}>
              <label>
                <span>Task Title</span>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={event => setTaskForm(currentForm => ({ ...currentForm, title: event.target.value }))}
                  placeholder="Quality review follow-up"
                />
              </label>

              <label>
                <span>Description</span>
                <textarea
                  rows={4}
                  value={taskForm.description}
                  onChange={event => setTaskForm(currentForm => ({ ...currentForm, description: event.target.value }))}
                  placeholder="Define the deliverable and expected outcome"
                />
              </label>

              <div className="admin-form-row">
                <label>
                  <span>Assigned Employee</span>
                  <select
                    value={taskForm.assignedTo}
                    onChange={event => setTaskForm(currentForm => ({ ...currentForm, assignedTo: event.target.value }))}
                  >
                    <option value="">Select employee</option>
                    {employees.filter(employee => employee.isActive).map(employee => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Priority</span>
                  <select
                    value={taskForm.priority}
                    onChange={event => setTaskForm(currentForm => ({ ...currentForm, priority: event.target.value }))}
                  >
                    {PRIORITY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="admin-form-row">
                <label>
                  <span>Deadline</span>
                  <input
                    type="date"
                    value={taskForm.deadline}
                    onChange={event => setTaskForm(currentForm => ({ ...currentForm, deadline: event.target.value }))}
                  />
                </label>

                <label>
                  <span>Status</span>
                  <select
                    value={taskForm.status}
                    onChange={event => setTaskForm(currentForm => ({ ...currentForm, status: event.target.value }))}
                  >
                    {TASK_STATUS_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {taskFeedback && <div className="admin-feedback">{taskFeedback}</div>}

              <button type="submit" className="primary-action">
                {taskForm.id ? 'Save Task Changes' : 'Assign Task'}
              </button>
            </form>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3>Task Queue</h3>
              <span>{tasks.length} tracked tasks</span>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Assignee</th>
                    <th>Priority</th>
                    <th>Deadline</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => {
                    const assignee = users.find(user => user.id === task.assignedTo);

                    return (
                      <tr key={task.id}>
                        <td>
                          <div className="table-primary">{task.title}</div>
                          <div className="table-secondary">{task.description}</div>
                        </td>
                        <td>{assignee?.name || 'Unassigned'}</td>
                        <td>
                          <span className={`status-pill priority-${task.priority}`}>{task.priority}</span>
                        </td>
                        <td>{task.deadline ? formatDate(task.deadline) : 'No deadline'}</td>
                        <td>
                          <select
                            className="table-select"
                            value={task.status}
                            onChange={event => updateTask(task.id, { status: event.target.value })}
                          >
                            {TASK_STATUS_OPTIONS.map(option => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button type="button" className="ghost-action" onClick={() => handleEditTask(task)}>
                              Edit
                            </button>
                            <button type="button" className="danger-action" onClick={() => handleDeleteTask(task.id)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activePanel === 'logs' && (
        <section className="admin-card">
          <div className="admin-card-header split">
            <div>
              <h3>Activity Log Panel</h3>
              <span>Audit log of authentication, parts, tasks, and permission changes</span>
            </div>
            <button type="button" className="primary-action small" onClick={handleExportLogs}>
              Export Logs
            </button>
          </div>

          <div className="log-filter-bar">
            <input
              type="text"
              value={logSearch}
              onChange={event => setLogSearch(event.target.value)}
              placeholder="Search logs"
            />
            <select value={logUserFilter} onChange={event => setLogUserFilter(event.target.value)}>
              <option value="all">All users</option>
              {[...new Set(activityLogs.map(log => log.username))].map(username => (
                <option key={username} value={username}>
                  {username}
                </option>
              ))}
            </select>
            <select value={logTypeFilter} onChange={event => setLogTypeFilter(event.target.value)}>
              <option value="all">All activity types</option>
              {[...new Set(activityLogs.map(log => log.type))].map(type => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td>{log.username}</td>
                    <td>{log.action}</td>
                    <td>{log.module}</td>
                    <td>{log.details || 'No additional details'}</td>
                    <td>{formatDate(log.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activePanel === 'notifications' && (
        <section className="admin-card">
          <div className="admin-card-header split">
            <div>
              <h3>Notification Center</h3>
              <span>Recent operational alerts and system events</span>
            </div>
            <button type="button" className="ghost-action" onClick={markAllNotificationsRead}>
              Mark all read
            </button>
          </div>

          <div className="notification-feed">
            {systemNotifications.map(notification => (
              <button
                key={notification.id}
                type="button"
                className={`notification-feed-item ${notification.read ? 'read' : 'unread'}`}
                onClick={() => markNotificationRead(notification.id)}
              >
                <div className="notification-feed-top">
                  <div>
                    <strong>{notification.title}</strong>
                    <span>{notification.userName} · {notification.module}</span>
                  </div>
                  <span className={`status-pill ${notification.severity === 'warning' ? 'warning' : notification.severity === 'success' ? 'success' : 'steel'}`}>
                    {notification.severity}
                  </span>
                </div>
                <p>{notification.message}</p>
                <time>{formatRelativeTime(notification.timestamp)}</time>
              </button>
            ))}
          </div>
        </section>
      )}

      {activePanel === 'downloadApprovals' && (
        <section className="admin-card">
          <div className="admin-card-header split">
            <div>
              <h3>Download Approval Queue</h3>
              <span>Approve or reject DWG/PDF download requests from users</span>
            </div>
            <span className="status-pill warning">{pendingDownloadRequests.length} pending</span>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Requester</th>
                  <th>Part</th>
                  <th>File Type</th>
                  <th>Requested At</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentDownloadRequests.map(request => {
                  const part = parts.find(existingPart => existingPart.id === request.partId);

                  return (
                    <tr key={request.id}>
                      <td>{request.requestedBy}</td>
                      <td>
                        <div className="table-primary">{part?.partName || 'Unknown part'}</div>
                        <div className="table-secondary">{part?.partNumber || 'N/A'}</div>
                      </td>
                      <td>{request.fileType.toUpperCase()}</td>
                      <td>{formatDate(request.requestedAt)}</td>
                      <td>
                        <span className={`status-pill ${request.status === 'approved' ? 'success' : request.status === 'rejected' ? 'warning' : 'steel'}`}>
                          {request.status}
                        </span>
                      </td>
                      <td>
                        {request.status === 'pending' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="ghost-action"
                              onClick={() => handleDownloadApproval(request.id, 'approved')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="danger-action"
                              onClick={() => handleDownloadApproval(request.id, 'rejected')}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="table-secondary">Reviewed by {request.reviewedBy || 'Admin'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activePanel === 'monitoring' && (
        <section className="admin-card">
          <div className="admin-card-header">
            <h3>System Monitoring</h3>
            <span>Live system health snapshot for parts operations</span>
          </div>

          <div className="monitoring-grid">
            {monitoringStats.map(stat => (
              <article key={stat.label} className={`monitoring-card ${stat.tone}`}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </article>
            ))}
          </div>

          <div className="monitoring-detail-grid">
            <div className="monitoring-detail-card">
              <h4>Parts Throughput</h4>
              <p>{parts.length} total parts tracked, {parts.filter(part => part.status === 'good').length} approved, {parts.filter(part => part.status === 'not_good').length} rejected.</p>
            </div>
            <div className="monitoring-detail-card">
              <h4>Task Flow</h4>
              <p>{tasks.filter(task => task.status === 'completed').length} completed tasks, {tasks.filter(task => task.status !== 'completed').length} still active across the workforce.</p>
            </div>
            <div className="monitoring-detail-card">
              <h4>Security Visibility</h4>
              <p>{activityLogs.filter(log => log.type === 'auth').length} authentication events have been recorded in the current audit history.</p>
            </div>
            <div className="monitoring-detail-card">
              <h4>Operational Alerts</h4>
              <p>{systemNotifications.length} system notifications are being tracked in the admin notification feed.</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default AdminControlPanel;