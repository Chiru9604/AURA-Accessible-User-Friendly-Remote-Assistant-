import React, { useState, useEffect } from 'react';
import { healthStore } from '../services/healthStore';

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 4H3.33333H14" stroke="#FF4D4F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M5.33334 4V2.66667C5.33334 2.31305 5.47382 1.97391 5.72387 1.72386C5.97392 1.47381 6.31305 1.33334 6.66667 1.33334H9.33334C9.68696 1.33334 10.0261 1.47381 10.2761 1.72386C10.5262 1.97391 10.6667 2.31305 10.6667 2.66667V4M12.6667 4V13.3333C12.6667 13.687 12.5262 14.0261 12.2761 14.2761C12.0261 14.5262 11.687 14.6667 11.3333 14.6667H4.66667C4.31305 14.6667 3.97391 14.5262 3.72386 14.2761C3.47381 14.0261 3.33334 13.687 3.33334 13.3333V4H12.6667Z" stroke="#FF4D4F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HealthLogs = () => {
  const [logs, setLogs] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedLogs, setSelectedLogs] = useState({});

  useEffect(() => {
    // Subscribe to store updates
    const unsubscribe = healthStore.subscribe(({ healthLogs }) => {
      setLogs(healthLogs);
    });

    return () => unsubscribe();
  }, [healthStore]);

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const toggleDeleteModal = () => {
    setShowDeleteModal(!showDeleteModal);
    setSelectedLogs({});
  };

  const toggleSelectLog = (id) => {
    setSelectedLogs(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const deleteSelectedLogs = () => {
    Object.keys(selectedLogs).forEach(id => {
      if (selectedLogs[id]) {
        healthStore.deleteHealthLog(id);
      }
    });
    setShowDeleteModal(false);
    setSelectedLogs({});
  };

  const clearAllLogs = () => {
    healthStore.clearAllHealthLogs();
    setShowDeleteModal(false);
  };

  return (
    <>
      {logs.length > 0 && (
        <div className="logs-header">
          <button className="delete-icon-btn" onClick={toggleDeleteModal} aria-label="Delete logs">
            <TrashIcon />
          </button>
        </div>
      )}
      
      <div className="list">
        {logs.map(log => (
          <div key={log.id} className="item">
            <div className="item-content">
              <div className="item-type">{log.type.replace(/_/g, ' ')}</div>
              <div className="item-value">{log.value} {log.unit}</div>
            </div>
            <div className="item-time">{formatDate(log.date)}</div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="empty">No health logs found</div>
        )}
      </div>

      {showDeleteModal && (
        <div className="modal">
          <div className="modal-card">
            <div className="modal-title">Delete Health Logs</div>
            <div className="modal-content">
              {logs.length > 0 ? (
                <>
                  <div className="select-logs">
                    {logs.map(log => (
                      <div key={log.id} className="select-log-item">
                        <input 
                          type="checkbox" 
                          id={`log-${log.id}`} 
                          checked={selectedLogs[log.id] || false}
                          onChange={() => toggleSelectLog(log.id)}
                        />
                        <label htmlFor={`log-${log.id}`}>
                          {log.type.replace(/_/g, ' ')} - {log.value} {log.unit} ({formatDate(log.date)})
                        </label>
                      </div>
                    ))}
                  </div>
                  <div className="modal-actions">
                    <button onClick={deleteSelectedLogs} className="delete-selected-btn">
                      Delete Selected
                    </button>
                    <button onClick={clearAllLogs} className="clear-all-btn">
                      Clear All
                    </button>
                    <button onClick={toggleDeleteModal} className="cancel-btn">
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <div className="empty">No health logs to delete</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HealthLogs;