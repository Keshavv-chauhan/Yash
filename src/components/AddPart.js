import React, { useState } from 'react';
import { useParts } from '../contexts/PartsContext';
import { useAuth } from '../contexts/AuthContext';
import './AddPart.css';

const AddPart = () => {
  const { addPart } = useParts();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    projectName: '',
    projectNumber: '',
    partName: '',
    partNumber: '',
  });
  const [dwgFile, setDwgFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.projectName.trim()) {
      newErrors.projectName = 'Project name is required';
    }

    if (!formData.projectNumber.trim()) {
      newErrors.projectNumber = 'Project number is required';
    }
    
    if (!formData.partName.trim()) {
      newErrors.partName = 'Part name is required';
    }
    
    if (!formData.partNumber.trim()) {
      newErrors.partNumber = 'Part number is required';
    }

    // if (!dwgFile) {
    //   newErrors.dwgFile = 'DWG file is required';
    // }

    // if (!pdfFile) {
    //   newErrors.pdfFile = 'PDF file is required';
    // }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const newPart = {
        projectName: formData.projectName.trim(),
        projectNumber: formData.projectNumber.trim().toUpperCase(),
        partName: formData.partName.trim(),
        partNumber: formData.partNumber.trim().toUpperCase(),
        addedBy: user.name,
        addedById: user.id,
        files: {
          dwg: await buildStoredFile(dwgFile),
          pdf: await buildStoredFile(pdfFile)
        }
      };

      addPart(newPart);
    } catch (error) {
      setErrors(prev => ({
        ...prev,
        submit: 'Unable to process files. Please try smaller files and submit again.'
      }));
      return;
    }
    
    // Show success message
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
    
    // Reset form
    setFormData({
      projectName: '',
      projectNumber: '',
      partName: '',
      partNumber: '',
    });
    setDwgFile(null);
    setPdfFile(null);
  };

  const handleReset = () => {
    setFormData({
      projectName: '',
      projectNumber: '',
      partName: '',
      partNumber: '',
    });
    setDwgFile(null);
    setPdfFile(null);
    setErrors({});
  };

  return (
    <div className="add-part-container">
      <div className="add-part-card">
        <div className="add-part-header">
          <svg className="add-part-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <div>
            <h2>Add New Part</h2>
            <p>Submit a new industrial part for supervisor review</p>
          </div>
        </div>

        {showSuccess && (
          <div className="success-banner">
            <svg className="success-icon" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Part added successfully! It is now pending supervisor review.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="add-part-form">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="projectName">
                Project Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="projectName"
                name="projectName"
                value={formData.projectName}
                onChange={handleChange}
                placeholder="e.g., Hydraulic Assembly Upgrade"
                className={errors.projectName ? 'error' : ''}
              />
              {errors.projectName && (
                <span className="error-message">{errors.projectName}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="projectNumber">
                Project Number <span className="required">*</span>
              </label>
              <input
                type="text"
                id="projectNumber"
                name="projectNumber"
                value={formData.projectNumber}
                onChange={handleChange}
                placeholder="e.g., PRJ-1001"
                className={errors.projectNumber ? 'error' : ''}
              />
              {errors.projectNumber && (
                <span className="error-message">{errors.projectNumber}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="partName">
                Part Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="partName"
                name="partName"
                value={formData.partName}
                onChange={handleChange}
                placeholder="e.g., Hydraulic Pump Model HP-2000"
                className={errors.partName ? 'error' : ''}
              />
              {errors.partName && (
                <span className="error-message">{errors.partName}</span>
              )}
              <span className="field-hint">Enter the full descriptive name of the part</span>
            </div>

            <div className="form-group">
              <label htmlFor="partNumber">
                Part Number <span className="required">*</span>
              </label>
              <input
                type="text"
                id="partNumber"
                name="partNumber"
                value={formData.partNumber}
                onChange={handleChange}
                placeholder="e.g., HP2000-A1"
                className={errors.partNumber ? 'error' : ''}
              />
              {errors.partNumber && (
                <span className="error-message">{errors.partNumber}</span>
              )}
              <span className="field-hint">Enter the unique part/model number</span>
            </div>

            <div className="form-group">
              <label htmlFor="dwgFile">
                Part Design (DWG) <span className="required">*</span>
              </label>
              <input
                type="file"
                id="dwgFile"
                accept=".dwg,application/acad,application/x-acad"
                onChange={event => {
                  const file = event.target.files?.[0] || null;
                  setDwgFile(file);
                  if (errors.dwgFile) {
                    setErrors(prev => ({ ...prev, dwgFile: '' }));
                  }
                }}
                className={errors.dwgFile ? 'error' : ''}
              />
              {errors.dwgFile && (
                <span className="error-message">{errors.dwgFile}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pdfFile">
                Part Design (PDF) <span className="required">*</span>
              </label>
              <input
                type="file"
                id="pdfFile"
                accept="application/pdf,.pdf"
                onChange={event => {
                  const file = event.target.files?.[0] || null;
                  setPdfFile(file);
                  if (errors.pdfFile) {
                    setErrors(prev => ({ ...prev, pdfFile: '' }));
                  }
                }}
                className={errors.pdfFile ? 'error' : ''}
              />
              {errors.pdfFile && (
                <span className="error-message">{errors.pdfFile}</span>
              )}
            </div>
          </div>

          {errors.submit && (
            <div className="error-message">{errors.submit}</div>
          )}

          <div className="info-card">
            <svg className="info-icon" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="info-content">
              <strong>Submission Information:</strong>
              <ul>
                <li>Submitted by: <strong>{user.name}</strong></li>
                <li>Initial Status: <strong>Pending</strong></li>
                <li>A supervisor will review and approve/reject your submission</li>
                <li>You'll be able to see the review status in the Parts List</li>
              </ul>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={handleReset} className="reset-btn">
              Reset Form
            </button>
            <button type="submit" className="submit-btn">
              <svg className="btn-icon" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Submit Part
            </button>
          </div>
        </form>

        <div className="help-section">
          <h3>Submission Guidelines</h3>
          <div className="guidelines-grid">
            <div className="guideline-item">
              <div className="guideline-number">1</div>
              <div className="guideline-content">
                <h4>Accurate Information</h4>
                <p>Ensure part name and number are correct and complete</p>
              </div>
            </div>
            <div className="guideline-item">
              <div className="guideline-number">2</div>
              <div className="guideline-content">
                <h4>Unique Part Numbers</h4>
                <p>Each part should have a unique identifier for tracking</p>
              </div>
            </div>
            <div className="guideline-item">
              <div className="guideline-number">3</div>
              <div className="guideline-content">
                <h4>Review Process</h4>
                <p>Supervisors will verify specifications and quality standards</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddPart;
