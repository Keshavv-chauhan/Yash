import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAdmin } from './AdminContext';

const PartsContext = createContext();
const STORAGE_KEYS = {
  parts: 'parts',
  projects: 'projects',
  downloadRequests: 'downloadRequests'
};

const buildProjectLookupKey = (projectName, projectNumber) => `${projectName}__${projectNumber}`;

const deriveProjectsFromParts = parts => {
  const seen = new Set();
  const derivedProjects = [];

  parts.forEach(part => {
    const key = buildProjectLookupKey(part.projectName, part.projectNumber);
    if (seen.has(key)) {
      return;
    }

    seen.add(key);
    derivedProjects.push({
      id: Date.now() + Math.floor(Math.random() * 1000) + derivedProjects.length,
      projectName: part.projectName,
      projectNumber: part.projectNumber,
      createdAt: part.timestamp || new Date().toISOString()
    });
  });

  return derivedProjects;
};

const normalizePart = part => ({
  ...part,
  projectName: part.projectName || 'General Project',
  projectNumber: part.projectNumber || 'GEN-001',
  files: {
    dwg: part.files?.dwg || null,
    pdf: part.files?.pdf || null
  }
});

export const useParts = () => {
  const context = useContext(PartsContext);
  if (!context) {
    throw new Error('useParts must be used within a PartsProvider');
  }
  return context;
};

export const PartsProvider = ({ children }) => {
  const { addNotification: addSystemNotification, logActivity } = useAdmin();
  const [parts, setParts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [downloadRequests, setDownloadRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const savedParts = localStorage.getItem(STORAGE_KEYS.parts);
    if (savedParts) {
      const parsedParts = JSON.parse(savedParts).map(normalizePart);
      setParts(parsedParts);
      localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(parsedParts));
    } else {
      const sampleParts = [
        {
          id: 1,
          projectName: 'Hydraulic Assembly Upgrade',
          projectNumber: 'PRJ-1001',
          partName: 'Hydraulic Pump Model HP-2000',
          partNumber: 'HP2000-A1',
          addedBy: 'ABC Suppliers',
          addedById: 3,
          timestamp: new Date('2026-03-08T10:30:00').toISOString(),
          status: 'good',
          supervisorComments: 'Quality verified. Meets specifications.',
          reviewedBy: 'Supervisor Smith',
          reviewedAt: new Date('2026-03-08T14:20:00').toISOString(),
          files: {
            dwg: null,
            pdf: null
          }
        },
        {
          id: 2,
          projectName: 'Bearing Replacement Program',
          projectNumber: 'PRJ-1002',
          partName: 'Industrial Bearing Set',
          partNumber: 'BR-5500-X',
          addedBy: 'XYZ Parts Co.',
          addedById: 5,
          timestamp: new Date('2026-03-09T09:15:00').toISOString(),
          status: 'not_good',
          supervisorComments: 'Dimensions do not match specifications. Diameter off by 0.5mm.',
          reviewedBy: 'Supervisor Smith',
          reviewedAt: new Date('2026-03-09T11:45:00').toISOString(),
          files: {
            dwg: null,
            pdf: null
          }
        },
        {
          id: 3,
          projectName: 'Hydraulic Assembly Upgrade',
          projectNumber: 'PRJ-1001',
          partName: 'Steel Coupling Joint',
          partNumber: 'SCJ-8800',
          addedBy: 'ABC Suppliers',
          addedById: 3,
          timestamp: new Date('2026-03-10T08:00:00').toISOString(),
          status: 'pending',
          supervisorComments: '',
          reviewedBy: null,
          reviewedAt: null,
          files: {
            dwg: null,
            pdf: null
          }
        }
      ];
      setParts(sampleParts);
      localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(sampleParts));
    }

    const savedRequests = localStorage.getItem(STORAGE_KEYS.downloadRequests);
    if (savedRequests) {
      setDownloadRequests(JSON.parse(savedRequests));
    }

    const savedProjects = localStorage.getItem(STORAGE_KEYS.projects);
    if (savedProjects) {
      setProjects(JSON.parse(savedProjects));
    } else {
      const storedParts = localStorage.getItem(STORAGE_KEYS.parts);
      const parsedParts = storedParts ? JSON.parse(storedParts).map(normalizePart) : [];
      const derivedProjects = deriveProjectsFromParts(parsedParts);
      setProjects(derivedProjects);
      localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(derivedProjects));
    }
  }, []);

  const saveParts = updatedParts => {
    setParts(updatedParts);
    localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(updatedParts));
  };

  const saveProjects = updatedProjects => {
    setProjects(updatedProjects);
    localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(updatedProjects));
  };

  const saveDownloadRequests = updatedRequests => {
    setDownloadRequests(updatedRequests);
    localStorage.setItem(STORAGE_KEYS.downloadRequests, JSON.stringify(updatedRequests));
  };

  const addProject = projectData => {
    const projectName = projectData.projectName.trim();
    const projectNumber = projectData.projectNumber.trim().toUpperCase();

    const duplicate = projects.some(project =>
      buildProjectLookupKey(project.projectName.toLowerCase(), project.projectNumber.toLowerCase()) ===
      buildProjectLookupKey(projectName.toLowerCase(), projectNumber.toLowerCase())
    );

    if (duplicate) {
      return { success: false, message: 'Project with this name and number already exists.' };
    }

    const newProject = {
      id: Date.now(),
      projectName,
      projectNumber,
      createdAt: new Date().toISOString()
    };

    const updatedProjects = [newProject, ...projects];
    saveProjects(updatedProjects);

    addSystemNotification({
      type: 'project_added',
      title: 'Project added',
      message: `${projectName} (${projectNumber}) was created.`,
      module: 'Projects',
      severity: 'info',
      userId: projectData.createdById,
      userName: projectData.createdBy
    });

    logActivity({
      type: 'project',
      username: projectData.createdBy,
      userId: projectData.createdById,
      action: 'Created project',
      module: 'Projects',
      details: `${projectName} (${projectNumber}) created.`
    });

    return { success: true, project: newProject };
  };

  const addPart = partData => {
    const projectName = partData.projectName.trim();
    const projectNumber = partData.projectNumber.trim().toUpperCase();
    const projectExists = projects.some(project =>
      buildProjectLookupKey(project.projectName.toLowerCase(), project.projectNumber.toLowerCase()) ===
      buildProjectLookupKey(projectName.toLowerCase(), projectNumber.toLowerCase())
    );

    if (!projectExists) {
      const fallbackProject = {
        id: Date.now() + 1,
        projectName,
        projectNumber,
        createdAt: new Date().toISOString()
      };
      saveProjects([fallbackProject, ...projects]);
    }

    const newPart = {
      id: Date.now(),
      ...normalizePart(partData),
      timestamp: new Date().toISOString(),
      status: 'pending',
      supervisorComments: '',
      reviewedBy: null,
      reviewedAt: null
    };
    const updatedParts = [...parts, newPart];
    saveParts(updatedParts);
    addNotification({
      type: 'part_added',
      message: `New part "${newPart.partName}" was submitted and is pending review.`,
      partId: newPart.id,
      timestamp: new Date().toISOString()
    });
    addSystemNotification({
      type: 'part_added',
      title: 'New part added',
      message: `${newPart.addedBy} submitted ${newPart.partName}.`,
      module: 'Parts',
      severity: 'info',
      userId: newPart.addedById,
      userName: newPart.addedBy
    });
    logActivity({
      type: 'part',
      username: newPart.addedBy,
      userId: newPart.addedById,
      action: 'Added new part',
      module: 'Parts',
      details: `${newPart.projectName} (${newPart.projectNumber}) -> ${newPart.partName} (${newPart.partNumber}) submitted for review.`
    });
    return newPart;
  };

  const updatePart = (partId, updates) => {
    const updatedParts = parts.map(part =>
      part.id === partId ? { ...part, ...updates } : part
    );
    saveParts(updatedParts);
    
    // Create notification if status changed
    if (updates.status && updates.status !== 'pending') {
      const part = parts.find(p => p.id === partId);
      if (part) {
        addNotification({
          type: 'part_reviewed',
          message: `Part "${part.partName}" has been marked as ${updates.status === 'good' ? 'Good' : 'Not Good'}`,
          partId: partId,
          timestamp: new Date().toISOString()
        });
        addSystemNotification({
          type: 'part_reviewed',
          title: 'Part review completed',
          message: `${part.partName} was marked ${updates.status === 'good' ? 'Good' : 'Not Good'}.`,
          module: 'Quality',
          severity: updates.status === 'good' ? 'success' : 'warning',
          userName: updates.reviewedBy || 'Supervisor'
        });
        logActivity({
          type: 'part_reviewed',
          username: updates.reviewedBy || 'Supervisor',
          action: 'Reviewed part',
          module: 'Quality',
          details: `${part.partName} review status set to ${updates.status}.`
        });
      }
    }
  };

  const deletePart = (partId) => {
    const existingPart = parts.find(part => part.id === partId);
    const updatedParts = parts.filter(part => part.id !== partId);
    saveParts(updatedParts);
    if (existingPart) {
      addSystemNotification({
        type: 'part_deleted',
        title: 'Part deleted',
        message: `${existingPart.partName} was removed from the catalog.`,
        module: 'Parts',
        severity: 'warning',
        userId: existingPart.addedById,
        userName: existingPart.addedBy
      });
      logActivity({
        type: 'part_deleted',
        username: 'system',
        action: 'Deleted part',
        module: 'Parts',
        details: `${existingPart.partName} (${existingPart.partNumber}) was deleted.`
      });
    }
  };

  const reviewPart = (partId, status, comments, reviewerName) => {
    updatePart(partId, {
      status,
      supervisorComments: comments,
      reviewedBy: reviewerName,
      reviewedAt: new Date().toISOString()
    });
  };

  const requestFileDownload = ({ partId, fileType, requestedBy, requestedById }) => {
    const part = parts.find(existingPart => existingPart.id === partId);
    if (!part) {
      return { success: false, message: 'Part not found.' };
    }

    const file = part.files?.[fileType];
    if (!file) {
      return { success: false, message: `No ${fileType.toUpperCase()} file available for this part.` };
    }

    const existingPending = downloadRequests.find(request =>
      request.partId === partId &&
      request.fileType === fileType &&
      request.requestedById === requestedById &&
      request.status === 'pending'
    );

    if (existingPending) {
      return { success: false, message: 'A download request is already pending admin approval.' };
    }

    const request = {
      id: Date.now(),
      partId,
      fileType,
      fileName: file.name,
      requestedBy,
      requestedById,
      requestedAt: new Date().toISOString(),
      status: 'pending',
      adminComment: '',
      reviewedBy: null,
      reviewedAt: null
    };

    const updatedRequests = [request, ...downloadRequests];
    saveDownloadRequests(updatedRequests);

    addSystemNotification({
      type: 'download_request',
      title: 'File download approval required',
      message: `${requestedBy} requested ${fileType.toUpperCase()} download for ${part.partName}.`,
      module: 'Parts',
      severity: 'warning',
      userId: requestedById,
      userName: requestedBy
    });

    logActivity({
      type: 'download_request',
      username: requestedBy,
      userId: requestedById,
      action: 'Requested file download',
      module: 'Parts',
      details: `${fileType.toUpperCase()} download requested for ${part.partName} (${part.partNumber}).`
    });

    return { success: true, request };
  };

  const reviewDownloadRequest = ({ requestId, status, reviewedBy, adminComment = '' }) => {
    const targetRequest = downloadRequests.find(request => request.id === requestId);
    if (!targetRequest) {
      return { success: false, message: 'Download request not found.' };
    }

    if (targetRequest.status !== 'pending') {
      return { success: false, message: 'This request has already been reviewed.' };
    }

    const updatedRequests = downloadRequests.map(request =>
      request.id === requestId
        ? {
            ...request,
            status,
            reviewedBy,
            reviewedAt: new Date().toISOString(),
            adminComment
          }
        : request
    );

    saveDownloadRequests(updatedRequests);

    const part = parts.find(existingPart => existingPart.id === targetRequest.partId);
    addSystemNotification({
      type: 'download_request_reviewed',
      title: `Download request ${status}`,
      message: `${targetRequest.fileType.toUpperCase()} request for ${part?.partName || 'part'} was ${status}.`,
      module: 'Administration',
      severity: status === 'approved' ? 'success' : 'warning',
      userId: targetRequest.requestedById,
      userName: targetRequest.requestedBy
    });

    logActivity({
      type: 'download_request_reviewed',
      username: reviewedBy,
      action: `${status === 'approved' ? 'Approved' : 'Rejected'} file download request`,
      module: 'Administration',
      details: `${targetRequest.fileType.toUpperCase()} request for ${part?.partName || 'part'} reviewed.`
    });

    return { success: true };
  };

  const getLatestRequestForFile = ({ partId, fileType, requestedById }) => {
    return downloadRequests.find(request =>
      request.partId === partId &&
      request.fileType === fileType &&
      request.requestedById === requestedById
    ) || null;
  };

  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now(),
      ...notification,
      read: false
    };
    setNotifications(prev => [newNotification, ...prev]);
  };

  const markNotificationRead = (notificationId) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const value = {
    parts,
    projects,
    addProject,
    addPart,
    updatePart,
    deletePart,
    reviewPart,
    notifications,
    addNotification,
    markNotificationRead,
    clearNotifications,
    downloadRequests,
    requestFileDownload,
    reviewDownloadRequest,
    getLatestRequestForFile
  };

  return <PartsContext.Provider value={value}>{children}</PartsContext.Provider>;
};
