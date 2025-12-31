import React, { useState, useEffect, useContext } from 'react';
import { useAuth } from '../contexts/authcontext.jsx';
import { useNotifications } from '../contexts/notificationcontext.jsx';
import { useProjects } from '../contexts/projectcontext.jsx';
import Card from './card.jsx';
import Button from './button.jsx';
import Modal from './modal.jsx';
import LoadingSpinner from './loadingspinner.jsx';
import './error-detection.css';

const ErrorDetection = () => {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const { projects, updateProject } = useProjects();
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedError, setSelectedError] = useState(null);
  const [showFixModal, setShowFixModal] = useState(false);
  const [autoFixEnabled, setAutoFixEnabled] = useState(true);

  useEffect(() => {
    detectErrors();
    const interval = setInterval(detectErrors, 300000); // Check every 5 minutes
    return () => clearInterval(interval);
  }, [projects]);

  const detectErrors = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/ai/detect-errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify({ projects }),
      });

      if (response.ok) {
        const data = await response.json();
        setErrors(data.errors);
        
        // Send notifications for critical errors
        data.errors
          .filter(error => error.severity === 'critical')
          .forEach(error => {
            addNotification({
              type: 'alert',
              title: 'Critical Error Detected',
              message: error.description,
              priority: 'critical',
              actionUrl: `/errors/${error.id}`,
            });
          });
      }
    } catch (error) {
      console.error('Error detection failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const suggestFixes = async (errorId) => {
    const error = errors.find(e => e.id === errorId);
    if (!error) return;

    try {
      const response = await fetch('/api/ai/suggest-fixes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify({ error }),
      });

      if (response.ok) {
        const fixes = await response.json();
        setSelectedError({ ...error, fixes });
        setShowFixModal(true);
      }
    } catch (error) {
      console.error('Failed to get fixes:', error);
    }
  };

  const applyFix = async (fix) => {
    try {
      if (fix.type === 'project_update') {
        await updateProject(fix.projectId, fix.changes);
      }
      
      // Remove fixed error from list
      setErrors(prev => prev.filter(e => e.id !== selectedError.id));
      setShowFixModal(false);
      
      addNotification({
        type: 'system',
        title: 'Error Fixed',
        message: `Automatically fixed: ${selectedError.description}`,
        priority: 'medium',
      });
    } catch (error) {
      console.error('Failed to apply fix:', error);
    }
  };

  const autoFixAll = async () => {
    try {
      const response = await fetch('/api/ai/auto-correct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify({ errors }),
      });

      if (response.ok) {
        const result = await response.json();
        setErrors([]);
        
        addNotification({
          type: 'system',
          title: 'Auto-Fix Complete',
          message: `Fixed ${result.fixedCount} errors automatically`,
          priority: 'medium',
        });
      }
    } catch (error) {
      console.error('Auto-fix failed:', error);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="error-detection">
      <div className="header">
        <h2>Error Detection & Resolution</h2>
        <div className="controls">
          <Button onClick={detectErrors} disabled={loading}>
            {loading ? <LoadingSpinner size="small" /> : 'Scan Now'}
          </Button>
          <Button onClick={autoFixAll} variant="primary" disabled={errors.length === 0}>
            Auto-Fix All
          </Button>
          <label className="toggle">
            <input
              type="checkbox"
              checked={autoFixEnabled}
              onChange={(e) => setAutoFixEnabled(e.target.checked)}
            />
            <span>Auto-fix enabled</span>
          </label>
        </div>
      </div>

      <div className="stats">
        <Card className="stat-card">
          <h3>Total Errors</h3>
          <div className="stat-value">{errors.length}</div>
        </Card>
        <Card className="stat-card">
          <h3>Critical</h3>
          <div className="stat-value critical">
            {errors.filter(e => e.severity === 'critical').length}
          </div>
        </Card>
        <Card className="stat-card">
          <h3>Auto-Fixed Today</h3>
          <div className="stat-value">12</div>
        </Card>
      </div>

      <div className="errors-list">
        <h3>Detected Errors</h3>
        {errors.length === 0 ? (
          <div className="no-errors">
            <p>No errors detected. All systems are functioning properly.</p>
          </div>
        ) : (
          <div className="errors-grid">
            {errors.map((error) => (
              <Card key={error.id} className={`error-card ${error.severity}`}>
                <div className="error-header">
                  <span className={`severity-badge ${getSeverityColor(error.severity)}`}>
                    {error.severity.toUpperCase()}
                  </span>
                  <span className="timestamp">{new Date(error.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="error-content">
                  <h4>{error.title}</h4>
                  <p>{error.description}</p>
                  {error.project && (
                    <div className="project-info">
                      <span>Project: {error.project.title}</span>
                    </div>
                  )}
                </div>
                <div className="error-actions">
                  <Button size="small" onClick={() => suggestFixes(error.id)}>
                    View Fixes
                  </Button>
                  {autoFixEnabled && error.autoFixable && (
                    <Button size="small" variant="primary" onClick={() => applyFix(error.suggestedFix)}>
                      Auto-Fix
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {showFixModal && selectedError && (
        <Modal onClose={() => setShowFixModal(false)}>
          <div className="fix-modal">
            <h3>Suggested Fixes for: {selectedError.title}</h3>
            <p className="error-description">{selectedError.description}</p>
            
            <div className="fixes-list">
              {selectedError.fixes.map((fix, index) => (
                <Card key={index} className="fix-card">
                  <div className="fix-header">
                    <h4>Fix #{index + 1}</h4>
                    <span className={`confidence ${fix.confidence > 80 ? 'high' : 'medium'}`}>
                      {fix.confidence}% confidence
                    </span>
                  </div>
                  <p className="fix-description">{fix.description}</p>
                  <div className="fix-details">
                    <div className="detail">
                      <strong>Impact:</strong> {fix.impact}
                    </div>
                    <div className="detail">
                      <strong>Time Required:</strong> {fix.timeRequired}
                    </div>
                    <div className="detail">
                      <strong>Risk:</strong> {fix.risk}
                    </div>
                  </div>
                  <div className="fix-actions">
                    <Button onClick={() => applyFix(fix)}>Apply Fix</Button>
                    <Button variant="outline">Learn More</Button>
                  </div>
                </Card>
              ))}
            </div>
            
            <div className="modal-footer">
              <Button variant="secondary" onClick={() => setShowFixModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ErrorDetection;