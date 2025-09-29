import React, { useState } from 'react';
import axios from 'axios';
import './HBaseStopcdc.css';

const StopCDCButton = ({ 
  apiUrl = '',
  onStopSuccess,
  onStopError,
  initialStopped = false,
  showStatusMessages = true
}) => {
  const [stopping, setStopping] = useState(false);
  const [stopped, setStopped] = useState(initialStopped);
  const [error, setError] = useState(null);

  const handleStopCDC = async () => {
    setStopping(true);
    setError(null);

    try {
      console.log('Making POST request to:', apiUrl);
      
      // Simple POST request without headers or body
      const response = await axios.post(apiUrl);
      
      // Successful stop
      setStopped(true);
      setStopping(false);
      
      if (onStopSuccess) {
        onStopSuccess(response.data);
      }

      console.log('CDC stopped successfully:', response.data);

    } catch (e) {
      const errorMessage = e.response?.data?.message || 
                           e.response?.data?.error || 
                           e.message || 
                           'Failed to stop CDC operations';
      setError(errorMessage);
      setStopping(false);
      
      if (onStopError) {
        onStopError(errorMessage, e);
      }
      
      console.error('Stop CDC error:', e);
    }
  };

  const handleReset = () => {
    setStopped(false);
    setError(null);
  };

  const handleRetry = () => {
    handleStopCDC();
  };

  return (
    <div className="stop-cdc-button-container">
      <button
        className={`stop-cdc-button ${stopped ? 'stopped' : ''} ${stopping ? 'stopping' : ''}`}
        onClick={stopped ? handleReset : handleStopCDC}
        disabled={stopping}
        title={stopped ? 'CDC operations already stopped' : 'Stop ongoing CDC operations'}
      >
        {stopping ? (
          <>
            <span className="button-spinner">⏳</span>
            Stopping CDC...
          </>
        ) : stopped ? (
          <>
            <span className="button-icon">✅</span>
            Migration and CDC Stopped
          </>
        ) : (
          <>
            <span className="button-icon">⏹️</span>
            Stop CDC Operations and Migration
          </>
        )}
      </button>

      {showStatusMessages && (
        <>
          {stopping && (
            <div className="status-message stopping-message">
              Stopping CDC operations, please wait...
            </div>
          )}

          {error && (
            <div className="status-message error-message">
              <strong>Error:</strong> {error}
              <button 
                className="retry-button"
                onClick={handleRetry}
                disabled={stopping}
              >
                Retry
              </button>
            </div>
          )}

          {/* {stopped && (
            <div className="status-message success-message">
              CDC operations stopped successfully. No new inserts, updates, or deletes will be processed.
              <button 
                className="reset-button"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          )} */}
        </>
      )}
    </div>
  );
};

// Set the direct API URL as default
StopCDCButton.defaultProps = {
  apiUrl: 'http://localhost:8080/api/migration/cdc/stop',
  initialStopped: false,
  onStopSuccess: () => {},
  onStopError: () => {},
  showStatusMessages: true
};

export default StopCDCButton;