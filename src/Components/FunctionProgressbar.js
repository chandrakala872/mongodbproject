// this is correct code 


import React, { useState, useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth0 } from '@auth0/auth0-react';

const FunctionProgressBar = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [percentage, setPercentage] = useState(0);
  const stompClientRef = useRef(null);

  useEffect(() => {
    const connectWebSocket = async () => {
      try {
        const token = await getAccessTokenSilently();

        const client = new Client({
          webSocketFactory: () => new SockJS(`http://localhost:8080/ws-functions?token=${encodeURIComponent(token)}`),
          reconnectDelay: 5000,
          connectHeaders: {
            Authorization: `Bearer ${token}`
          },
          debug: () => {}
        });

        client.onConnect = () => {
          client.subscribe('/topic/function-progress', (message) => {
            try {
              const data = JSON.parse(message.body);
              const processed = data.processed || 0;
              const total = data.total || 1; // Avoid division by zero
              const percent = Math.min(100, (processed / total) * 100);
              setPercentage(percent);
            } catch (e) {
              console.error('Progress parse error:', e);
            }
          });
        };

        client.activate();
        stompClientRef.current = client;
      } catch (err) {
        console.error('WebSocket connection failed:', err);
      }
    };

    connectWebSocket();

    return () => {
      if (stompClientRef.current?.connected) {
        stompClientRef.current.deactivate();
      }
    };
  }, [getAccessTokenSilently]);

  return (
    <div style={{
      width: '100%',
      maxWidth: '1200px',
      margin: '30px auto',
      padding: '20px',
      border: '1px solid #ddd',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <div style={{ marginBottom: '10px', fontWeight: 'bold' }}>
        Migration Progress: {percentage.toFixed(1)}%
      </div>
      <div style={{
        width: '100%',
        height: '20px',
        backgroundColor: '#f0f0f0',
        borderRadius: '10px',
        overflow: 'hidden'
      }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          backgroundColor: '#28a745',
          transition: 'width 0.3s ease'
        }} />
      </div>
    </div>
  );
};

export default FunctionProgressBar;







// import React, { useState, useEffect, useRef } from 'react';
// import { Client } from '@stomp/stompjs';
// import SockJS from 'sockjs-client';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './FunctionProgressbar.css';

// const API_BASE = 'http://localhost:8080/api/transfer';
// const WS_ENDPOINT = 'http://localhost:8080/ws-migration';

// const FunctionwebsocketProgressbar = ({ source = {}, target = {}, migrationBatch = [] }) => {
//   const { getAccessTokenSilently } = useAuth0();
//   const [progress, setProgress] = useState({
//     transferred: 0,
//     currentTotal: 0,
//     originalTotal: 0,
//     status: 'Idle',
//     operationType: 'MIGRATION',
//     changeCount: 0,
//     details: {},
//     durationMs: 0,
//     speed: 0,
//     summaryVisible: false
//   });
//   const [wsConnected, setWsConnected] = useState(false);
//   const [error, setError] = useState(null);
//   const [starting, setStarting] = useState(false);
//   const [notifications, setNotifications] = useState([]);
//   const stompClientRef = useRef(null);
//   const subscriptionRef = useRef(null);

//   const safeSource = {
//     database: '',
//     collection: '',
//     ...source
//   };

//   const safeTarget = {
//     bucket: '',
//     scope: '',
//     collection: '',
//     ...target
//   };

//   // Function to get display names for source and target collections
//   const getDisplayNames = () => {
//     if (migrationBatch && migrationBatch.length > 0) {
//       // For batch migrations
//       if (migrationBatch.length === 1) {
//         const migration = migrationBatch[0];
//         return {
//           source: `${migration.source?.database || ''}.${migration.source?.collection || ''}`,
//           target: `${migration.target?.bucket || ''}.${migration.target?.scope || ''}.${migration.target?.collection || ''}`
//         };
//       } else {
//         return {
//           source: `${migrationBatch.length} collections`,
//           target: `${migrationBatch.length} collections`
//         };
//       }
//     } else {
//       // For single migration
//       return {
//         source: `${safeSource.database}.${safeSource.collection}`,
//         target: `${safeTarget.bucket}.${safeTarget.scope}.${safeTarget.collection}`
//       };
//     }
//   };

//   const formatDuration = (ms) => {
//     if (ms < 1000) return `${ms}ms`;
//     const seconds = Math.floor(ms / 1000);
//     if (seconds < 60) return `${seconds}s`;
//     const minutes = Math.floor(seconds / 60);
//     const remainingSeconds = seconds % 60;
//     return `${minutes}m ${remainingSeconds}s`;
//   };

//   const getAuthHeader = async () => {
//     try {
//       const token = await getAccessTokenSilently();
//       return { Authorization: `Bearer ${token}` };
//     } catch (e) {
//       console.error('Failed to get token', e);
//       return {};
//     }
//   };

//   const connectStomp = async () => {
//     try {
//       const token = await getAccessTokenSilently();

//       const client = new Client({
//         webSocketFactory: () => new SockJS(WS_ENDPOINT),
//         connectHeaders: {
//           Authorization: `Bearer ${token}`
//         },
//         reconnectDelay: 5000,
//         debug: () => {},
//         onConnect: () => {
//           setWsConnected(true);
//           setError(null);

//           subscriptionRef.current = client.subscribe(
//             '/topic/migration-progress',
//             (msg) => {
//               try {
//                 const body = JSON.parse(msg.body);
//                 console.log('WebSocket message received:', body);
               
//                 // FIX: Update transferred count for all operation types
//                 if (body.operationType === 'INSERT') {
//                   setProgress(prev => ({
//                     ...prev,
//                     transferred: prev.transferred + (body.changeCount || 0), // FIX: Update transferred count
//                     currentTotal: prev.currentTotal + (body.changeCount || 0),
//                     operationType: body.operationType,
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {}
//                   }));
//                 }
//                 else if (body.operationType === 'DELETE') {
//                   setProgress(prev => ({
//                     ...prev,
//                     transferred: Math.max(0, prev.transferred - (body.changeCount || 0)), // FIX: Update transferred count
//                     currentTotal: Math.max(0, prev.currentTotal - (body.changeCount || 0)),
//                     operationType: body.operationType,
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {}
//                   }));
//                 }
//                 else if (body.operationType === 'UPDATE' || body.operationType === 'REPLACE') {
//                   setProgress(prev => ({
//                     ...prev,
//                     // For updates/replaces, transferred count increases
//                     transferred: prev.transferred + (body.changeCount || 0), // FIX: Update transferred count
//                     operationType: body.operationType,
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {}
//                   }));
//                 }
//                 else if (body.status === 'COMPLETED') {
//                   setProgress(prev => ({
//                     ...prev,
//                     status: 'COMPLETED',
//                     transferred: body.transferred || prev.transferred || 0,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal || 0,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal || 0,
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     summaryVisible: true,
//                     operationType: 'MIGRATION_SUMMARY'
//                   }));
//                 }
//                 else if (body.transferred !== undefined) {
//                   // Handle general progress updates
//                   setProgress(prev => ({
//                     ...prev,
//                     transferred: body.transferred || prev.transferred,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                     status: body.status || 'In Progress',
//                     operationType: body.operationType || 'MIGRATION',
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {},
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     summaryVisible: false
//                   }));
//                 }
               
//                 if (body.operationType && body.operationType !== 'MIGRATION') {
//                   addNotification(body);
//                 }
//               } catch (e) {
//                 console.warn('Invalid progress payload', e, msg.body);
//               }
//             }
//           );
//         },
//         onStompError: (frame) => {
//           setError(`STOMP error: ${frame?.body || 'unknown'}`);
//         },
//         onWebSocketError: () => {
//           setError('WebSocket connection error');
//         },
//         onDisconnect: () => {
//           setWsConnected(false);
//         },
//       });

//       stompClientRef.current = client;
//       client.activate();
//     } catch (e) {
//       console.error('WebSocket connection failed', e);
//       setError('Failed to connect to WebSocket');
//     }
//   };

//   const addNotification = (event) => {
//     let message = event.details?.message || `Operation: ${event.operationType}`;
//     let type = event.operationType.toLowerCase();
   
//     const newNotification = {
//       id: Date.now(),
//       type: type,
//       message: message,
//       timestamp: new Date().toLocaleTimeString(),
//       count: event.changeCount || 1
//     };
   
//     setNotifications(prev => [newNotification, ...prev].slice(0, 10));
//   };

//   useEffect(() => {
//     connectStomp();
//     return () => {
//       if (subscriptionRef.current) subscriptionRef.current.unsubscribe();
//       if (stompClientRef.current) stompClientRef.current.deactivate();
//     };
//   }, []);

//   const startMigration = async () => {
//     setError(null);
//     setStarting(true);
//     setNotifications([]);
//     setProgress((p) => ({
//       ...p,
//       status: 'Starting',
//       transferred: 0,
//       currentTotal: 0,
//       originalTotal: 0,
//       durationMs: 0,
//       speed: 0,
//       summaryVisible: false
//     }));

//     try {
//       const headers = await getAuthHeader();
     
//       if (migrationBatch && migrationBatch.length > 0) {
//         for (const migration of migrationBatch) {
//           const payload = {
//             sourceDatabase: migration.source?.database || '',
//             sourceCollection: migration.source?.collection || '',
//             targetBucket: migration.target?.bucket || '',
//             targetScope: migration.target?.scope || '',
//             targetCollection: migration.target?.collection || '',
//           };

//           await axios.post(`${API_BASE}/transfer`, payload, {
//             headers: {
//               ...headers,
//               'Content-Type': 'application/json',
//             },
//           });
//         }
//       } else {
//         const payload = {
//           sourceDatabase: safeSource.database,
//           sourceCollection: safeSource.collection,
//           targetBucket: safeTarget.bucket,
//           targetScope: safeTarget.scope,
//           targetCollection: safeTarget.collection,
//         };

//         await axios.post(`${API_BASE}/transfer`, payload, {
//           headers: {
//             ...headers,
//             'Content-Type': 'application/json',
//           },
//         });
//       }
//     } catch (e) {
//       setError(`Failed to initiate migration: ${e.message}`);
//       console.error(e);
//     } finally {
//       setStarting(false);
//     }
//   };

//   // Calculate percentage for progress bar
//   const percent = progress.originalTotal > 0
//     ? Math.min(100, (progress.transferred / progress.originalTotal) * 100)
//     : 0;

//   return (
//     <div className="function-progress-container">
//       <div className="collection-info-header">
//         <div className="collection-path">
//           <span className="source-collection">
//             <strong>Source:</strong> {getDisplayNames().source}
//           </span>
//           <span className="arrow">→</span>
//           <span className="target-collection">
//             <strong>Target:</strong> {getDisplayNames().target}
//           </span>
//         </div>
//         <div className="connection-status">
//           WebSocket: {wsConnected ? 
//             <span className="connected">Connected <i className="fas fa-check-circle"></i></span> : 
//             <span className="disconnected">Disconnected <i className="fas fa-times-circle"></i></span>}
//         </div>
//       </div>

//       <div className="progress-content">
//         <div className="progress-bar-container">
//           <div className="progress-header">
//             <h3>Migration Progress: {progress.status}</h3>
//             <div className="operation-type">
//               Current Operation: <span className="op-type">{progress.operationType}</span>
//             </div>
//           </div>
//           <div className="progress-bar">
//             <div
//               className="progress-bar-fill"
//               style={{ width: `${percent}%` }}
//             ></div>
//           </div>
//           <div className="progress-text">
//             <strong>
//               {progress.transferred.toLocaleString()} / {progress.currentTotal.toLocaleString()} ({percent.toFixed(1)}%)
//               {progress.currentTotal !== progress.originalTotal &&
//                 ` (Originally: ${progress.originalTotal.toLocaleString()})`
//               }
//             </strong>
//           </div>
//           {progress.speed > 0 && (
//             <div className="speed-info">
//               Speed: {progress.speed.toLocaleString()} docs/sec
//             </div>
//           )}
//         </div>

//         {notifications.length > 0 && (
//           <div className="notifications-panel">
//             <h4>Recent Operations:</h4>
//             <div className="notifications-list">
//               {notifications.map(notif => (
//                 <div key={notif.id} className={`notification ${notif.type}`}>
//                   <span className="notification-time">{notif.timestamp}</span>
//                   <span className="notification-message">{notif.message}</span>
//                   <span className="notification-count">{notif.count} items</span>
//                 </div>
//               ))}
//             </div>
//           </div>
//         )}

//         {progress.summaryVisible && (
//           <div className="migration-summary">
//             <div className="summary-header">
//               <h3><i className="fas fa-check-circle"></i> Migration Completed Successfully!</h3>
//             </div>
            
//             <div className="collection-details">
//               <h4>Collection Details:</h4>
//               {migrationBatch && migrationBatch.length > 0 ? (
//                 <div className="batch-collections">
//                   <div className="source-collections">
//                     <strong>Source Collections:</strong>
//                     {migrationBatch.map((migration, index) => (
//                       <div key={index} className="collection-item">
//                         {migration.source?.database}.{migration.source?.collection}
//                       </div>
//                     ))}
//                   </div>
//                   <div className="target-collections">
//                     <strong>Target Collections:</strong>
//                     {migrationBatch.map((migration, index) => (
//                       <div key={index} className="collection-item">
//                         {migration.target?.bucket}.{migration.target?.scope}.{migration.target?.collection}
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               ) : (
//                 <div className="single-collection">
//                   <div><strong>Source:</strong> {safeSource.database}.{safeSource.collection}</div>
//                   <div><strong>Target:</strong> {safeTarget.bucket}.{safeTarget.scope}.{safeTarget.collection}</div>
//                 </div>
//               )}
//             </div>
            
//             <div className="summary-stats">
//               <div className="summary-item">
//                 <span className="summary-label">Documents Transferred:</span>
//                 <span className="summary-value">{progress.transferred.toLocaleString()}</span>
//               </div>
//               <div className="summary-item">
//                 <span className="summary-label">Time Taken:</span>
//                 <span className="summary-value">
//                   {formatDuration(progress.durationMs)}
//                 </span>
//               </div>
//               <div className="summary-item">
//                 <span className="summary-label">Average Speed:</span>
//                 <span className="summary-value">
//                   {progress.speed.toLocaleString()} docs/sec
//                 </span>
//               </div>
//             </div>
//           </div>
//         )}

//         {error && (
//           <div className="error-message">
//             <strong>Error:</strong> {error}
//           </div>
//         )}
//       </div>

//       {progress.status === 'Idle' && (
//         <div className="start-migration-button-container">
//           <button
//             className="start-migration-button"
//             onClick={startMigration}
//             disabled={starting}
//           >
//             {starting ? 'Starting Migration...' : 'Start Migration'}
//           </button>
//         </div>
//       )}
//     </div>
//   );
// };

// FunctionwebsocketProgressbar.defaultProps = {
//   source: {},
//   target: {},
//   migrationBatch: []
// };

// export default FunctionwebsocketProgressbar;