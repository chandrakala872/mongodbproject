// // last updated code 


// import React, { useState, useEffect, useRef } from 'react';
// import { Client } from '@stomp/stompjs';
// import SockJS from 'sockjs-client';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import ChangeDataCapture from './changedatacapture';
// import DeltaMigration from './DeltaMigration';
// import './Migrationwebsocket.css';
 
// const API_BASE = 'http://localhost:8080/api/transfer';
// const WS_ENDPOINT = 'http://localhost:8080/ws-migration';
 
// const MigrationStarterWithProgress = ({ source = {}, target = {}, migrationBatch = [] }) => {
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
//   const [stopping, setStopping] = useState(false);
//   const [notifications, setNotifications] = useState([]);
//   const [showCDC, setShowCDC] = useState(false);
//   const [showDeltaDashboard, setShowDeltaDashboard] = useState(false);
//   const [completedMigrations, setCompletedMigrations] = useState(new Set());
//   const [stopButtonClicked, setStopButtonClicked] = useState(false);
//   const stompClientRef = useRef(null);
//   const subscriptionRef = useRef(null);
 
//   // Track document changes separately
//   const [documentChanges, setDocumentChanges] = useState({
//     inserted: 0,
//     deleted: 0,
//     updated: 0
//   });
 
//   // Track when all migrations are completed
//   useEffect(() => {
//     const totalMigrations = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
//     if (completedMigrations.size >= totalMigrations && totalMigrations > 0) {
//       setShowCDC(true);
//       setProgress(prev => ({
//         ...prev,
//         status: 'COMPLETED',
//         operationType: 'MIGRATION_SUMMARY'
//       }));
//     }
//   }, [completedMigrations, migrationBatch]);
 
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
 
//   const formatDuration = (ms) => {
//     return `${ms}ms`;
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
//         webSocketFactory: () =>
//           new SockJS(WS_ENDPOINT),
//         connectHeaders:{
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
             
//                 if (body.operationType === 'INSERT') {
//                   setProgress(prev => ({
//                     ...prev,
//                     currentTotal: prev.currentTotal + body.changeCount,
//                     operationType: body.operationType,
//                     changeCount: body.changeCount,
//                     details: body.details || {}
//                   }));
//                   setDocumentChanges(prev => ({
//                     ...prev,
//                     inserted: prev.inserted + body.changeCount
//                   }));
                 
//                   addNotification({
//                     ...body,
//                     details: {
//                       ...body.details,
//                       message: `INSERTED ${body.changeCount} document(s). Current total: ${progress.currentTotal + body.changeCount}`
//                     }
//                   });
//                 }
//                 else if (body.operationType === 'DELETE') {
//                   const newCurrentTotal = Math.max(0, progress.currentTotal - body.changeCount);
//                   setProgress(prev => ({
//                     ...prev,
//                     currentTotal: newCurrentTotal,
//                     operationType: body.operationType,
//                     changeCount: body.changeCount,
//                     details: body.details || {}
//                   }));
//                   setDocumentChanges(prev => ({
//                     ...prev,
//                     deleted: prev.deleted + body.changeCount
//                   }));
                 
//                   addNotification({
//                     ...body,
//                     details: {
//                       ...body.details,
//                       message: `DELETED ${body.changeCount} document(s). Current total: ${newCurrentTotal}`
//                     }
//                   });
//                 }
//                 else if (body.operationType === 'UPDATE' || body.operationType === 'REPLACE') {
//                   setProgress(prev => ({
//                     ...prev,
//                     operationType: body.operationType,
//                     changeCount: body.changeCount,
//                     details: body.details || {}
//                   }));
//                   setDocumentChanges(prev => ({
//                     ...prev,
//                     updated: prev.updated + body.changeCount
//                   }));
                 
//                   addNotification({
//                     ...body,
//                     details: {
//                       ...body.details,
//                       message: `${body.operationType}D ${body.changeCount} document(s). Current total: ${progress.currentTotal}`
//                     }
//                   });
//                 }
//                 else if (body.status === 'COMPLETED') {
//                   if (body.details && body.details.collectionName) {
//                     setCompletedMigrations(prev => {
//                       const newSet = new Set(prev);
//                       newSet.add(body.details.collectionName);
//                       return newSet;
//                     });
                   
//                     setProgress(prev => ({
//                       ...prev,
//                       status: 'PARTIAL_COMPLETED',
//                       transferred: body.transferred || 0,
//                       currentTotal: body.currentTotal || body.total || 0,
//                       originalTotal: body.total || body.currentTotal || 0,
//                       durationMs: body.durationMs || 0,
//                       speed: body.speed || 0,
//                       summaryVisible: true,
//                       operationType: 'MIGRATION_PARTIAL_SUMMARY'
//                     }));
//                   } else {
//                     setProgress(prev => ({
//                       ...prev,
//                       status: 'COMPLETED',
//                       transferred: body.transferred || 0,
//                       currentTotal: body.currentTotal || body.total || 0,
//                       originalTotal: body.total || body.currentTotal || 0,
//                       durationMs: body.durationMs || 0,
//                       speed: body.speed || 0,
//                       summaryVisible: true,
//                       operationType: 'MIGRATION_SUMMARY'
//                     }));
                   
//                     setCompletedMigrations(prev => {
//                       const newSet = new Set(prev);
//                       newSet.add('single_migration');
//                       return newSet;
//                     });
//                   }
//                 }
//                 else {
//                   setProgress({
//                     transferred: body.transferred || 0,
//                     currentTotal: body.currentTotal || body.total || 0,
//                     originalTotal: body.total || body.currentTotal || 0,
//                     status: body.status || 'In Progress',
//                     operationType: body.operationType || 'MIGRATION',
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {},
//                     durationMs: 0,
//                     speed: 0,
//                     summaryVisible: false
//                   });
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
//     setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
//     setCompletedMigrations(new Set());
//     setStopButtonClicked(false);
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
   
//     setShowCDC(false);
//     setShowDeltaDashboard(false);
 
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
 
//   const stopMigration = async () => {
//     setStopping(true);
//     setError(null);
//     setStopButtonClicked(true);
   
//     try {
//       const headers = await getAuthHeader();
     
//       await axios.post(`${API_BASE}/stop`, {}, {
//         headers: {
//           ...headers,
//           'Content-Type': 'application/json',
//         },
//       });
     
//       setShowCDC(false);
//       setProgress(prev => ({
//         ...prev,
//         status: 'CDC_STOPPED'
//       }));
     
//       addNotification({
//         operationType: 'CDC_STOP',
//         changeCount: 0,
//         details: { message: 'CDC operations stopped successfully' }
//       });
     
//     } catch (e) {
//       const errorMessage = e.response?.data?.message || e.message || 'Failed to stop CDC operations';
//       setError(`Failed to stop CDC: ${errorMessage}`);
//       console.error('Stop CDC error:', e);
//     } finally {
//       setStopping(false);
//     }
//   };
 
//   const startDeltaMigration = () => {
//     setShowDeltaDashboard(true);
//   };
 
//   const handleBackFromDashboard = () => {
//     setShowDeltaDashboard(false);
//   };
 
//   const percent = progress.originalTotal > 0
//     ? Math.min(100, ((progress.transferred / progress.originalTotal) * 100).toFixed(1))
//     : 0;
 
//   const getCDCConnectionDetails = () => {
//     if (migrationBatch && migrationBatch.length > 0) {
//       const firstMigration = migrationBatch[0];
//       return {
//         database: firstMigration.target?.bucket || '',
//         collection: firstMigration.target?.collection || ''
//       };
//     } else {
//       return {
//         database: safeTarget.bucket,
//         collection: safeTarget.collection
//       };
//     }
//   };
 
//   return (
//     <div className="migration-progress-container">
//       {showDeltaDashboard ? (
//         <DeltaMigration
//           migrationProgress={progress}
//           onBack={handleBackFromDashboard}
//           connectionDetails={getCDCConnectionDetails()}
//         />
//       ) : (
//         <>
//           <div className="progress-header">
//             {/* <h2>Migration Progress</h2> */}
//             {/* <div className="connection-status">
//               WebSocket: {wsConnected ? 'Connected' : 'Disconnected'}
//             </div> */}
//           </div>
 
//           <div className="progress-content">
//             <div className="progress-bar-container">
//               <div className="progress-bar">
//                 <div
//                   className="progress-bar-fill"
//                   style={{ width: `${percent}%` }}
//                 ></div>
//               </div>
//               <div className="progress-text" style={{ textAlign: 'center' }}>
//                 <strong>
//                   {progress.transferred} / {progress.currentTotal} ({percent}%)
//                   {progress.currentTotal !== progress.originalTotal &&
//                     ` (Originally: ${progress.originalTotal})`
//                   }
//                 </strong>
//               </div>
//             </div>
 
//             {progress.summaryVisible && (
//               <div className="migration-summary">
//                 <div className="summary-stats">
//                   <div className="summary-item">
//                     <span className="summary-label">Documents Transferred:</span>
//                     <span className="summary-value">{progress.transferred.toLocaleString()}</span>
//                   </div>
//                   <div className="summary-item">
//                     <span className="summary-label">Time Taken:</span>
//                     <span className="summary-value">
//                       {formatDuration(progress.durationMs)}
//                     </span>
//                   </div>
//                   <div className="summary-item">
//                     <span className="summary-label">Speed:</span>
//                     <span className="summary-value">
//                       {progress.speed.toLocaleString()} docs/sec
//                     </span>
//                   </div>
//                   {progress.status === 'PARTIAL_COMPLETED' && (
//                     <div className="summary-item">
//                       <span className="summary-label">Completed Collections:</span>
//                       <span className="summary-value">
//                         {completedMigrations.size} of {migrationBatch.length}
//                       </span>
//                     </div>
//                   )}
//                 </div>
//               </div>
//             )}
 
//             {error && (
//               <div className="error-message">
//                 <strong>Error:</strong> {error}
//               </div>
//             )}
//           </div>
 
//           {/* Show Stop CDC Operations button only after migration completed */}
//           {(progress.status === 'COMPLETED' || progress.status === 'PARTIAL_COMPLETED') && (
//             <div className="button-container">
//               {/* <button
//                 className="stop-cdc-button"
//                 onClick={stopMigration}
//                 disabled={stopButtonClicked || stopping}
//                 style={{
//                   opacity: stopButtonClicked ? 0.6 : 1,
//                   cursor: stopButtonClicked ? "not-allowed" : "pointer",
//                 }}
//               >
//                 {stopping
//                   ? 'Stopping CDC...'
//                   : stopButtonClicked
//                   ? 'Delta Migration Stopped'
//                   : 'Stop CDC Delta Operations'}
//               </button> */}
//             </div>
//           )}
 
//           {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
//             <div className="cdc-container">
//               {/* <ChangeDataCapture
//                 connectionDetails={getCDCConnectionDetails()}
//                 isActive={progress.status !== 'CDC_STOPPED'}
//               /> */}
//             </div>
//           )}
//         </>
//       )}
//     </div>
//   );
// };
 
// MigrationStarterWithProgress.defaultProps = {
//   source: {},
//   target: {},
//   migrationBatch: []
// };
 
// export default MigrationStarterWithProgress;





import React, { useState, useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import axios from 'axios';
import { useAuth0 } from '@auth0/auth0-react';
import ChangeDataCapture from './changedatacapture';
import DeltaMigration from './DeltaMigration';
import './Migrationwebsocket.css';

const API_BASE = 'http://localhost:8080/api/transfer';
const WS_ENDPOINT = 'http://localhost:8080/ws-migration';

const MigrationStarterWithProgress = ({ source = {}, target = {}, migrationBatch = [] }) => {
  const { getAccessTokenSilently } = useAuth0();
  const [progress, setProgress] = useState({
    transferred: 0,
    currentTotal: 0,
    originalTotal: 0,
    status: 'Idle',
    operationType: 'MIGRATION',
    changeCount: 0,
    details: {},
    durationMs: 0,
    speed: 0,
    summaryVisible: false
  });
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showCDC, setShowCDC] = useState(false);
  const [showDeltaDashboard, setShowDeltaDashboard] = useState(false);
  const [completedMigrationsCount, setCompletedMigrationsCount] = useState(0);
  const [stopButtonClicked, setStopButtonClicked] = useState(false);
  
  // Track individual migration results
  const [migrationResults, setMigrationResults] = useState([]);
  const [overallStats, setOverallStats] = useState({
    totalDocuments: 0,
    totalTime: 0,
    averageSpeed: 0,
    completedCollections: 0,
    showOverallSummary: false
  });

  const stompClientRef = useRef(null);
  const subscriptionRef = useRef(null);

  // Track document changes separately
  const [documentChanges, setDocumentChanges] = useState({
    inserted: 0,
    deleted: 0,
    updated: 0
  });

  // Track when all migrations are completed and calculate overall stats
  useEffect(() => {
    const totalMigrations = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
    
    console.log('=== COMPLETION CHECK ===');
    console.log('Completed migrations count:', completedMigrationsCount);
    console.log('Total migrations needed:', totalMigrations);
    console.log('Migration results count:', migrationResults.length);
    console.log('All completed?', completedMigrationsCount >= totalMigrations);
    
    if (completedMigrationsCount >= totalMigrations && totalMigrations > 0 && migrationResults.length > 0) {
      console.log('🎉 ALL MIGRATIONS COMPLETED! Calculating totals...');
      setShowCDC(true);
      
      // Calculate overall statistics when all migrations are done
      const totalDocs = migrationResults.reduce((sum, result) => sum + (result.transferred || 0), 0);
      const totalTime = migrationResults.reduce((sum, result) => sum + (result.durationMs || 0), 0);
      const avgSpeed = totalTime > 0 ? Math.round((totalDocs / (totalTime / 1000)) * 100) / 100 : 0;

      console.log('=== OVERALL STATS CALCULATION ===');
      console.log('Total documents:', totalDocs);
      console.log('Total time:', totalTime, 'ms');
      console.log('Average speed:', avgSpeed, 'docs/sec');
      console.log('Migration results:', migrationResults);

      setOverallStats({
        totalDocuments: totalDocs,
        totalTime: totalTime,
        averageSpeed: avgSpeed,
        completedCollections: migrationResults.length,
        showOverallSummary: true
      });

      console.log('=== SETTING OVERALL SUMMARY TO TRUE ===');
    } else {
      console.log('Not all migrations completed yet');
    }
  }, [completedMigrationsCount, migrationBatch, migrationResults]);

  const safeSource = {
    database: '',
    collection: '',
    ...source
  };

  const safeTarget = {
    bucket: '',
    scope: '',
    collection: '',
    ...target
  };

  const formatDuration = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const getAuthHeader = async () => {
    try {
      const token = await getAccessTokenSilently();
      return { Authorization: `Bearer ${token}` };
    } catch (e) {
      console.error('Failed to get token', e);
      return {};
    }
  };

  const connectStomp = async () => {
    try {
      const token = await getAccessTokenSilently();

      const client = new Client({
        webSocketFactory: () =>
          new SockJS(WS_ENDPOINT),
        connectHeaders:{
          Authorization: `Bearer ${token}`
        },
        reconnectDelay: 5000,
        debug: () => {},
        onConnect: () => {
          setWsConnected(true);
          setError(null);

          subscriptionRef.current = client.subscribe(
            '/topic/migration-progress',
            (msg) => {
              try {
                const body = JSON.parse(msg.body);
                console.log('=== WEBSOCKET MESSAGE RECEIVED ===', body);
             
                if (body.operationType === 'INSERT') {
                  setProgress(prev => ({
                    ...prev,
                    currentTotal: prev.currentTotal + body.changeCount,
                    operationType: body.operationType,
                    changeCount: body.changeCount,
                    details: body.details || {}
                  }));
                  setDocumentChanges(prev => ({
                    ...prev,
                    inserted: prev.inserted + body.changeCount
                  }));
                 
                  addNotification({
                    ...body,
                    details: {
                      ...body.details,
                      message: `INSERTED ${body.changeCount} document(s). Current total: ${progress.currentTotal + body.changeCount}`
                    }
                  });
                }
                else if (body.operationType === 'DELETE') {
                  const newCurrentTotal = Math.max(0, progress.currentTotal - body.changeCount);
                  setProgress(prev => ({
                    ...prev,
                    currentTotal: newCurrentTotal,
                    operationType: body.operationType,
                    changeCount: body.changeCount,
                    details: body.details || {}
                  }));
                  setDocumentChanges(prev => ({
                    ...prev,
                    deleted: prev.deleted + body.changeCount
                  }));
                 
                  addNotification({
                    ...body,
                    details: {
                      ...body.details,
                      message: `DELETED ${body.changeCount} document(s). Current total: ${newCurrentTotal}`
                    }
                  });
                }
                else if (body.operationType === 'UPDATE' || body.operationType === 'REPLACE') {
                  setProgress(prev => ({
                    ...prev,
                    operationType: body.operationType,
                    changeCount: body.changeCount,
                    details: body.details || {}
                  }));
                  setDocumentChanges(prev => ({
                    ...prev,
                    updated: prev.updated + body.changeCount
                  }));
                 
                  addNotification({
                    ...body,
                    details: {
                      ...body.details,
                      message: `${body.operationType}D ${body.changeCount} document(s). Current total: ${progress.currentTotal}`
                    }
                  });
                }
                else if (body.status === 'COMPLETED') {
                  console.log('=== MIGRATION COMPLETED EVENT ===', body);
                  
                  // Store individual migration result but don't show individual summary
                  const migrationResult = {
                    transferred: body.transferred || 0,
                    originalTotal: body.total || body.currentTotal || 0,
                    durationMs: body.durationMs || 0,
                    speed: body.speed || 0,
                    collectionName: body.details?.collectionName || `Migration ${migrationResults.length + 1}`,
                    status: 'COMPLETED'
                  };

                  console.log('Adding migration result:', migrationResult);

                  // Use state to trigger re-render
                  setMigrationResults(prev => {
                    const newResults = [...prev, migrationResult];
                    console.log('Updated migration results:', newResults);
                    return newResults;
                  });

                  // Always increment the counter for every completed migration
                  setCompletedMigrationsCount(prev => {
                    const newCount = prev + 1;
                    console.log('Incremented completed migrations count:', newCount);
                    return newCount;
                  });

                  // Don't show individual summary - only update progress for current collection
                  setProgress(prev => ({
                    ...prev,
                    status: 'PARTIAL_COMPLETED',
                    transferred: body.transferred || 0,
                    currentTotal: body.currentTotal || body.total || 0,
                    originalTotal: body.total || body.currentTotal || 0,
                    durationMs: body.durationMs || 0,
                    speed: body.speed || 0,
                    summaryVisible: false, // Don't show individual summary
                    operationType: 'MIGRATION_PARTIAL_SUMMARY'
                  }));
                }
                else {
                  setProgress({
                    transferred: body.transferred || 0,
                    currentTotal: body.currentTotal || body.total || 0,
                    originalTotal: body.total || body.currentTotal || 0,
                    status: body.status || 'In Progress',
                    operationType: body.operationType || 'MIGRATION',
                    changeCount: body.changeCount || 0,
                    details: body.details || {},
                    durationMs: 0,
                    speed: 0,
                    summaryVisible: false
                  });
                }
              } catch (e) {
                console.warn('Invalid progress payload', e, msg.body);
              }
            }
          );
        },
        onStompError: (frame) => {
          setError(`STOMP error: ${frame?.body || 'unknown'}`);
        },
        onWebSocketError: () => {
          setError('WebSocket connection error');
        },
        onDisconnect: () => {
          setWsConnected(false);
        },
      });

      stompClientRef.current = client;
      client.activate();
    } catch (e) {
      console.error('WebSocket connection failed', e);
      setError('Failed to connect to WebSocket');
    }
  };

  const addNotification = (event) => {
    let message = event.details?.message || `Operation: ${event.operationType}`;
    let type = event.operationType.toLowerCase();
   
    const newNotification = {
      id: Date.now(),
      type: type,
      message: message,
      timestamp: new Date().toLocaleTimeString(),
      count: event.changeCount || 1
    };
   
    setNotifications(prev => [newNotification, ...prev].slice(0, 10));
  };

  useEffect(() => {
    connectStomp();
    return () => {
      if (subscriptionRef.current) subscriptionRef.current.unsubscribe();
      if (stompClientRef.current) stompClientRef.current.deactivate();
    };
  }, []);

  const startMigration = async () => {
    console.log('=== STARTING MIGRATION ===');
    setError(null);
    setStarting(true);
    setNotifications([]);
    setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
    setCompletedMigrationsCount(0);
    setStopButtonClicked(false);
    // Reset overall stats and migration results
    setOverallStats({
      totalDocuments: 0,
      totalTime: 0,
      averageSpeed: 0,
      completedCollections: 0,
      showOverallSummary: false
    });
    setMigrationResults([]);
   
    setProgress((p) => ({
      ...p,
      status: 'Starting',
      transferred: 0,
      currentTotal: 0,
      originalTotal: 0,
      durationMs: 0,
      speed: 0,
      summaryVisible: false
    }));
   
    setShowCDC(false);
    setShowDeltaDashboard(false);

    try {
      const headers = await getAuthHeader();
     
      if (migrationBatch && migrationBatch.length > 0) {
        console.log('Starting batch migration with', migrationBatch.length, 'collections');
        for (const migration of migrationBatch) {
          const payload = {
            sourceDatabase: migration.source?.database || '',
            sourceCollection: migration.source?.collection || '',
            targetBucket: migration.target?.bucket || '',
            targetScope: migration.target?.scope || '',
            targetCollection: migration.target?.collection || '',
          };

          console.log('Starting migration for:', payload);
          await axios.post(`${API_BASE}/transfer`, payload, {
            headers: {
              ...headers,
              'Content-Type': 'application/json',
            },
          });
        }
      } else {
        console.log('Starting single migration');
        const payload = {
          sourceDatabase: safeSource.database,
          sourceCollection: safeSource.collection,
          targetBucket: safeTarget.bucket,
          targetScope: safeTarget.scope,
          targetCollection: safeTarget.collection,
        };

        await axios.post(`${API_BASE}/transfer`, payload, {
          headers: {
            ...headers,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (e) {
      setError(`Failed to initiate migration: ${e.message}`);
      console.error(e);
    } finally {
      setStarting(false);
    }
  };

  const stopMigration = async () => {
    setStopping(true);
    setError(null);
    setStopButtonClicked(true);
   
    try {
      const headers = await getAuthHeader();
     
      await axios.post(`${API_BASE}/stop`, {}, {
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
      });
     
      setShowCDC(false);
      setProgress(prev => ({
        ...prev,
        status: 'CDC_STOPPED'
      }));
     
      addNotification({
        operationType: 'CDC_STOP',
        changeCount: 0,
        details: { message: 'CDC operations stopped successfully' }
      });
     
    } catch (e) {
      const errorMessage = e.response?.data?.message || e.message || 'Failed to stop CDC operations';
      setError(`Failed to stop CDC: ${errorMessage}`);
      console.error('Stop CDC error:', e);
    } finally {
      setStopping(false);
    }
  };

  const startDeltaMigration = () => {
    setShowDeltaDashboard(true);
  };

  const handleBackFromDashboard = () => {
    setShowDeltaDashboard(false);
  };

  const percent = progress.originalTotal > 0
    ? Math.min(100, ((progress.transferred / progress.originalTotal) * 100).toFixed(1))
    : 0;

  const getCDCConnectionDetails = () => {
    if (migrationBatch && migrationBatch.length > 0) {
      const firstMigration = migrationBatch[0];
      return {
        database: firstMigration.target?.bucket || '',
        collection: firstMigration.target?.collection || ''
      };
    } else {
      return {
        database: safeTarget.bucket,
        collection: safeTarget.collection
      };
    }
  };

  // Debug current state
  console.log('=== CURRENT COMPONENT STATE ===');
  console.log('Overall stats:', overallStats);
  console.log('Progress:', progress);
  console.log('Migration results:', migrationResults);
  console.log('Completed migrations count:', completedMigrationsCount);

  return (
    <div className="migration-progress-container">
      {showDeltaDashboard ? (
        <DeltaMigration
          migrationProgress={progress}
          onBack={handleBackFromDashboard}
          connectionDetails={getCDCConnectionDetails()}
        />
      ) : (
        <>
          <div className="progress-header">
            {/* <h2>Migration Progress</h2> */}
            {/* <div className="connection-status">
              WebSocket: {wsConnected ? 'Connected' : 'Disconnected'}
            </div> */}
          </div>

          <div className="progress-content">
            <div className="progress-bar-container">
              <div className="progress-bar">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${percent}%` }}
                ></div>
              </div>
              <div className="progress-text" style={{ textAlign: 'center' }}>
                <strong>
                  {progress.transferred} / {progress.currentTotal} ({percent}%)
                  {progress.currentTotal !== progress.originalTotal &&
                    ` (Originally: ${progress.originalTotal})`
                  }
                </strong>
              </div>
            </div>

            {/* Show progress during migration for batch */}
            {!overallStats.showOverallSummary && migrationBatch.length > 1 && (
              <div className="current-progress">
                <p>Completed {completedMigrationsCount} of {migrationBatch.length} collections</p>
              </div>
            )}

            {/* ONLY Show Overall Summary when all migrations complete - No individual summaries */}
            {overallStats.showOverallSummary && (
              <div className="migration-summary overall-summary">
                {/* <h3>🎉 All Migrations Completed!</h3> */}
                <div className="summary-stats">
                  <div className="summary-item highlight">
                    <span className="summary-label">Total Documents Transferred:</span>
                    <span className="summary-value">{overallStats.totalDocuments.toLocaleString()}</span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Total Time Taken:</span>
                    <span className="summary-value">
                      {formatDuration(overallStats.totalTime)}
                    </span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Average Speed:</span>
                    <span className="summary-value">
                      {overallStats.averageSpeed.toLocaleString()} docs/sec
                    </span>
                  </div>
                  {/* {migrationBatch.length > 1 && (
                    <div className="summary-item">
                      <span className="summary-label">Collections Migrated:</span>
                      <span className="summary-value">
                        {overallStats.completedCollections} of {migrationBatch.length}
                      </span>
                    </div>
                  )} */}
                </div>

                {/* Individual collection results - only show if multiple collections */}
                {/* {migrationResults.length > 1 && (
                  <div className="individual-results">
                    <h4>Individual Collection Results:</h4>
                    {migrationResults.map((result, index) => (
                      <div key={index} className="collection-result">
                        <div className="collection-name">{result.collectionName}</div>
                        <div className="collection-stats">
                          <span>{result.transferred.toLocaleString()} docs</span>
                          <span>{formatDuration(result.durationMs)}</span>
                          <span>{result.speed.toLocaleString()}/sec</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )} */}
              </div>
            )}

            {error && (
              <div className="error-message">
                <strong>Error:</strong> {error}
              </div>
            )}
          </div>

          {/* Show Stop CDC Operations button only after migration completed */}
          {(progress.status === 'COMPLETED' || progress.status === 'PARTIAL_COMPLETED') && (
            <div className="button-container">
              {/* <button
                className="stop-cdc-button"
                onClick={stopMigration}
                disabled={stopButtonClicked || stopping}
                style={{
                  opacity: stopButtonClicked ? 0.6 : 1,
                  cursor: stopButtonClicked ? "not-allowed" : "pointer",
                }}
              >
                {stopping
                  ? 'Stopping CDC...'
                  : stopButtonClicked
                  ? 'Delta Migration Stopped'
                  : 'Stop CDC Delta Operations'}
              </button> */}
            </div>
          )}

          {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
            <div className="cdc-container">
              {/* <ChangeDataCapture
                connectionDetails={getCDCConnectionDetails()}
                isActive={progress.status !== 'CDC_STOPPED'}
              /> */}
            </div>
          )}
        </>
      )}
    </div>
  );
};

MigrationStarterWithProgress.defaultProps = {
  source: {},
  target: {},
  migrationBatch: []
};

export default MigrationStarterWithProgress;