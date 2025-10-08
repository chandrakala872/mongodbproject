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
  
//   // CUMULATIVE: Track cumulative progress across all migrations
//   const [cumulativeStats, setCumulativeStats] = useState({
//     totalTransferred: 0,      // Cumulative total documents transferred
//     totalOriginal: 0,         // Cumulative original total
//     totalDuration: 0,         // Cumulative duration
//     totalSpeed: 0             // Cumulative average speed
//   });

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
//   const [completedMigrationsCount, setCompletedMigrationsCount] = useState(0);
//   const [stopButtonClicked, setStopButtonClicked] = useState(false);
  
//   // Track individual migration results
//   const [migrationResults, setMigrationResults] = useState([]);
//   const [overallStats, setOverallStats] = useState({
//     totalDocuments: 0,
//     totalTime: 0,
//     averageSpeed: 0,
//     completedCollections: 0,
//     showOverallSummary: false
//   });

//   // CUMULATIVE: Track current migration session for filtering
//   const [currentMigrationSession, setCurrentMigrationSession] = useState({
//     sessionId: null,
//     migrationId: null,
//     startTime: null,
//     currentSessionTransferred: 0
//   });

//   const stompClientRef = useRef(null);
//   const subscriptionRef = useRef(null);

//   // Track document changes separately
//   const [documentChanges, setDocumentChanges] = useState({
//     inserted: 0,
//     deleted: 0,
//     updated: 0
//   });

//   // CUMULATIVE: Generate unique session ID for each migration
//   const generateSessionId = () => {
//     return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
//   };

//   const generateMigrationId = () => {
//     const timestamp = new Date().toLocaleTimeString('en-US', { 
//       hour12: false,
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit'
//     });
//     return `mig_${timestamp.replace(/:/g, '')}`;
//   };

//   // ✅ ADD THIS FUNCTION TO MANUALLY RESET EVERYTHING
//   const resetMigrationCompletely = () => {
//     console.log('🔄 MANUAL RESET - Starting fresh from zero');
    
//     setProgress({
//       transferred: 0,
//       currentTotal: 0,
//       originalTotal: 0,
//       status: 'Idle',
//       operationType: 'MIGRATION',
//       changeCount: 0,
//       details: {},
//       durationMs: 0,
//       speed: 0,
//       summaryVisible: false
//     });
    
//     setOverallStats({
//       totalDocuments: 0,
//       totalTime: 0,
//       averageSpeed: 0,
//       completedCollections: 0,
//       showOverallSummary: false
//     });
    
//     setMigrationResults([]);
//     setCompletedMigrationsCount(0);
//     setCumulativeStats({
//       totalTransferred: 0,
//       totalOriginal: 0,
//       totalDuration: 0,
//       totalSpeed: 0
//     });
    
//     setCurrentMigrationSession({
//       sessionId: null,
//       migrationId: null,
//       startTime: null,
//       currentSessionTransferred: 0
//     });
    
//     setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
//     setNotifications([]);
//     setShowCDC(false);
//     setShowDeltaDashboard(false);
//     setError(null);
    
//     console.log('✅ ALL COUNTS RESET TO ZERO - READY FOR FRESH MIGRATION');
//   };

//   // ✅ ADD THIS EFFECT TO DETECT SOURCE/TARGET CHANGES AND RESET EVERYTHING
//   useEffect(() => {
//     // Check if source or target has actually changed
//     const hasSourceChanged = source.database || source.collection;
//     const hasTargetChanged = target.bucket || target.scope || target.collection;
    
//     if (hasSourceChanged || hasTargetChanged) {
//       console.log('🔄 SOURCE/TARGET CHANGED - COMPLETELY RESETTING MIGRATION');
//       resetMigrationCompletely();
//     }
//   }, [source.database, source.collection, target.bucket, target.scope, target.collection]); // Watch for changes

//   // Track when all migrations are completed and calculate overall stats
//   useEffect(() => {
//     const totalMigrations = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
    
//     console.log('=== COMPLETION CHECK ===');
//     console.log('Completed migrations count:', completedMigrationsCount);
//     console.log('Total migrations needed:', totalMigrations);
//     console.log('Migration results count:', migrationResults.length);
//     console.log('All completed?', completedMigrationsCount >= totalMigrations);
    
//     if (completedMigrationsCount >= totalMigrations && totalMigrations > 0 && migrationResults.length > 0) {
//       console.log('🎉 ALL MIGRATIONS COMPLETED! Calculating totals...');
//       setShowCDC(true);
      
//       // Calculate overall statistics when all migrations are done
//       const totalDocs = migrationResults.reduce((sum, result) => sum + (result.transferred || 0), 0);
//       const totalTime = migrationResults.reduce((sum, result) => sum + (result.durationMs || 0), 0);
//       // Remove decimals from average speed - use Math.floor to remove decimal points
//       const avgSpeed = totalTime > 0 ? Math.floor(totalDocs / (totalTime / 1000)) : 0;

//       console.log('=== OVERALL STATS CALCULATION ===');
//       console.log('Total documents:', totalDocs);
//       console.log('Total time:', totalTime, 'ms');
//       console.log('Average speed:', avgSpeed, 'docs/sec');
//       console.log('Migration results:', migrationResults);

//       // CUMULATIVE: Update cumulative stats
//       setCumulativeStats(prev => ({
//         totalTransferred: totalDocs,
//         totalOriginal: totalDocs,
//         totalDuration: totalTime,
//         totalSpeed: avgSpeed
//       }));

//       setOverallStats({
//         totalDocuments: totalDocs,
//         totalTime: totalTime,
//         averageSpeed: avgSpeed,
//         completedCollections: migrationResults.length,
//         showOverallSummary: true
//       });

//       console.log('=== SETTING OVERALL SUMMARY TO TRUE ===');
//     } else {
//       console.log('Not all migrations completed yet');
//     }
//   }, [completedMigrationsCount, migrationBatch, migrationResults]);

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

//   // NEW: Format duration to show only seconds for total time
//   const formatDurationForTotal = (ms) => {
//     const totalSeconds = Math.floor(ms / 1000);
//     return `${totalSeconds}s`;
//   };

//   // Keep original format for individual migrations if needed
//   const formatDuration = (ms) => {
//     const seconds = Math.floor(ms / 1000);
//     const minutes = Math.floor(seconds / 60);
//     const hours = Math.floor(minutes / 60);

//     if (hours > 0) {
//       return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
//     } else if (minutes > 0) {
//       return `${minutes}m ${seconds % 60}s`;
//     } else {
//       return `${seconds}s`;
//     }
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
//                 console.log('=== WEBSOCKET MESSAGE RECEIVED ===', body);

//                 // CUMULATIVE: Session-based filtering - only process current session messages
//                 const messageSessionId = body.details?.sessionId;
//                 const currentSessionId = currentMigrationSession.sessionId;
                
//                 if (messageSessionId && currentSessionId && messageSessionId !== currentSessionId) {
//                   console.log('🛑 IGNORED: WebSocket message from different session:', messageSessionId);
//                   return;
//                 }

//                 if (body.operationType === 'INSERT') {
//                   // CUMULATIVE: Add to cumulative total
//                   setProgress(prev => ({
//                     ...prev,
//                     currentTotal: prev.currentTotal + body.changeCount,
//                     transferred: prev.transferred + body.changeCount,
//                     operationType: body.operationType,
//                     changeCount: body.changeCount,
//                     details: body.details || {}
//                   }));

//                   // CUMULATIVE: Track current session documents
//                   setCurrentMigrationSession(prev => ({
//                     ...prev,
//                     currentSessionTransferred: prev.currentSessionTransferred + body.changeCount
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
//                   console.log('=== MIGRATION COMPLETED EVENT ===', body);
                  
//                   // Store individual migration result but don't show individual summary
//                   const migrationResult = {
//                     transferred: body.transferred || currentMigrationSession.currentSessionTransferred,
//                     originalTotal: body.total || body.currentTotal || 0,
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     collectionName: body.details?.collectionName || `Migration ${migrationResults.length + 1}`,
//                     status: 'COMPLETED'
//                   };

//                   console.log('Adding migration result:', migrationResult);

//                   // Use state to trigger re-render
//                   setMigrationResults(prev => {
//                     const newResults = [...prev, migrationResult];
//                     console.log('Updated migration results:', newResults);
//                     return newResults;
//                   });

//                   // Always increment the counter for every completed migration
//                   setCompletedMigrationsCount(prev => {
//                     const newCount = prev + 1;
//                     console.log('Incremented completed migrations count:', newCount);
//                     return newCount;
//                   });

//                   // CUMULATIVE: Update cumulative stats
//                   setCumulativeStats(prev => ({
//                     ...prev,
//                     totalTransferred: prev.totalTransferred + migrationResult.transferred,
//                     totalDuration: prev.totalDuration + migrationResult.durationMs
//                   }));

//                   // For individual completions in batch, reset progress for next migration
//                   const totalMigrations = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
//                   if (completedMigrationsCount + 1 < totalMigrations) {
//                     // Reset progress for next migration in batch
//                     setProgress(prev => ({
//                       ...prev,
//                       status: 'PARTIAL_COMPLETED',
//                       transferred: 0,
//                       currentTotal: 0,
//                       originalTotal: 0,
//                       durationMs: 0,
//                       speed: 0,
//                       summaryVisible: false,
//                       operationType: 'MIGRATION_PARTIAL_SUMMARY'
//                     }));
                    
//                     // Reset current session transferred for next migration
//                     setCurrentMigrationSession(prev => ({
//                       ...prev,
//                       currentSessionTransferred: 0
//                     }));
//                   } else {
//                     // All migrations completed, keep the final progress
//                     setProgress(prev => ({
//                       ...prev,
//                       status: 'PARTIAL_COMPLETED',
//                       transferred: body.transferred || prev.transferred,
//                       currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                       originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                       durationMs: body.durationMs || 0,
//                       speed: body.speed || 0,
//                       summaryVisible: false,
//                       operationType: 'MIGRATION_PARTIAL_SUMMARY'
//                     }));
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
//   }, [currentMigrationSession.sessionId]); // Reconnect when session changes

//   const startMigration = async () => {
//     console.log('=== STARTING FRESH MIGRATION FROM ZERO ===');
    
//     // ✅ CALL RESET FIRST - Ensure everything starts from zero
//     resetMigrationCompletely();
    
//     setStarting(true);
//     setError(null);

//     // CUMULATIVE: Create new session for this migration
//     const newSessionId = generateSessionId();
//     const newMigrationId = generateMigrationId();
    
//     console.log('🆕 Starting new migration session:', newMigrationId);
//     console.log('🔑 Session ID:', newSessionId);
    
//     setCurrentMigrationSession({
//       sessionId: newSessionId,
//       migrationId: newMigrationId,
//       startTime: new Date(),
//       currentSessionTransferred: 0
//     });
   
//     setShowCDC(false);
//     setShowDeltaDashboard(false);

//     try {
//       const headers = await getAuthHeader();
     
//       if (migrationBatch && migrationBatch.length > 0) {
//         console.log('Starting batch migration with', migrationBatch.length, 'collections');
//         for (const migration of migrationBatch) {
//           const payload = {
//             sourceDatabase: migration.source?.database || '',
//             sourceCollection: migration.source?.collection || '',
//             targetBucket: migration.target?.bucket || '',
//             targetScope: migration.target?.scope || '',
//             targetCollection: migration.target?.collection || '',
//             sessionId: newSessionId, // CUMULATIVE: Send session ID to backend
//             migrationId: newMigrationId
//           };

//           console.log('Starting migration for:', payload);
//           await axios.post(`${API_BASE}/transfer`, payload, {
//             headers: {
//               ...headers,
//               'Content-Type': 'application/json',
//             },
//           });
//         }
//       } else {
//         console.log('Starting single migration');
//         const payload = {
//           sourceDatabase: safeSource.database,
//           sourceCollection: safeSource.collection,
//           targetBucket: safeTarget.bucket,
//           targetScope: safeTarget.scope,
//           targetCollection: safeTarget.collection,
//           sessionId: newSessionId, // CUMULATIVE: Send session ID to backend
//           migrationId: newMigrationId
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

//   // Debug current state
//   console.log('=== CURRENT COMPONENT STATE ===');
//   console.log('Overall stats:', overallStats);
//   console.log('Progress:', progress);
//   console.log('Migration results:', migrationResults);
//   console.log('Completed migrations count:', completedMigrationsCount);
//   console.log('Cumulative stats:', cumulativeStats);
//   console.log('Current session:', currentMigrationSession);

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
//             {/* Migration ID display */}
//             {currentMigrationSession.migrationId && (
//               <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px', textAlign: 'center' }}>
//                 Migration ID: <strong>{currentMigrationSession.migrationId}</strong> | 
//                 Current Session: <strong>{currentMigrationSession.currentSessionTransferred.toLocaleString()} docs</strong>
//               </div>
//             )}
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
//                   {progress.transferred.toLocaleString()} / {progress.originalTotal.toLocaleString()} ({percent}%)
//                   {progress.currentTotal !== progress.originalTotal &&
//                     ` (Originally: ${progress.originalTotal})`
//                   }
//                 </strong>
//               </div>
//             </div>

//             {/* Show progress during migration for batch */}
//             {!overallStats.showOverallSummary && migrationBatch.length > 1 && (
//               <div className="current-progress">
//                 <p>Completed {completedMigrationsCount} of {migrationBatch.length} collections</p>
//               </div>
//             )}

//             {/* ONLY Show Overall Summary when all migrations complete - No individual summaries */}
//             {overallStats.showOverallSummary && (
//               <div className="migration-summary overall-summary">
//                 <div className="summary-stats">
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Total Documents Transferred:</span>
//                     <span className="summary-value">{overallStats.totalDocuments.toLocaleString()}</span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Total Time Taken:</span>
//                     <span className="summary-value">
//                       {formatDurationForTotal(overallStats.totalTime)}
//                     </span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Average Speed:</span>
//                     <span className="summary-value">
//                       {Math.floor(overallStats.averageSpeed).toLocaleString()} docs/sec
//                     </span>
//                   </div>
//                 </div>
//               </div>
//             )}

//             {error && (
//               <div className="error-message">
//                 <strong>Error:</strong> {error}
//               </div>
//             )}
//           </div>

//           <div className="button-container">
//             <button
//               className="start-migration-button"
//               onClick={startMigration}
//               disabled={starting}
//             >
//               {starting ? 'Starting Migration...' : 'Start Fresh Migration'}
//             </button>
            
//             {/* ✅ ADD RESET BUTTON FOR MANUAL CONTROL */}
//             <button
//               className="reset-button"
//               onClick={resetMigrationCompletely}
//               style={{
//                 marginLeft: '10px',
//                 backgroundColor: '#6c757d',
//                 color: 'white',
//                 border: 'none',
//                 padding: '8px 16px',
//                 borderRadius: '4px',
//                 cursor: 'pointer'
//               }}
//             >
//               Reset Counters
//             </button>
//           </div>

//           {/* Show Stop CDC Operations button only after migration completed */}
//           {(progress.status === 'COMPLETED' || progress.status === 'PARTIAL_COMPLETED') && (
//             <div className="button-container">
//               <button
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
//               </button>
//             </div>
//           )}

//           {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
//             <div className="cdc-container">
//               <ChangeDataCapture
//                 connectionDetails={getCDCConnectionDetails()}
//                 isActive={progress.status !== 'CDC_STOPPED'}
//               />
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
//   const [stopButtonClicked, setStopButtonClicked] = useState(false);
  
//   // Track current migration session
//   const [currentMigrationSession, setCurrentMigrationSession] = useState({
//     sessionId: null,
//     migrationId: null,
//     startTime: null
//   });

//   const stompClientRef = useRef(null);
//   const subscriptionRef = useRef(null);

//   // Track document changes for current migration only
//   const [documentChanges, setDocumentChanges] = useState({
//     inserted: 0,
//     deleted: 0,
//     updated: 0
//   });

//   const generateSessionId = () => {
//     return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
//   };

//   const generateMigrationId = () => {
//     const timestamp = new Date().toLocaleTimeString('en-US', { 
//       hour12: false,
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit'
//     });
//     return `mig_${timestamp.replace(/:/g, '')}`;
//   };

//   // ✅ AUTO-RESET when source/target changes
//   useEffect(() => {
//     console.log('🔄 AUTO-RESET - Starting fresh migration session');
//     resetForNewMigration();
//   }, [source.database, source.collection, target.bucket, target.scope, target.collection]);

//   const resetForNewMigration = () => {
//     console.log('🔄 RESETTING FOR NEW MIGRATION - Starting from zero');
    
//     setProgress({
//       transferred: 0,
//       currentTotal: 0,
//       originalTotal: 0,
//       status: 'Idle',
//       operationType: 'MIGRATION',
//       changeCount: 0,
//       details: {},
//       durationMs: 0,
//       speed: 0,
//       summaryVisible: false
//     });
    
//     setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
//     setNotifications([]);
//     setShowCDC(false);
//     setShowDeltaDashboard(false);
//     setError(null);
//     setStopButtonClicked(false);
    
//     // Generate new session for this migration
//     const newSessionId = generateSessionId();
//     const newMigrationId = generateMigrationId();
    
//     setCurrentMigrationSession({
//       sessionId: newSessionId,
//       migrationId: newMigrationId,
//       startTime: null
//     });
    
//     console.log('✅ READY FOR FRESH MIGRATION - All counters at zero');
//     console.log('🆕 Session ID:', newSessionId);
//   };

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
//     const seconds = Math.floor(ms / 1000);
//     return `${seconds}s`;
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
//                 console.log('=== WEBSOCKET MESSAGE RECEIVED ===', body);

//                 // STRICT SESSION FILTERING - Only process current session
//                 const messageSessionId = body.details?.sessionId;
//                 const currentSessionId = currentMigrationSession.sessionId;
                
//                 if (currentSessionId && messageSessionId !== currentSessionId) {
//                   console.log('🛑 IGNORED: WebSocket message from different session');
//                   return;
//                 }

//                 if (body.operationType === 'INSERT') {
//                   setProgress(prev => ({
//                     ...prev,
//                     currentTotal: prev.currentTotal + body.changeCount,
//                     transferred: prev.transferred + body.changeCount,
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
//                   console.log('=== MIGRATION COMPLETED EVENT ===', body);
                  
//                   // Show summary for THIS migration only
//                   setProgress(prev => ({
//                     ...prev,
//                     status: 'COMPLETED',
//                     transferred: body.transferred || prev.transferred,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     summaryVisible: true
//                   }));

//                   setShowCDC(true);
                 
//                   addNotification({
//                     operationType: 'COMPLETED',
//                     changeCount: body.transferred || progress.transferred,
//                     details: { 
//                       message: `Migration completed! Transferred ${body.transferred || progress.transferred} documents` 
//                     }
//                   });
//                 }
//                 else {
//                   // Regular progress update
//                   setProgress(prev => ({
//                     ...prev,
//                     transferred: body.transferred || prev.transferred,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                     status: body.status || 'In Progress',
//                     operationType: body.operationType || 'MIGRATION',
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {}
//                   }));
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
//   }, [currentMigrationSession.sessionId]);

//   const startMigration = async () => {
//     console.log('=== STARTING FRESH MIGRATION FROM ZERO ===');
    
//     // ✅ AUTO-RESET before starting new migration
//     resetForNewMigration();
    
//     setStarting(true);
//     setError(null);

//     // Generate new session for this migration
//     const newSessionId = generateSessionId();
//     const newMigrationId = generateMigrationId();
    
//     console.log('🆕 Starting new migration session:', newMigrationId);
//     console.log('🔑 Session ID:', newSessionId);
    
//     setCurrentMigrationSession({
//       sessionId: newSessionId,
//       migrationId: newMigrationId,
//       startTime: new Date()
//     });
   
//     setShowCDC(false);
//     setShowDeltaDashboard(false);

//     try {
//       const headers = await getAuthHeader();
     
//       if (migrationBatch && migrationBatch.length > 0) {
//         console.log('Starting batch migration with', migrationBatch.length, 'collections');
//         for (const migration of migrationBatch) {
//           const payload = {
//             sourceDatabase: migration.source?.database || '',
//             sourceCollection: migration.source?.collection || '',
//             targetBucket: migration.target?.bucket || '',
//             targetScope: migration.target?.scope || '',
//             targetCollection: migration.target?.collection || '',
//             sessionId: newSessionId, // Send session ID to backend
//             migrationId: newMigrationId
//           };

//           console.log('Starting migration for:', payload);
//           await axios.post(`${API_BASE}/transfer`, payload, {
//             headers: {
//               ...headers,
//               'Content-Type': 'application/json',
//             },
//           });
//         }
//       } else {
//         console.log('Starting single migration');
//         const payload = {
//           sourceDatabase: safeSource.database,
//           sourceCollection: safeSource.collection,
//           targetBucket: safeTarget.bucket,
//           targetScope: safeTarget.scope,
//           targetCollection: safeTarget.collection,
//           sessionId: newSessionId, // Send session ID to backend
//           migrationId: newMigrationId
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

//   // Debug current state
//   console.log('=== CURRENT MIGRATION STATE ===');
//   console.log('Progress:', progress);
//   console.log('Current session:', currentMigrationSession);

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
//             {/* Migration ID display */}
//             {currentMigrationSession.migrationId && (
//               <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px', textAlign: 'center' }}>
//                 {/* Migration ID: <strong>{currentMigrationSession.migrationId}</strong> */}
//               </div>
//             )}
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
//                   {progress.transferred.toLocaleString()} / {progress.originalTotal.toLocaleString()} ({percent}%)
//                 </strong>
//               </div>
//             </div>

//             {/* Show summary only for current migration */}
//             {progress.summaryVisible && progress.status === 'COMPLETED' && (
//               <div className="migration-summary">
//                 <h3>Migration Completed!</h3>
//                 <div className="summary-stats">
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Documents Transferred:</span>
//                     <span className="summary-value">{progress.transferred.toLocaleString()}</span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Time Taken:</span>
//                     <span className="summary-value">
//                       {formatDuration(progress.durationMs)}
//                     </span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Speed:</span>
//                     <span className="summary-value">
//                       {Math.floor(progress.speed).toLocaleString()} docs/sec
//                     </span>
//                   </div>
//                 </div>
//               </div>
//             )}

//             {error && (
//               <div className="error-message">
//                 <strong>Error:</strong> {error}
//               </div>
//             )}
//           </div>

//           <div className="button-container">
//             {/* <button
//               className="start-migration-button"
//               onClick={startMigration}
//               disabled={starting || progress.status === 'In Progress'}
//             >
//               {starting ? 'Starting Migration...' : 
//                progress.status === 'In Progress' ? 'Migration Running...' : 'Start New Migration'}
//             </button> */}
//           </div>

//           {/* Show Stop CDC Operations button only after migration completed */}
//           {(progress.status === 'COMPLETED' || progress.status === 'PARTIAL_COMPLETED') && (
//             <div className="button-container">
//               <button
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
//               </button>
//             </div>
//           )}

//           {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
//             <div className="cdc-container">
//               <ChangeDataCapture
//                 connectionDetails={getCDCConnectionDetails()}
//                 isActive={progress.status !== 'CDC_STOPPED'}
//               />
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
//   const [stopButtonClicked, setStopButtonClicked] = useState(false);
  
//   // Track current migration session
//   const [currentMigrationSession, setCurrentMigrationSession] = useState({
//     sessionId: null,
//     migrationId: null,
//     startTime: null
//   });

//   // ✅ NEW: Track individual collection results and overall totals
//   const [collectionResults, setCollectionResults] = useState([]);
//   const [completedCollections, setCompletedCollections] = useState(0);
//   const [overallSummary, setOverallSummary] = useState({
//     totalDocuments: 0,
//     totalTime: 0,
//     averageSpeed: 0,
//     show: false
//   });

//   const stompClientRef = useRef(null);
//   const subscriptionRef = useRef(null);

//   // Track document changes for current migration only
//   const [documentChanges, setDocumentChanges] = useState({
//     inserted: 0,
//     deleted: 0,
//     updated: 0
//   });

//   const generateSessionId = () => {
//     return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
//   };

//   const generateMigrationId = () => {
//     const timestamp = new Date().toLocaleTimeString('en-US', { 
//       hour12: false,
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit'
//     });
//     return `mig_${timestamp.replace(/:/g, '')}`;
//   };

//   // ✅ AUTO-RESET when source/target changes
//   useEffect(() => {
//     console.log('🔄 AUTO-RESET - Starting fresh migration session');
//     resetForNewMigration();
//   }, [source.database, source.collection, target.bucket, target.scope, target.collection]);

//   // ✅ NEW: Check when all collections are completed
//   useEffect(() => {
//     const totalCollections = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
    
//     if (completedCollections >= totalCollections && totalCollections > 0) {
//       console.log('🎉 ALL COLLECTIONS COMPLETED! Calculating overall summary...');
      
//       // Calculate overall totals
//       const totalDocs = collectionResults.reduce((sum, result) => sum + (result.transferred || 0), 0);
//       const totalTime = collectionResults.reduce((sum, result) => sum + (result.durationMs || 0), 0);
//       const avgSpeed = totalTime > 0 ? Math.floor(totalDocs / (totalTime / 1000)) : 0;

//       console.log('=== OVERALL SUMMARY ===');
//       console.log('Total Documents:', totalDocs);
//       console.log('Total Time:', totalTime, 'ms');
//       console.log('Average Speed:', avgSpeed, 'docs/sec');
//       console.log('Collection Results:', collectionResults);

//       setOverallSummary({
//         totalDocuments: totalDocs,
//         totalTime: totalTime,
//         averageSpeed: avgSpeed,
//         show: true
//       });

//       setShowCDC(true);
//     }
//   }, [completedCollections, migrationBatch, collectionResults]);

//   const resetForNewMigration = () => {
//     console.log('🔄 RESETTING FOR NEW MIGRATION - Starting from zero');
    
//     setProgress({
//       transferred: 0,
//       currentTotal: 0,
//       originalTotal: 0,
//       status: 'Idle',
//       operationType: 'MIGRATION',
//       changeCount: 0,
//       details: {},
//       durationMs: 0,
//       speed: 0,
//       summaryVisible: false
//     });
    
//     // Reset collections tracking for new migration session
//     setCollectionResults([]);
//     setCompletedCollections(0);
//     setOverallSummary({
//       totalDocuments: 0,
//       totalTime: 0,
//       averageSpeed: 0,
//       show: false
//     });
    
//     setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
//     setNotifications([]);
//     setShowCDC(false);
//     setShowDeltaDashboard(false);
//     setError(null);
//     setStopButtonClicked(false);
    
//     // Generate new session for this migration
//     const newSessionId = generateSessionId();
//     const newMigrationId = generateMigrationId();
    
//     setCurrentMigrationSession({
//       sessionId: newSessionId,
//       migrationId: newMigrationId,
//       startTime: null
//     });
    
//     console.log('✅ READY FOR FRESH MIGRATION - All counters at zero');
//     console.log('🆕 Session ID:', newSessionId);
//   };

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
//     const seconds = Math.floor(ms / 1000);
//     return `${seconds}s`;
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
//                 console.log('=== WEBSOCKET MESSAGE RECEIVED ===', body);

//                 // STRICT SESSION FILTERING - Only process current session
//                 const messageSessionId = body.details?.sessionId;
//                 const currentSessionId = currentMigrationSession.sessionId;
                
//                 if (currentSessionId && messageSessionId !== currentSessionId) {
//                   console.log('🛑 IGNORED: WebSocket message from different session');
//                   return;
//                 }

//                 if (body.operationType === 'INSERT') {
//                   setProgress(prev => ({
//                     ...prev,
//                     currentTotal: prev.currentTotal + body.changeCount,
//                     transferred: prev.transferred + body.changeCount,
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
//                   console.log('=== COLLECTION MIGRATION COMPLETED ===', body);
                  
//                   // ✅ Store individual collection result
//                   const collectionResult = {
//                     transferred: body.transferred || progress.transferred,
//                     originalTotal: body.total || body.currentTotal || progress.originalTotal,
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     collectionName: body.details?.collectionName || `Collection ${collectionResults.length + 1}`,
//                     status: 'COMPLETED'
//                   };

//                   console.log('Adding collection result:', collectionResult);

//                   // Add to collection results
//                   setCollectionResults(prev => [...prev, collectionResult]);
                  
//                   // Increment completed collections counter
//                   setCompletedCollections(prev => prev + 1);

//                   // Update progress for current collection
//                   setProgress(prev => ({
//                     ...prev,
//                     status: 'COMPLETED',
//                     transferred: body.transferred || prev.transferred,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                     durationMs: body.durationMs || 0,
//                     speed: body.speed || 0,
//                     summaryVisible: true
//                   }));

//                   addNotification({
//                     operationType: 'COMPLETED',
//                     changeCount: body.transferred || progress.transferred,
//                     details: { 
//                       message: `Collection migration completed! Transferred ${body.transferred || progress.transferred} documents` 
//                     }
//                   });

//                   // Reset progress for next collection if there are more
//                   const totalCollections = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
//                   if (completedCollections + 1 < totalCollections) {
//                     setTimeout(() => {
//                       setProgress({
//                         transferred: 0,
//                         currentTotal: 0,
//                         originalTotal: 0,
//                         status: 'In Progress',
//                         operationType: 'MIGRATION',
//                         changeCount: 0,
//                         details: {},
//                         durationMs: 0,
//                         speed: 0,
//                         summaryVisible: false
//                       });
//                     }, 2000);
//                   }
//                 }
//                 else {
//                   // Regular progress update
//                   setProgress(prev => ({
//                     ...prev,
//                     transferred: body.transferred || prev.transferred,
//                     currentTotal: body.currentTotal || body.total || prev.currentTotal,
//                     originalTotal: body.total || body.currentTotal || prev.originalTotal,
//                     status: body.status || 'In Progress',
//                     operationType: body.operationType || 'MIGRATION',
//                     changeCount: body.changeCount || 0,
//                     details: body.details || {}
//                   }));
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
//   }, [currentMigrationSession.sessionId]);

//   const startMigration = async () => {
//     console.log('=== STARTING FRESH MIGRATION FROM ZERO ===');
    
//     // ✅ AUTO-RESET before starting new migration
//     resetForNewMigration();
    
//     setStarting(true);
//     setError(null);

//     // Generate new session for this migration
//     const newSessionId = generateSessionId();
//     const newMigrationId = generateMigrationId();
    
//     console.log('🆕 Starting new migration session:', newMigrationId);
//     console.log('🔑 Session ID:', newSessionId);
    
//     setCurrentMigrationSession({
//       sessionId: newSessionId,
//       migrationId: newMigrationId,
//       startTime: new Date()
//     });
   
//     setShowCDC(false);
//     setShowDeltaDashboard(false);

//     try {
//       const headers = await getAuthHeader();
     
//       if (migrationBatch && migrationBatch.length > 0) {
//         console.log('Starting batch migration with', migrationBatch.length, 'collections');
//         for (const migration of migrationBatch) {
//           const payload = {
//             sourceDatabase: migration.source?.database || '',
//             sourceCollection: migration.source?.collection || '',
//             targetBucket: migration.target?.bucket || '',
//             targetScope: migration.target?.scope || '',
//             targetCollection: migration.target?.collection || '',
//             sessionId: newSessionId, // Send session ID to backend
//             migrationId: newMigrationId
//           };

//           console.log('Starting migration for:', payload);
//           await axios.post(`${API_BASE}/transfer`, payload, {
//             headers: {
//               ...headers,
//               'Content-Type': 'application/json',
//             },
//           });
//         }
//       } else {
//         console.log('Starting single migration');
//         const payload = {
//           sourceDatabase: safeSource.database,
//           sourceCollection: safeSource.collection,
//           targetBucket: safeTarget.bucket,
//           targetScope: safeTarget.scope,
//           targetCollection: safeTarget.collection,
//           sessionId: newSessionId, // Send session ID to backend
//           migrationId: newMigrationId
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

//   // Debug current state
//   console.log('=== CURRENT MIGRATION STATE ===');
//   console.log('Progress:', progress);
//   console.log('Collection Results:', collectionResults);
//   console.log('Completed Collections:', completedCollections);
//   console.log('Overall Summary:', overallSummary);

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
//             {/* Migration ID display */}
//             {currentMigrationSession.migrationId && (
//               <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px', textAlign: 'center' }}>
//                 Migration ID: <strong>{currentMigrationSession.migrationId}</strong>
//                 {migrationBatch.length > 0 && (
//                   <span> | Completed: {completedCollections} of {migrationBatch.length} collections</span>
//                 )}
//               </div>
//             )}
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
//                   {progress.transferred.toLocaleString()} / {progress.originalTotal.toLocaleString()} ({percent}%)
//                 </strong>
//               </div>
//             </div>

//             {/* Show current collection summary */}
//             {progress.summaryVisible && progress.status === 'COMPLETED' && !overallSummary.show && (
//               <div className="migration-summary">
//                 <h3>Collection Migration Completed!</h3>
//                 <div className="summary-stats">
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Documents Transferred:</span>
//                     <span className="summary-value">{progress.transferred.toLocaleString()}</span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Time Taken:</span>
//                     <span className="summary-value">
//                       {formatDuration(progress.durationMs)}
//                     </span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Speed:</span>
//                     <span className="summary-value">
//                       {Math.floor(progress.speed).toLocaleString()} docs/sec
//                     </span>
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* ✅ Show OVERALL summary when all collections are done */}
//             {overallSummary.show && (
//               <div className="migration-summary overall-summary">
//                 <h3>🎉 All Collections Migration Completed!</h3>
//                 <div className="summary-stats">
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Total Documents Transferred:</span>
//                     <span className="summary-value">{overallSummary.totalDocuments.toLocaleString()}</span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Total Time Taken:</span>
//                     <span className="summary-value">
//                       {formatDuration(overallSummary.totalTime)}
//                     </span>
//                   </div>
//                   <div className="summary-item highlight">
//                     <span className="summary-label">Average Speed:</span>
//                     <span className="summary-value">
//                       {Math.floor(overallSummary.averageSpeed).toLocaleString()} docs/sec
//                     </span>
//                   </div>
//                   {/* <div className="summary-item">
//                     <span className="summary-label">Collections Migrated:</span>
//                     <span className="summary-value">{collectionResults.length}</span>
//                   </div> */}
//                 </div>
//               </div>
//             )}

//             {error && (
//               <div className="error-message">
//                 <strong>Error:</strong> {error}
//               </div>
//             )}
//           </div>

//           <div className="button-container">
//             {/* <button
//               className="start-migration-button"
//               onClick={startMigration}
//               disabled={starting || progress.status === 'In Progress'}
//             >
//               {starting ? 'Starting Migration...' : 
//                progress.status === 'In Progress' ? 'Migration Running...' : 'Start New Migration'}
//             </button> */}
//           </div>

//           {/* Show Stop CDC Operations button only after all migrations completed */}
//           {overallSummary.show && (
//             <div className="button-container">
//               <button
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
//               </button>
//             </div>
//           )}

//           {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
//             <div className="cdc-container">
//               <ChangeDataCapture
//                 connectionDetails={getCDCConnectionDetails()}
//                 isActive={progress.status !== 'CDC_STOPPED'}
//               />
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





// it is correctly working only for one time migration singleand multiple all collection10lakh documnets showing correctly 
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
  const [stopButtonClicked, setStopButtonClicked] = useState(false);
  
  // Track current migration session
  const [currentMigrationSession, setCurrentMigrationSession] = useState({
    sessionId: null,
    migrationId: null,
    startTime: null
  });

  // ✅ Track individual collection results and overall totals
  const [collectionResults, setCollectionResults] = useState([]);
  const [completedCollections, setCompletedCollections] = useState(0);
  const [overallSummary, setOverallSummary] = useState({
    totalDocuments: 0,
    totalTime: 0,
    averageSpeed: 0,
    show: false
  });

  const stompClientRef = useRef(null);
  const subscriptionRef = useRef(null);

  // Track document changes for current migration only
  const [documentChanges, setDocumentChanges] = useState({
    inserted: 0,
    deleted: 0,
    updated: 0
  });

  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const generateMigrationId = () => {
    const timestamp = new Date().toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    return `mig_${timestamp.replace(/:/g, '')}`;
  };

  // ✅ AUTO-RESET when source/target changes
  useEffect(() => {
    console.log('🔄 AUTO-RESET - Starting fresh migration session');
    resetForNewMigration();
  }, [source.database, source.collection, target.bucket, target.scope, target.collection]);

  // ✅ Check when all collections are completed
  useEffect(() => {
    const totalCollections = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
    
    if (completedCollections >= totalCollections && totalCollections > 0) {
      console.log('🎉 ALL COLLECTIONS COMPLETED! Calculating overall summary...');
      
      // Calculate overall totals
      const totalDocs = collectionResults.reduce((sum, result) => sum + (result.transferred || 0), 0);
      const totalTime = collectionResults.reduce((sum, result) => sum + (result.durationMs || 0), 0);
      const avgSpeed = totalTime > 0 ? Math.floor(totalDocs / (totalTime / 1000)) : 0;

      console.log('=== OVERALL SUMMARY ===');
      console.log('Total Documents:', totalDocs);
      console.log('Total Time:', totalTime, 'ms');
      console.log('Average Speed:', avgSpeed, 'docs/sec');
      console.log('Collection Results:', collectionResults);

      setOverallSummary({
        totalDocuments: totalDocs,
        totalTime: totalTime,
        averageSpeed: avgSpeed,
        show: true
      });

      // ✅ SET PROGRESS TO 100% WHEN ALL COLLECTIONS ARE DONE
      setProgress(prev => ({
        ...prev,
        transferred: totalDocs,
        currentTotal: totalDocs,
        originalTotal: totalDocs,
        status: 'COMPLETED',
        summaryVisible: true
      }));

      setShowCDC(true);
    }
  }, [completedCollections, migrationBatch, collectionResults]);

  const resetForNewMigration = () => {
    console.log('🔄 RESETTING FOR NEW MIGRATION - Starting from zero');
    
    setProgress({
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
    
    // Reset collections tracking for new migration session
    setCollectionResults([]);
    setCompletedCollections(0);
    setOverallSummary({
      totalDocuments: 0,
      totalTime: 0,
      averageSpeed: 0,
      show: false
    });
    
    setDocumentChanges({ inserted: 0, deleted: 0, updated: 0 });
    setNotifications([]);
    setShowCDC(false);
    setShowDeltaDashboard(false);
    setError(null);
    setStopButtonClicked(false);
    
    // Generate new session for this migration
    const newSessionId = generateSessionId();
    const newMigrationId = generateMigrationId();
    
    setCurrentMigrationSession({
      sessionId: newSessionId,
      migrationId: newMigrationId,
      startTime: null
    });
    
    console.log('✅ READY FOR FRESH MIGRATION - All counters at zero');
    console.log('🆕 Session ID:', newSessionId);
  };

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
    return `${seconds}s`;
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

                // STRICT SESSION FILTERING - Only process current session
                const messageSessionId = body.details?.sessionId;
                const currentSessionId = currentMigrationSession.sessionId;
                
                if (currentSessionId && messageSessionId !== currentSessionId) {
                  console.log('🛑 IGNORED: WebSocket message from different session');
                  return;
                }

                if (body.operationType === 'INSERT') {
                  setProgress(prev => ({
                    ...prev,
                    currentTotal: prev.currentTotal + body.changeCount,
                    transferred: prev.transferred + body.changeCount,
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
                  console.log('=== COLLECTION MIGRATION COMPLETED ===', body);
                  
                  // ✅ Store individual collection result
                  const collectionResult = {
                    transferred: body.transferred || progress.transferred,
                    originalTotal: body.total || body.currentTotal || progress.originalTotal,
                    durationMs: body.durationMs || 0,
                    speed: body.speed || 0,
                    collectionName: body.details?.collectionName || `Collection ${collectionResults.length + 1}`,
                    status: 'COMPLETED'
                  };

                  console.log('Adding collection result:', collectionResult);

                  // Add to collection results
                  setCollectionResults(prev => [...prev, collectionResult]);
                  
                  // Increment completed collections counter
                  setCompletedCollections(prev => prev + 1);

                  // Update progress for current collection
                  setProgress(prev => ({
                    ...prev,
                    status: 'COMPLETED',
                    transferred: body.transferred || prev.transferred,
                    currentTotal: body.currentTotal || body.total || prev.currentTotal,
                    originalTotal: body.total || body.currentTotal || prev.originalTotal,
                    durationMs: body.durationMs || 0,
                    speed: body.speed || 0,
                    summaryVisible: true
                  }));

                  addNotification({
                    operationType: 'COMPLETED',
                    changeCount: body.transferred || progress.transferred,
                    details: { 
                      message: `Collection migration completed! Transferred ${body.transferred || progress.transferred} documents` 
                    }
                  });

                  // Reset progress for next collection if there are more
                  const totalCollections = migrationBatch && migrationBatch.length > 0 ? migrationBatch.length : 1;
                  if (completedCollections + 1 < totalCollections) {
                    setTimeout(() => {
                      setProgress({
                        transferred: 0,
                        currentTotal: 0,
                        originalTotal: 0,
                        status: 'In Progress',
                        operationType: 'MIGRATION',
                        changeCount: 0,
                        details: {},
                        durationMs: 0,
                        speed: 0,
                        summaryVisible: false
                      });
                    }, 2000);
                  }
                }
                else {
                  // Regular progress update
                  setProgress(prev => ({
                    ...prev,
                    transferred: body.transferred || prev.transferred,
                    currentTotal: body.currentTotal || body.total || prev.currentTotal,
                    originalTotal: body.total || body.currentTotal || prev.originalTotal,
                    status: body.status || 'In Progress',
                    operationType: body.operationType || 'MIGRATION',
                    changeCount: body.changeCount || 0,
                    details: body.details || {}
                  }));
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
  }, [currentMigrationSession.sessionId]);

  const startMigration = async () => {
    console.log('=== STARTING FRESH MIGRATION FROM ZERO ===');
    
    // ✅ AUTO-RESET before starting new migration
    resetForNewMigration();
    
    setStarting(true);
    setError(null);

    // Generate new session for this migration
    const newSessionId = generateSessionId();
    const newMigrationId = generateMigrationId();
    
    console.log('🆕 Starting new migration session:', newMigrationId);
    console.log('🔑 Session ID:', newSessionId);
    
    setCurrentMigrationSession({
      sessionId: newSessionId,
      migrationId: newMigrationId,
      startTime: new Date()
    });
   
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
            sessionId: newSessionId, // Send session ID to backend
            migrationId: newMigrationId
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
          sessionId: newSessionId, // Send session ID to backend
          migrationId: newMigrationId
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

  // ✅ FIXED: Always show 100% when migration is completed
  const percent = overallSummary.show ? 100 : (progress.originalTotal > 0
    ? Math.min(100, ((progress.transferred / progress.originalTotal) * 100).toFixed(1))
    : 0);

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
  console.log('=== CURRENT MIGRATION STATE ===');
  console.log('Progress:', progress);
  console.log('Collection Results:', collectionResults);
  console.log('Completed Collections:', completedCollections);
  console.log('Overall Summary:', overallSummary);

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
            {/* Migration ID display */}
            {/* {currentMigrationSession.migrationId && (
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px', textAlign: 'center' }}>
                Migration ID: <strong>{currentMigrationSession.migrationId}</strong>
                {migrationBatch.length > 0 && (
                  <span> | Completed: {completedCollections} of {migrationBatch.length} collections</span>
                )}
              </div>
            )} */}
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
                  {/* ✅ FIXED: Show total documents when overall summary is displayed */}
                  {overallSummary.show 
                    ? `${overallSummary.totalDocuments.toLocaleString()} / ${overallSummary.totalDocuments.toLocaleString()} (100%)`
                    : `${progress.transferred.toLocaleString()} / ${progress.originalTotal.toLocaleString()} (${percent}%)`
                  }
                </strong>
              </div>
            </div>

            {/* Show current collection summary */}
            {progress.summaryVisible && progress.status === 'COMPLETED' && !overallSummary.show && (
              <div className="migration-summary">
                <h3>Collection Migration Completed!</h3>
                <div className="summary-stats">
                  <div className="summary-item highlight">
                    <span className="summary-label">Documents Transferred:</span>
                    <span className="summary-value">{progress.transferred.toLocaleString()}</span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Time Taken:</span>
                    <span className="summary-value">
                      {formatDuration(progress.durationMs)}
                    </span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Speed:</span>
                    <span className="summary-value">
                      {Math.floor(progress.speed).toLocaleString()} docs/sec
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ✅ Show OVERALL summary when all collections are done */}
            {overallSummary.show && (
              <div className="migration-summary overall-summary">
                {/* <h3>🎉 All Collections Migration Completed!</h3> */}
                <div className="summary-stats">
                  <div className="summary-item highlight">
                    <span className="summary-label">Total Documents Transferred:</span>
                    <span className="summary-value">{overallSummary.totalDocuments.toLocaleString()}</span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Total Time Taken:</span>
                    <span className="summary-value">
                      {formatDuration(overallSummary.totalTime)}
                    </span>
                  </div>
                  <div className="summary-item highlight">
                    <span className="summary-label">Average Speed:</span>
                    <span className="summary-value">
                      {Math.floor(overallSummary.averageSpeed).toLocaleString()} docs/sec
                    </span>
                  </div>
                  {/* <div className="summary-item">
                    <span className="summary-label">Collections Migrated:</span>
                    <span className="summary-value">{collectionResults.length}</span>
                  </div> */}
                </div>
              </div>
            )}

            {error && (
              <div className="error-message">
                <strong>Error:</strong> {error}
              </div>
            )}
          </div>

          {/* <div className="button-container"> */}
            {/* <button
              className="start-migration-button"
              onClick={startMigration}
              disabled={starting || progress.status === 'In Progress'}
            >
              {starting ? 'Starting Migration...' : 
               progress.status === 'In Progress' ? 'Migration Running...' : 'Start New Migration'}
            </button> */}
          {/* </div> */}

          {/* Show Stop CDC Operations button only after all migrations completed */}
          {overallSummary.show && (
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

          {/* {showCDC && progress.status !== 'CDC_STOPPED' && !showDeltaDashboard && (
            <div className="cdc-container">
              <ChangeDataCapture
                connectionDetails={getCDCConnectionDetails()}
                isActive={progress.status !== 'CDC_STOPPED'}
              />
            </div>
          )} */}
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




