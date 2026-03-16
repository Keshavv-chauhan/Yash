import React, { useMemo, useState } from 'react';
import { useParts } from '../contexts/PartsContext';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, getStatusColor, getStatusText, filterParts } from '../utils/helpers';
import './PartsList.css';

const getProjectKey = (projectName, projectNumber) => `${projectName}__${projectNumber}`;

const PartsList = () => {
  const {
    parts,
    projects,
    addProject,
    addPart,
    deletePart,
    requestFileDownload,
    getLatestRequestForFile
  } = useParts();
  const { user, hasPermission } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedPart, setSelectedPart] = useState(null);
  const [expandedProjectKey, setExpandedProjectKey] = useState(null);
  const [addPartProjectKey, setAddPartProjectKey] = useState(null);

  const [downloadFeedback, setDownloadFeedback] = useState('');
  const [projectFeedback, setProjectFeedback] = useState('');
  const [partFeedback, setPartFeedback] = useState('');

  const [projectErrors, setProjectErrors] = useState({});
  const [partErrors, setPartErrors] = useState({});

  const [projectFormData, setProjectFormData] = useState({
    projectName: '',
    projectNumber: ''
  });

  const [partFormData, setPartFormData] = useState({
    partName: '',
    partNumber: ''
  });
  const [dwgFile, setDwgFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);

  const filteredParts = filterParts(parts, searchQuery, statusFilter);

  const partsByProject = useMemo(() => {
    return filteredParts.reduce((map, part) => {
      const key = getProjectKey(part.projectName, part.projectNumber);
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(part);
      return map;
    }, {});
  }, [filteredParts]);

  const visibleProjects = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return projects
      .filter(project => {
        const key = getProjectKey(project.projectName, project.projectNumber);
        const projectParts = partsByProject[key] || [];

        if (!normalizedQuery) {
          return true;
        }

        const projectMatch =
          project.projectName.toLowerCase().includes(normalizedQuery) ||
          project.projectNumber.toLowerCase().includes(normalizedQuery);

        return projectMatch || projectParts.length > 0;
      })
      .sort((a, b) => a.projectName.localeCompare(b.projectName));
  }, [projects, partsByProject, searchQuery]);

  const readFileAsDataUrl = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = event => resolve(event.target.result);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });

  const buildStoredFile = async file => ({
    name: file.name,
    size: file.size,
    mimeType: file.type,
    uploadedAt: new Date().toISOString(),
    content: await readFileAsDataUrl(file)
  });

  const handleProjectChange = event => {
    const { name, value } = event.target;
    setProjectFormData(currentData => ({ ...currentData, [name]: value }));
    if (projectErrors[name]) {
      setProjectErrors(currentErrors => ({ ...currentErrors, [name]: '' }));
    }
  };

  const validateProjectForm = () => {
    const errors = {};
    if (!projectFormData.projectName.trim()) {
      errors.projectName = 'Project name is required';
    }
    if (!projectFormData.projectNumber.trim()) {
      errors.projectNumber = 'Project number is required';
    }
    setProjectErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddProject = event => {
    event.preventDefault();
    setProjectFeedback('');

    if (!validateProjectForm()) {
      return;
    }

    const result = addProject({
      projectName: projectFormData.projectName,
      projectNumber: projectFormData.projectNumber,
      createdBy: user.name,
      createdById: user.id
    });

    setProjectFeedback(result.success ? 'Project created successfully.' : result.message);

    if (result.success) {
      const key = getProjectKey(result.project.projectName, result.project.projectNumber);
      setExpandedProjectKey(key);
      setProjectFormData({ projectName: '', projectNumber: '' });
      setProjectErrors({});
    }
  };

  const validatePartForm = () => {
    const errors = {};
    if (!partFormData.partName.trim()) {
      errors.partName = 'Part name is required';
    }
    if (!partFormData.partNumber.trim()) {
      errors.partNumber = 'Part number is required';
    }
    if (!dwgFile) {
      errors.dwgFile = 'DWG file is required';
    }
    if (!pdfFile) {
      errors.pdfFile = 'PDF file is required';
    }
    setPartErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePartChange = event => {
    const { name, value } = event.target;
    setPartFormData(currentData => ({ ...currentData, [name]: value }));
    if (partErrors[name]) {
      setPartErrors(currentErrors => ({ ...currentErrors, [name]: '' }));
    }
  };

  const handleAddPartInProject = async (event, project) => {
    event.preventDefault();
    setPartFeedback('');

    if (!validatePartForm()) {
      return;
    }

    try {
      addPart({
        projectName: project.projectName,
        projectNumber: project.projectNumber,
        partName: partFormData.partName.trim(),
        partNumber: partFormData.partNumber.trim().toUpperCase(),
        addedBy: user.name,
        addedById: user.id,
        files: {
          dwg: await buildStoredFile(dwgFile),
          pdf: await buildStoredFile(pdfFile)
        }
      });

      setPartFeedback('Part added successfully.');
      setPartFormData({ partName: '', partNumber: '' });
      setDwgFile(null);
      setPdfFile(null);
      setPartErrors({});
      setAddPartProjectKey(null);
    } catch (error) {
      setPartFeedback('Unable to process files. Please try again.');
    }
  };

  const handleDelete = partId => {
    if (window.confirm('Are you sure you want to delete this part?')) {
      deletePart(partId);
      setSelectedPart(null);
    }
  };

  const getStatusBadgeClass = status => {
    switch (status) {
      case 'good':
        return 'status-badge status-good';
      case 'not_good':
        return 'status-badge status-not-good';
      case 'pending':
        return 'status-badge status-pending';
      default:
        return 'status-badge';
    }
  };

  const downloadFile = (fileContent, fileName) => {
    const link = document.createElement('a');
    link.href = fileContent;
    link.download = fileName;
    link.click();
  };

  const handleFileAction = (part, fileType) => {
    setDownloadFeedback('');
    const file = part.files?.[fileType];
    if (!file) {
      setDownloadFeedback(`${fileType.toUpperCase()} file is not available for this part.`);
      return;
    }

    const latestRequest = getLatestRequestForFile({
      partId: part.id,
      fileType,
      requestedById: user.id
    });

    if (latestRequest?.status === 'approved') {
      downloadFile(file.content, file.name);
      return;
    }

    const result = requestFileDownload({
      partId: part.id,
      fileType,
      requestedBy: user.name,
      requestedById: user.id
    });

    setDownloadFeedback(result.success
      ? `${fileType.toUpperCase()} request sent to admin for approval.`
      : result.message
    );
  };

  const getRequestStatusLabel = (partId, fileType) => {
    const latestRequest = getLatestRequestForFile({ partId, fileType, requestedById: user.id });

    if (!latestRequest) return 'No request yet';
    if (latestRequest.status === 'approved') return 'Approved for download';
    if (latestRequest.status === 'rejected') return 'Rejected by admin';
    return 'Pending admin approval';
  };

  const toggleProject = key => {
    setExpandedProjectKey(current => (current === key ? null : key));
  };

  return (
    <div className="parts-list-container">
      <div className="parts-header">
        <div className="parts-title-section">
          <h2>Projects</h2>
          <span className="parts-count">{visibleProjects.length} project{visibleProjects.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="parts-filters">
          <div className="search-box">
            <svg className="search-icon" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            <input
              type="text"
              placeholder="Search by project, part, number, or supplier..."
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              className="search-input"
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            className="status-filter"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="good">Good</option>
            <option value="not_good">Not Good</option>
          </select>
        </div>

        <form className="project-add-form" onSubmit={handleAddProject}>
          <h3>Add Project</h3>
          <div className="project-add-grid compact-grid">
            <div className="form-group">
              <label htmlFor="projectName">Project Name</label>
              <input
                id="projectName"
                name="projectName"
                value={projectFormData.projectName}
                onChange={handleProjectChange}
                className={projectErrors.projectName ? 'error' : ''}
              />
              {projectErrors.projectName && <span className="error-message">{projectErrors.projectName}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="projectNumber">Project Number</label>
              <input
                id="projectNumber"
                name="projectNumber"
                value={projectFormData.projectNumber}
                onChange={handleProjectChange}
                className={projectErrors.projectNumber ? 'error' : ''}
              />
              {projectErrors.projectNumber && <span className="error-message">{projectErrors.projectNumber}</span>}
            </div>
          </div>
          <div className="project-add-actions">
            <button type="submit" className="view-btn">Add Project</button>
            {projectFeedback && <span className="field-hint">{projectFeedback}</span>}
          </div>
        </form>
      </div>

      {downloadFeedback && (
        <div className="parts-feedback-banner">
          <span>{downloadFeedback}</span>
        </div>
      )}

      {partFeedback && (
        <div className="parts-feedback-banner">
          <span>{partFeedback}</span>
        </div>
      )}

      {visibleProjects.length === 0 ? (
        <div className="empty-state">
          <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
          <h3>No projects found</h3>
          <p>Add a project above to get started.</p>
        </div>
      ) : (
        <div className="project-grid-layout">
          {visibleProjects.map(project => {
            const key = getProjectKey(project.projectName, project.projectNumber);
            const isExpanded = expandedProjectKey === key;
            const projectParts = [...(partsByProject[key] || [])].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

            return (
              <section key={key} className="project-group-block">
                <button type="button" className="project-group-header project-toggle" onClick={() => toggleProject(key)}>
                  <div>
                    <h3>{project.projectName}</h3>
                    <span className="field-hint">Project Number: {project.projectNumber}</span>
                  </div>
                  <div className="project-meta">
                    <span className="parts-count">{projectParts.length} part{projectParts.length !== 1 ? 's' : ''}</span>
                    <span className="parts-count">{isExpanded ? 'Hide' : 'Open'}</span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="project-expanded-area">
                    {hasPermission('add_parts') && (
                      <div className="part-tile-actions project-action-row">
                        <button
                          className="view-btn"
                          type="button"
                          onClick={() => setAddPartProjectKey(current => current === key ? null : key)}
                        >
                          {addPartProjectKey === key ? 'Close Add Part' : 'Add Part In This Project'}
                        </button>
                      </div>
                    )}

                    {addPartProjectKey === key && (
                      <form className="project-add-form part-in-project-form" onSubmit={event => handleAddPartInProject(event, project)}>
                        <h3>Add Part In {project.projectName}</h3>
                        <div className="project-add-grid">
                          <div className="form-group">
                            <label htmlFor={`partName-${key}`}>Part Name</label>
                            <input
                              id={`partName-${key}`}
                              name="partName"
                              value={partFormData.partName}
                              onChange={handlePartChange}
                              className={partErrors.partName ? 'error' : ''}
                            />
                            {partErrors.partName && <span className="error-message">{partErrors.partName}</span>}
                          </div>

                          <div className="form-group">
                            <label htmlFor={`partNumber-${key}`}>Part Number</label>
                            <input
                              id={`partNumber-${key}`}
                              name="partNumber"
                              value={partFormData.partNumber}
                              onChange={handlePartChange}
                              className={partErrors.partNumber ? 'error' : ''}
                            />
                            {partErrors.partNumber && <span className="error-message">{partErrors.partNumber}</span>}
                          </div>

                          <div className="form-group">
                            <label htmlFor={`dwgFile-${key}`}>DWG File</label>
                            <input
                              id={`dwgFile-${key}`}
                              type="file"
                              accept=".dwg,application/acad,application/x-acad"
                              onChange={event => {
                                setDwgFile(event.target.files?.[0] || null);
                                if (partErrors.dwgFile) {
                                  setPartErrors(currentErrors => ({ ...currentErrors, dwgFile: '' }));
                                }
                              }}
                              className={partErrors.dwgFile ? 'error' : ''}
                            />
                            {partErrors.dwgFile && <span className="error-message">{partErrors.dwgFile}</span>}
                          </div>

                          <div className="form-group">
                            <label htmlFor={`pdfFile-${key}`}>PDF File</label>
                            <input
                              id={`pdfFile-${key}`}
                              type="file"
                              accept="application/pdf,.pdf"
                              onChange={event => {
                                setPdfFile(event.target.files?.[0] || null);
                                if (partErrors.pdfFile) {
                                  setPartErrors(currentErrors => ({ ...currentErrors, pdfFile: '' }));
                                }
                              }}
                              className={partErrors.pdfFile ? 'error' : ''}
                            />
                            {partErrors.pdfFile && <span className="error-message">{partErrors.pdfFile}</span>}
                          </div>
                        </div>
                        <div className="project-add-actions">
                          <button type="submit" className="view-btn">Add Part</button>
                        </div>
                      </form>
                    )}

                    {projectParts.length === 0 ? (
                      <div className="empty-state project-empty-state">
                        <h3>No parts in this project</h3>
                        <p>Use "Add Part In This Project" to add the first part.</p>
                      </div>
                    ) : (
                      <div className="parts-card-grid">
                        {projectParts.map(part => (
                          <article key={part.id} className="part-tile" onClick={() => setSelectedPart(part)}>
                            <div className="part-tile-top">
                              <h4>{part.partName}</h4>
                              <span className={getStatusBadgeClass(part.status)} style={{ backgroundColor: getStatusColor(part.status) }}>
                                {getStatusText(part.status)}
                              </span>
                            </div>
                            <p className="part-number">{part.partNumber}</p>
                            <p className="field-hint">By {part.addedBy} · {formatDate(part.timestamp)}</p>
                            <div className="part-tile-actions" onClick={event => event.stopPropagation()}>
                              <button className="view-btn" onClick={() => setSelectedPart(part)}>
                                View Details
                              </button>
                              {hasPermission('delete_parts') && (
                                <button className="delete-btn" onClick={() => handleDelete(part.id)}>
                                  Delete
                                </button>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {selectedPart && (
        <div className="modal-overlay" onClick={() => setSelectedPart(null)}>
          <div className="modal-content" onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <h3>Part Details</h3>
              <button className="close-btn" onClick={() => setSelectedPart(null)}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <span className="detail-label">Project Name:</span>
                <span className="detail-value">{selectedPart.projectName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Project Number:</span>
                <span className="detail-value">{selectedPart.projectNumber}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Part Name:</span>
                <span className="detail-value">{selectedPart.partName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Part Number:</span>
                <span className="detail-value">{selectedPart.partNumber}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Added By:</span>
                <span className="detail-value">{selectedPart.addedBy}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Date Added:</span>
                <span className="detail-value">{formatDate(selectedPart.timestamp)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status:</span>
                <span className={getStatusBadgeClass(selectedPart.status)} style={{ backgroundColor: getStatusColor(selectedPart.status) }}>
                  {getStatusText(selectedPart.status)}
                </span>
              </div>
              {selectedPart.reviewedBy && (
                <>
                  <div className="detail-row">
                    <span className="detail-label">Reviewed By:</span>
                    <span className="detail-value">{selectedPart.reviewedBy}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Reviewed At:</span>
                    <span className="detail-value">{formatDate(selectedPart.reviewedAt)}</span>
                  </div>
                </>
              )}
              {selectedPart.supervisorComments && (
                <div className="detail-row comments-row">
                  <span className="detail-label">Supervisor Comments:</span>
                  <p className="detail-value comments">{selectedPart.supervisorComments}</p>
                </div>
              )}

              <div className="detail-row comments-row">
                <span className="detail-label">DWG File:</span>
                <div className="detail-value comments">
                  <div>{selectedPart.files?.dwg?.name || 'Not uploaded'}</div>
                  {selectedPart.files?.dwg && (
                    <>
                      <small>{getRequestStatusLabel(selectedPart.id, 'dwg')}</small>
                      <button type="button" className="view-btn" onClick={() => handleFileAction(selectedPart, 'dwg')}>
                        {getLatestRequestForFile({ partId: selectedPart.id, fileType: 'dwg', requestedById: user.id })?.status === 'approved'
                          ? 'Download DWG'
                          : 'Request DWG Download'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="detail-row comments-row">
                <span className="detail-label">PDF File:</span>
                <div className="detail-value comments">
                  <div>{selectedPart.files?.pdf?.name || 'Not uploaded'}</div>
                  {selectedPart.files?.pdf && (
                    <>
                      <small>{getRequestStatusLabel(selectedPart.id, 'pdf')}</small>
                      <button type="button" className="view-btn" onClick={() => handleFileAction(selectedPart, 'pdf')}>
                        {getLatestRequestForFile({ partId: selectedPart.id, fileType: 'pdf', requestedById: user.id })?.status === 'approved'
                          ? 'Download PDF'
                          : 'Request PDF Download'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="modal-close-btn" onClick={() => setSelectedPart(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PartsList;
