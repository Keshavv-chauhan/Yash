// Format date to readable string
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Format relative time (e.g., "2 hours ago")
export const formatRelativeTime = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return formatDate(dateString);
};

// Get status badge color
export const getStatusColor = (status) => {
  switch (status) {
    case 'good':
      return '#10b981'; // green
    case 'not_good':
      return '#ef4444'; // red
    case 'pending':
      return '#f59e0b'; // orange
    default:
      return '#6b7280'; // gray
  }
};

// Get status display text
export const getStatusText = (status) => {
  switch (status) {
    case 'good':
      return 'Good';
    case 'not_good':
      return 'Not Good';
    case 'pending':
      return 'Pending';
    default:
      return 'Unknown';
  }
};

// Get role display name
export const getRoleDisplayName = (role) => {
  const roleNames = {
    admin: 'Admin',
    head: 'Head',
    worker: 'Worker'
  };
  return roleNames[role] || role;
};

// Export data to CSV
export const exportToCSV = (parts, filename = 'parts_export.csv') => {
  const headers = ['Part Name', 'Part Number', 'Added By', 'Date Added', 'Status', 'Supervisor Comments'];
  
  const csvData = parts.map(part => [
    part.partName,
    part.partNumber,
    part.addedBy,
    formatDate(part.timestamp),
    getStatusText(part.status),
    part.supervisorComments || 'N/A'
  ]);

  const csv = [
    headers.join(','),
    ...csvData.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

// Filter parts by search query
export const filterParts = (parts, searchQuery, statusFilter) => {
  let filtered = parts;

  // Apply search filter
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter(part =>
      (part.partName || '').toLowerCase().includes(query) ||
      (part.partNumber || '').toLowerCase().includes(query) ||
      (part.projectName || '').toLowerCase().includes(query) ||
      (part.projectNumber || '').toLowerCase().includes(query) ||
      (part.addedBy || '').toLowerCase().includes(query)
    );
  }

  // Apply status filter
  if (statusFilter && statusFilter !== 'all') {
    filtered = filtered.filter(part => part.status === statusFilter);
  }

  return filtered;
};
