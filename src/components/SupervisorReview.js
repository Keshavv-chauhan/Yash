import React, { useState } from 'react';
import { useParts } from '../contexts/PartsContext';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, getStatusColor, getStatusText } from '../utils/helpers';
import './SupervisorReview.css';

const SupervisorReview = () => {
  const { parts, reviewPart } = useParts();
  const { user } = useAuth();
  const [selectedPart, setSelectedPart] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('');
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('pending'); // pending, all, reviewed

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!reviewStatus) {
      setError('Please select a review status');
      return;
    }

    if (reviewStatus === 'not_good' && !comments.trim()) {
      setError('Comments are mandatory when marking a part as "Not Good"');
      return;
    }

    reviewPart(selectedPart.id, reviewStatus, comments, user.name);
    
    // Reset and close
    setSelectedPart(null);
    setReviewStatus('');
    setComments('');
    setError('');
  };

  const getPendingCount = () => {
    return parts.filter(p => p.status === 'pending').length;
  };

  const getFilteredParts = () => {
    if (filter === 'pending') {
      return parts.filter(p => p.status === 'pending');
    } else if (filter === 'reviewed') {
      return parts.filter(p => p.status !== 'pending');
    }
    return parts;
  };

  const filteredParts = getFilteredParts();
  const sortedParts = [...filteredParts].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  return (
    <div className="supervisor-review-container">
      <div className="review-header">
        <div className="review-title-section">
          <h2>Supervisor Review Panel</h2>
          <div className="review-stats">
            <div className="stat-card pending-stat">
              <span className="stat-number">{getPendingCount()}</span>
              <span className="stat-label">Pending Review</span>
            </div>
            <div className="stat-card reviewed-stat">
              <span className="stat-number">{parts.filter(p => p.status !== 'pending').length}</span>
              <span className="stat-label">Reviewed</span>
            </div>
          </div>
        </div>

        <div className="filter-tabs">
          <button
            className={`filter-tab ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending ({getPendingCount()})
          </button>
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Parts ({parts.length})
          </button>
          <button
            className={`filter-tab ${filter === 'reviewed' ? 'active' : ''}`}
            onClick={() => setFilter('reviewed')}
          >
            Reviewed ({parts.filter(p => p.status !== 'pending').length})
          </button>
        </div>
      </div>

      {sortedParts.length === 0 ? (
        <div className="empty-review-state">
          <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3>No parts to show</h3>
          <p>
            {filter === 'pending' && 'All parts have been reviewed. Great work!'}
            {filter === 'reviewed' && 'No reviewed parts yet.'}
            {filter === 'all' && 'No parts in the system yet.'}
          </p>
        </div>
      ) : (
        <div className="review-grid">
          {sortedParts.map((part) => (
            <div key={part.id} className="review-card">
              <div className="review-card-header">
                <h3>{part.partName}</h3>
                <span 
                  className="status-indicator"
                  style={{ backgroundColor: getStatusColor(part.status) }}
                >
                  {getStatusText(part.status)}
                </span>
              </div>

              <div className="review-card-body">
                <div className="info-row">
                  <span className="info-label">Project:</span>
                  <span className="info-value">{part.projectName} ({part.projectNumber})</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Part Number:</span>
                  <span className="info-value part-num">{part.partNumber}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">DWG:</span>
                  <span className="info-value">{part.files?.dwg?.name || 'Not uploaded'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">PDF:</span>
                  <span className="info-value">{part.files?.pdf?.name || 'Not uploaded'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Submitted By:</span>
                  <span className="info-value">{part.addedBy}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Date Submitted:</span>
                  <span className="info-value">{formatDate(part.timestamp)}</span>
                </div>
                
                {part.reviewedBy && (
                  <>
                    <div className="info-row">
                      <span className="info-label">Reviewed By:</span>
                      <span className="info-value">{part.reviewedBy}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Review Date:</span>
                      <span className="info-value">{formatDate(part.reviewedAt)}</span>
                    </div>
                  </>
                )}

                {part.supervisorComments && (
                  <div className="comments-section">
                    <span className="info-label">Comments:</span>
                    <p className="review-comments">{part.supervisorComments}</p>
                  </div>
                )}
              </div>

              <div className="review-card-actions">
                {part.status === 'pending' ? (
                  <button
                    className="review-btn"
                    onClick={() => setSelectedPart(part)}
                  >
                    Review Part
                  </button>
                ) : (
                  <button
                    className="re-review-btn"
                    onClick={() => setSelectedPart(part)}
                  >
                    Update Review
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPart && (
        <div className="modal-overlay" onClick={() => setSelectedPart(null)}>
          <div className="review-modal" onClick={(e) => e.stopPropagation()}>
            <div className="review-modal-header">
              <h3>Review Part</h3>
              <button className="close-modal-btn" onClick={() => setSelectedPart(null)}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <div className="review-modal-body">
              <div className="part-summary">
                <p className="submitted-info">
                  <strong>{selectedPart.projectName}</strong> ({selectedPart.projectNumber})
                </p>
                <h4>{selectedPart.partName}</h4>
                <p className="part-number-display">{selectedPart.partNumber}</p>
                <p className="submitted-info">
                  Submitted by <strong>{selectedPart.addedBy}</strong> on {formatDate(selectedPart.timestamp)}
                </p>
              </div>

              <form onSubmit={handleReviewSubmit} className="review-form">
                <div className="status-selection">
                  <label>Review Decision *</label>
                  <div className="status-buttons">
                    <button
                      type="button"
                      className={`status-button good ${reviewStatus === 'good' ? 'selected' : ''}`}
                      onClick={() => setReviewStatus('good')}
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      Good
                    </button>
                    <button
                      type="button"
                      className={`status-button not-good ${reviewStatus === 'not_good' ? 'selected' : ''}`}
                      onClick={() => setReviewStatus('not_good')}
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      Not Good
                    </button>
                  </div>
                </div>

                <div className="comments-input-section">
                  <label htmlFor="review-comments">
                    Supervisor Comments {reviewStatus === 'not_good' && <span className="required">*</span>}
                  </label>
                  <textarea
                    id="review-comments"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder={
                      reviewStatus === 'not_good'
                        ? 'Please provide detailed reasons for rejection (mandatory)'
                        : 'Add any comments or notes about this part (optional)'
                    }
                    rows="5"
                    className={error && reviewStatus === 'not_good' && !comments.trim() ? 'error' : ''}
                  />
                  <span className="field-help">
                    {reviewStatus === 'not_good' ? 
                      'Detailed comments are required when marking a part as Not Good' : 
                      'Optional: Add quality notes, specifications verified, or other remarks'
                    }
                  </span>
                </div>

                {error && (
                  <div className="review-error">
                    <svg viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    {error}
                  </div>
                )}

                <div className="review-modal-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPart(null);
                      setReviewStatus('');
                      setComments('');
                      setError('');
                    }}
                    className="cancel-review-btn"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="submit-review-btn">
                    Submit Review
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupervisorReview;
