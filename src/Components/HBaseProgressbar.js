// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import SockJS from 'sockjs-client';
// import { Client } from '@stomp/stompjs';

// const WS_CONFIG = {
//   url: 'http://localhost:8080/ws-migration',
//   reconnectDelay: 5000,
//   heartbeatIncoming: 4000,
//   heartbeatOutgoing: 4000,
// };

// const HBaseProgressbar = ({
//   showProgress,
//   migrationStarted,
//   migrationId,
//   namespace,
//   table,
//   bucket,
//   scope,
//   collection,
//   onMigrationEnd,
//   completedTables = [],
//   pendingTables = []
// }) => {
//   const [progressData, setProgressData] = useState({
//     transferred: 0,
//     currentTotal: 0,
//     originalTotal: 0,
//     status: 'NOT_STARTED',
//     speed: 0,
//     durationMs: 0
//   });
//   const [connected, setConnected] = useState(false);
//   const [error, setError] = useState(null);
//   const [currentTableCompleted, setCurrentTableCompleted] = useState(false);
//   const [allTablesCompleted, setAllTablesCompleted] = useState(false);
//   const [showStats, setShowStats] = useState(false);
  
//   // Refs for instant updates and message tracking
//   const progressRef = useRef(progressData);
//   const lastMessageRef = useRef(null);
//   const clientRef = useRef(null);
//   const hasNotifiedCompletion = useRef(false);
//   const currentTableStartTimeRef = useRef(null);
//   const lastUpdateTimeRef = useRef(0);
//   const updateTimeoutRef = useRef(null);
//   const lastTransferredRef = useRef(0);
//   const batchSizeRef = useRef(1000);

//   // CHANGED: Format time as MILLISECONDS only (like backend)
//   const formatDuration = (ms) => {
//     if (!ms || ms === 0) return '0ms';
//     return `${ms}ms`; // Always show milliseconds
//   };

//   // Throttle UI updates
//   const throttleUIUpdate = useCallback((newData) => {
//     const now = Date.now();
    
//     progressRef.current = newData;
//     lastMessageRef.current = newData;
    
//     if (now - lastUpdateTimeRef.current > 300) {
//       setProgressData(newData);
//       lastUpdateTimeRef.current = now;
//     } else {
//       if (!updateTimeoutRef.current) {
//         updateTimeoutRef.current = setTimeout(() => {
//           setProgressData(progressRef.current);
//           updateTimeoutRef.current = null;
//           lastUpdateTimeRef.current = Date.now();
//         }, 300);
//       }
//     }
//   }, []);

//   // UPDATED: Enhanced message parsing to extract exact backend duration
//   const parseProgressMessage = useCallback((message) => {
//     try {
//       console.log('Raw WebSocket message:', message);
      
//       let parsedData;
      
//       // Try to parse as JSON (new backend format)
//       if (typeof message === 'string' && message.trim().startsWith('{')) {
//         try {
//           parsedData = JSON.parse(message);
//         } catch (e) {
//           console.warn('Failed to parse as JSON, trying text format');
//           return parseTextMessage(message);
//         }
//       } else if (typeof message === 'object') {
//         parsedData = message;
//       } else {
//         return parseTextMessage(message);
//       }
      
//       // Extract data from JSON
//       const transferred = parsedData.transferred || parsedData.migratedCount || 0;
//       const total = parsedData.total || parsedData.totalCount || parsedData.currentTotal || 0;
//       const originalTotal = parsedData.originalTotal || total;
      
//       // Extract status
//       let status = 'UNKNOWN';
//       const statusStr = (parsedData.status || '').toUpperCase();
//       if (statusStr.includes('COMPLETED')) status = 'COMPLETED';
//       else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING')) status = 'IN_PROGRESS';
//       else if (statusStr.includes('ERROR')) status = 'ERROR';
//       else if (transferred > 0) status = 'IN_PROGRESS';
//       else status = 'NOT_STARTED';
      
//       // CHANGED: Prioritize backend durationMs over everything else
//       const durationMs = parsedData.durationMs || parsedData.timeTaken || parsedData.timeElapsed || 0;
      
//       // Speed calculation - use backend speed or calculate from duration
//       let speed = parsedData.speed || 0;
//       if (speed === 0 && durationMs > 0 && transferred > 0) {
//         speed = Math.round((transferred * 1000) / durationMs);
//       }
      
//       return {
//         transferred,
//         currentTotal: total,
//         originalTotal,
//         status,
//         speed,
//         durationMs // Always use backend duration in milliseconds
//       };
//     } catch (error) {
//       console.error('Error parsing message:', error);
//       return parseTextMessage(message);
//     }
//   }, []);

//   // UPDATED: Text message parsing to extract duration like backend logs
//   const parseTextMessage = (message) => {
//     if (typeof message !== 'string') return null;
    
//     console.log('Parsing text message:', message);
    
//     // Extract progress: "9630/333300"
//     const progressMatch = message.match(/(\d+)\/(\d+)/);
//     if (!progressMatch) return null;
    
//     let transferred = parseInt(progressMatch[1], 10);
//     const total = parseInt(progressMatch[2], 10);
    
//     // Ensure transferred increments properly
//     if (transferred > lastTransferredRef.current) {
//       transferred = Math.floor(transferred / batchSizeRef.current) * batchSizeRef.current;
//     } else {
//       transferred = lastTransferredRef.current;
//     }
    
//     // CHANGED: Extract duration from backend log format
//     let durationMs = 0;
    
//     // Try multiple patterns to extract duration from backend logs
//     const durationPatterns = [
//       /Duration:\s*(\d+)ms/i,                    // "Duration: 142804ms"
//       /durationMs[=:]\s*(\d+)/i,                 // "durationMs=142804"
//       /timeTaken[=:]\s*(\d+)/i,                  // "timeTaken=142804"
//       /timeElapsed[=:]\s*(\d+)/i,                // "timeElapsed=142804"
//       /duration[=:]\s*(\d+)/i,                   // "duration=142804"
//       /in\s+(\d+)\s*ms/i,                        // "in 142804ms"
//       /took\s+(\d+)\s*ms/i,                      // "took 142804ms"
//       /\((\d+)ms\)/i                             // "(142804ms)"
//     ];
    
//     for (const pattern of durationPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         durationMs = parseInt(match[1], 10);
//         console.log(`Extracted duration: ${durationMs}ms using pattern: ${pattern}`);
//         break;
//       }
//     }
    
//     // Extract speed from multiple patterns
//     let speed = 0;
//     const speedPatterns = [
//       /speed[=:]\s*(\d+)/i,                      // "speed=1167"
//       /Speed:\s*(\d+)/i,                         // "Speed: 1167"
//       /(\d+)\/s/i                                // "1167/s"
//     ];
    
//     for (const pattern of speedPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         speed = parseInt(match[1], 10);
//         console.log(`Extracted speed: ${speed}/s using pattern: ${pattern}`);
//         break;
//       }
//     }
    
//     // If speed not found but duration is available, calculate it
//     if (speed === 0 && durationMs > 0 && transferred > 0) {
//       speed = Math.round((transferred * 1000) / durationMs);
//       console.log(`Calculated speed: ${speed}/s from transferred: ${transferred}, duration: ${durationMs}ms`);
//     }
    
//     // Status detection
//     let status = 'UNKNOWN';
//     if (message.includes('completed') || message.includes('COMPLETED') || transferred >= total) {
//       status = 'COMPLETED';
//     } else if (transferred > 0) {
//       status = 'IN_PROGRESS';
//     } else {
//       status = 'NOT_STARTED';
//     }
    
//     console.log(`Parsed - Transferred: ${transferred}, Total: ${total}, Duration: ${durationMs}ms, Speed: ${speed}/s, Status: ${status}`);
    
//     return {
//       transferred,
//       currentTotal: total,
//       originalTotal: total,
//       status,
//       speed,
//       durationMs
//     };
//   };

//   // Update progress in batches
//   const updateProgressInBatch = useCallback((newData) => {
//     if (newData.transferred > lastTransferredRef.current) {
//       lastTransferredRef.current = newData.transferred;
//     }
    
//     const batchedTransferred = Math.floor(newData.transferred / batchSizeRef.current) * batchSizeRef.current;
    
//     throttleUIUpdate({
//       ...newData,
//       transferred: batchedTransferred
//     });

//     // Update completion status
//     const isTableDone = newData.status === 'COMPLETED' || 
//                        (newData.transferred >= newData.currentTotal && newData.currentTotal > 0);
    
//     setCurrentTableCompleted(isTableDone);
//   }, [throttleUIUpdate]);

//   // Check if ALL tables are completed
//   useEffect(() => {
//     const allDone = currentTableCompleted && pendingTables.length === 0;
//     setAllTablesCompleted(allDone);
    
//     if (currentTableCompleted && table && lastMessageRef.current) {
//       // CHANGED: Use backend durationMs directly (no fallback calculations)
//       const backendDurationMs = lastMessageRef.current.durationMs;
      
//       console.log(`Backend duration: ${backendDurationMs}ms`);
//       console.log(`Backend speed: ${lastMessageRef.current.speed}/s`);
//       console.log(`Backend transferred: ${lastMessageRef.current.transferred}`);
      
//       const finalStats = {
//         table: table,
//         collection: collection,
//         transferred: lastMessageRef.current.transferred,
//         currentTotal: lastMessageRef.current.currentTotal,
//         originalTotal: lastMessageRef.current.originalTotal,
//         speed: lastMessageRef.current.speed,
//         durationMs: backendDurationMs, // Use exact backend value
//         completedAt: new Date().toLocaleTimeString()
//       };
      
//       setShowStats(true);
      
//       if (allDone && !hasNotifiedCompletion.current) {
//         hasNotifiedCompletion.current = true;
//         if (typeof onMigrationEnd === 'function') {
//           onMigrationEnd('COMPLETED', finalStats);
//         }
//       }
//     }
//   }, [currentTableCompleted, pendingTables.length, table, collection, onMigrationEnd]);

//   // WebSocket connection (same as before)
//   useEffect(() => {
//     if (!showProgress || !migrationStarted) {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//         setConnected(false);
//       }
//       if (updateTimeoutRef.current) {
//         clearTimeout(updateTimeoutRef.current);
//         updateTimeoutRef.current = null;
//       }
//       return;
//     }

//     const stompClient = new Client({
//       webSocketFactory: () => new SockJS(WS_CONFIG.url),
//       reconnectDelay: WS_CONFIG.reconnectDelay,
      
//       onConnect: () => {
//         setConnected(true);
//         setError(null);
        
//         stompClient.subscribe('/topic/migration-progress', (message) => {
//           try {
//             const parsedData = parseProgressMessage(message.body);
//             if (parsedData) {
//               updateProgressInBatch(parsedData);
//             }
//           } catch (error) {
//             console.error('Error processing message:', error);
//           }
//         });

//         if (migrationId) {
//           stompClient.publish({
//             destination: '/app/identify',
//             body: JSON.stringify({ 
//               migrationId,
//               table: `${namespace}:${table}`,
//               collection: `${bucket}.${scope}.${collection}`
//             })
//           });
//         }
//       },
      
//       onStompError: (frame) => {
//         setError('Connection error');
//       },
      
//       onWebSocketError: (error) => {
//         setError('WebSocket connection failed');
//       },
      
//       onDisconnect: () => {
//         setConnected(false);
//       }
//     });

//     stompClient.activate();
//     clientRef.current = stompClient;

//     return () => {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//       }
//       if (updateTimeoutRef.current) {
//         clearTimeout(updateTimeoutRef.current);
//         updateTimeoutRef.current = null;
//       }
//     };
//   }, [showProgress, migrationStarted, migrationId, namespace, table, bucket, scope, collection, parseProgressMessage, updateProgressInBatch]);

//   // Reset when migration starts
//   useEffect(() => {
//     if (migrationStarted) {
//       currentTableStartTimeRef.current = Date.now();
//       lastUpdateTimeRef.current = 0;
//       lastTransferredRef.current = 0;
      
//       progressRef.current = {
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       };
//       lastMessageRef.current = null;
      
//       setProgressData({
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       });
//       setCurrentTableCompleted(false);
//       setAllTablesCompleted(false);
//       setShowStats(false);
//       hasNotifiedCompletion.current = false;
//     }
//   }, [migrationStarted]);

//   // Reset when table changes
//   useEffect(() => {
//     if (table && migrationStarted) {
//       currentTableStartTimeRef.current = Date.now();
//       lastTransferredRef.current = 0;
//       setCurrentTableCompleted(false);
//       setShowStats(false);
      
//       progressRef.current = {
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       };
//       setProgressData({
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       });
//     }
//   }, [table, migrationStarted]);

//   // Cleanup
//   useEffect(() => {
//     return () => {
//       if (updateTimeoutRef.current) {
//         clearTimeout(updateTimeoutRef.current);
//       }
//     };
//   }, []);

//   if (!showProgress) {
//     return null;
//   }

//   // Calculate percentage
//   const percent = progressData.originalTotal > 0
//     ? Math.min(100, ((progressData.transferred / progressData.originalTotal) * 100))
//     : 0;

//   const isCurrentTableInProgress = !currentTableCompleted && 
//                                   (progressData.status === 'IN_PROGRESS' || 
//                                    progressData.status === 'ACTIVE' ||
//                                    (progressData.transferred > 0 && progressData.status !== 'COMPLETED'));

//   // CHANGED: Always use durationMs (milliseconds) for display
//   const displayTime = progressData.durationMs;

//   const renderMigrationStatuses = () => {
//     const statusElements = [];

//     completedTables.forEach(completedTable => {
//       statusElements.push(
//         <div key={completedTable} style={styles.completedStatus}>
//           {completedTable} to {collection} migration done✅ 
//         </div>
//       );
//     });

//     if (table) {
//       if (currentTableCompleted) {
//         statusElements.push(
//           <div key={table} style={styles.completedStatus}>
//             {table} to {collection} migration done✅ 
//           </div>
//         );
//       } else if (isCurrentTableInProgress) {
//         statusElements.push(
//           <div key={table} style={styles.inProgressStatus}>
//             {table} to {collection} migration in progress... ⏳
//             {displayTime > 0 && ` (${formatDuration(displayTime)})`}
//           </div>
//         );
//       }
//     }

//     return statusElements;
//   };

//   return (
//     <div style={styles.container}>
//       {error && (
//         <div style={styles.errorContainer}>
//           <span style={styles.errorText}>⚠️ {error}</span>
//         </div>
//       )}

//       <div style={styles.heading}>
//         Migration Progress {connected ? '🔵' : '🔴'}
//       </div>
     
//       <div style={styles.statusContainer}>
//         {renderMigrationStatuses()}
//       </div>

//       {isCurrentTableInProgress && (
//         <div style={styles.progressSection}>
//           <div style={styles.progressBarContainer}>
//             <div
//               style={{
//                 ...styles.progressBarFill,
//                 width: `${percent}%`,
//                 backgroundColor: '#4CAF50'
//               }}
//             >
//               {Math.round(percent)}%
//             </div>
//           </div>
         
//           <div style={styles.progressInfo}>
//             <strong>
//               {progressData.transferred.toLocaleString()} / {progressData.currentTotal.toLocaleString()} ({Math.round(percent)}%)
//             </strong>
//             <div style={styles.timeInfo}>
//               Time: {formatDuration(displayTime)} | Speed: {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
//             </div>
//           </div>
//         </div>
//       )}

//       {showStats && currentTableCompleted && (
//         <div style={styles.progressStats}>
//           <div style={styles.sectionHeading}>
//             Migration Complete - {table}
//           </div>
//           <div style={styles.statsGrid}>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Documents Transferred:</div>
//               <div style={styles.statNumber}>
//                 {progressData.transferred.toLocaleString()}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Time Taken:</div>
//               <div style={styles.statNumber}>
//                 {formatDuration(displayTime)} {/* This will show "142804ms" */}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Speed:</div>
//               <div style={styles.statNumber}>
//                 {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {!connected && !allTablesCompleted && migrationStarted && (
//         <div style={styles.connectionStatus}>
//           🔄 Connecting to progress updates...
//         </div>
//       )}
//     </div>
//   );
// };

// const styles = {
//   container: {
//     marginTop: '30px',
//     padding: '20px',
//     fontFamily: 'Arial, sans-serif',
//     width: '1200px',
//     marginLeft: 'auto',
//     marginRight: 'auto',
//     border: '1px solid #ddd',
//     borderRadius: '8px',
//     backgroundColor: '#fafafa',
//     boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   errorContainer: {
//     backgroundColor: '#ffebee',
//     border: '1px solid #f44336',
//     borderRadius: '4px',
//     padding: '10px',
//     marginBottom: '15px',
//     color: '#c62828'
//   },
//   errorText: {
//     fontWeight: 'bold'
//   },
//   heading: {
//     fontSize: '24px',
//     fontWeight: 'bold',
//     color: '#333',
//     marginBottom: '20px'
//   },
//   statusContainer: {
//     marginBottom: '20px',
//     textAlign: 'center'
//   },
//   completedStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#2E7D32',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   inProgressStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#000000',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   progressSection: {
//     marginBottom: '25px'
//   },
//   progressBarContainer: {
//     width: '100%',
//     backgroundColor: '#e0e0e0',
//     borderRadius: '10px',
//     marginBottom: '10px',
//     height: '35px',
//     overflow: 'hidden'
//   },
//   progressBarFill: {
//     height: '100%',
//     borderRadius: '10px',
//     transition: 'width 0.3s ease',
//     display: 'flex',
//     alignItems: 'center',
//     justifyContent: 'center',
//     color: 'white',
//     fontWeight: 'bold',
//     fontSize: '14px',
//     minWidth: '60px'
//   },
//   progressInfo: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'monospace',
//     textAlign: 'center'
//   },
//   timeInfo: {
//     fontSize: '14px',
//     color: '#666',
//     marginTop: '5px',
//     fontFamily: 'monospace'
//   },
//   progressStats: {
//     marginTop: '20px',
//     padding: '20px',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '8px',
//     border: '2px solid #4CAF50'
//   },
//   sectionHeading: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     marginBottom: '15px',
//     textAlign: 'center'
//   },
//   statsGrid: {
//     display: 'grid',
//     gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
//     gap: '15px'
//   },
//   statCard: {
//     padding: '15px',
//     borderRadius: '6px',
//     backgroundColor: 'white',
//     boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   statLabel: {
//     fontSize: '14px',
//     color: '#666',
//     marginBottom: '5px',
//     fontWeight: 'bold'
//   },
//   statNumber: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'monospace' // Monospace for better number alignment
//   },
//   connectionStatus: {
//     marginTop: '10px',
//     color: '#666',
//     fontSize: '14px'
//   }
// };

// export default HBaseProgressbar;


// this code is fine with multiple tables names displaying 
// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import SockJS from 'sockjs-client';
// import { Client } from '@stomp/stompjs';

// const WS_CONFIG = {
//   url: 'http://localhost:8080/ws-migration',
//   reconnectDelay: 5000,
//   heartbeatIncoming: 4000,
//   heartbeatOutgoing: 4000,
// };

// const HBaseProgressbar = ({
//   showProgress,
//   migrationStarted,
//   migrationId,
//   namespace,
//   table,
//   bucket,
//   scope,
//   collection,
//   onMigrationEnd,
//   completedTables = [],
//   pendingTables = []
// }) => {
//   const [progressData, setProgressData] = useState({
//     transferred: 0,
//     currentTotal: 0,
//     originalTotal: 0,
//     status: 'NOT_STARTED',
//     speed: 0,
//     durationMs: 0
//   });
//   const [connected, setConnected] = useState(false);
//   const [error, setError] = useState(null);
//   const [currentTableCompleted, setCurrentTableCompleted] = useState(false);
//   const [allTablesCompleted, setAllTablesCompleted] = useState(false);
//   const [showStats, setShowStats] = useState(false);
//   const [currentStatusMessage, setCurrentStatusMessage] = useState('');
  
//   // Refs for instant updates and message tracking
//   const progressRef = useRef(progressData);
//   const lastMessageRef = useRef(null);
//   const clientRef = useRef(null);
//   const hasNotifiedCompletion = useRef(false);
//   const currentTableStartTimeRef = useRef(null);
//   const lastUpdateTimeRef = useRef(0);
//   const updateTimeoutRef = useRef(null);
//   const lastTransferredRef = useRef(0);
//   const isUpdatingRef = useRef(false);
//   const hasShownStartingMessage = useRef(false);
//   const hasShownInProgressMessage = useRef(false);

//   // Format time as MILLISECONDS only
//   const formatDuration = (ms) => {
//     if (!ms || ms === 0) return '0ms';
//     return `${ms}ms`;
//   };

//   // Update status message based on current state
//   const updateStatusMessage = useCallback((status, transferred, total) => {
//     if (!table) return;

//     const isTableDone = status === 'COMPLETED' || (transferred >= total && total > 0);
//     const isInProgress = status === 'IN_PROGRESS' || (transferred > 0 && transferred < total);
//     const isStarting = status === 'NOT_STARTED' && transferred === 0;

//     if (isTableDone) {
//       setCurrentStatusMessage(`${table} to ${collection} migration done✅`);
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
//     } else if (isInProgress && !hasShownInProgressMessage.current) {
//       setCurrentStatusMessage(`${table} to ${collection} migration in progress... ⏳`);
//       hasShownInProgressMessage.current = true;
//     } else if (isStarting && !hasShownStartingMessage.current && migrationStarted) {
//       setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
//       hasShownStartingMessage.current = true;
//     }
//   }, [table, collection, migrationStarted]);

//   // Stable UI update without blinking
//   const stableUIUpdate = useCallback((newData) => {
//     if (isUpdatingRef.current) return;
    
//     isUpdatingRef.current = true;
    
//     progressRef.current = newData;
//     lastMessageRef.current = newData;
    
//     setProgressData(newData);
    
//     // Update status message
//     updateStatusMessage(newData.status, newData.transferred, newData.currentTotal);
    
//     lastUpdateTimeRef.current = Date.now();
    
//     // Small delay to prevent rapid updates
//     setTimeout(() => {
//       isUpdatingRef.current = false;
//     }, 100);
//   }, [updateStatusMessage]);

//   // Enhanced message parsing
//   const parseProgressMessage = useCallback((message) => {
//     try {
//       console.log('Raw WebSocket message:', message);
      
//       let parsedData;
      
//       if (typeof message === 'string' && message.trim().startsWith('{')) {
//         try {
//           parsedData = JSON.parse(message);
//         } catch (e) {
//           return parseTextMessage(message);
//         }
//       } else if (typeof message === 'object') {
//         parsedData = message;
//       } else {
//         return parseTextMessage(message);
//       }
      
//       const transferred = parsedData.transferred || parsedData.migratedCount || parsedData.processed || 0;
//       const total = parsedData.total || parsedData.totalCount || parsedData.currentTotal || parsedData.expected || 0;
//       const originalTotal = parsedData.originalTotal || total;
      
//       let status = 'UNKNOWN';
//       const statusStr = (parsedData.status || '').toUpperCase();
      
//       if (statusStr.includes('COMPLETED') || statusStr.includes('FINISHED') || statusStr.includes('DONE')) {
//         status = 'COMPLETED';
//       } else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING') || statusStr.includes('PROCESSING')) {
//         status = 'IN_PROGRESS';
//       } else if (statusStr.includes('ERROR') || statusStr.includes('FAILED')) {
//         status = 'ERROR';
//       } else if (transferred > 0 && transferred < total) {
//         status = 'IN_PROGRESS';
//       } else if (transferred >= total && total > 0) {
//         status = 'COMPLETED';
//       } else {
//         status = 'NOT_STARTED';
//       }
      
//       const durationMs = parsedData.durationMs || parsedData.timeTaken || parsedData.timeElapsed || 0;
      
//       let speed = parsedData.speed || parsedData.rate || 0;
//       if (speed === 0 && durationMs > 0 && transferred > 0) {
//         speed = Math.round((transferred * 1000) / durationMs);
//       }
      
//       return {
//         transferred,
//         currentTotal: total,
//         originalTotal,
//         status,
//         speed,
//         durationMs
//       };
//     } catch (error) {
//       console.error('Error parsing message:', error);
//       return parseTextMessage(message);
//     }
//   }, []);

//   // Text message parsing
//   const parseTextMessage = (message) => {
//     if (typeof message !== 'string') return null;
    
//     let transferred = 0;
//     let total = 0;
    
//     const progressPatterns = [
//       /(\d+)\/(\d+)/,
//       /progress[:\s]*(\d+)\s*\/\s*(\d+)/i,
//       /transferred[:\s]*(\d+)\s*of\s*(\d+)/i,
//       /migrated[:\s]*(\d+)\s*\/\s*(\d+)/i,
//     ];
    
//     for (const pattern of progressPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         transferred = parseInt(match[1], 10);
//         total = parseInt(match[2], 10);
//         break;
//       }
//     }
    
//     if (transferred === 0 && total === 0) {
//       const numbers = message.match(/\d+/g);
//       if (numbers && numbers.length >= 2) {
//         transferred = parseInt(numbers[0], 10);
//         total = parseInt(numbers[1], 10);
//       }
//     }
    
//     let durationMs = 0;
//     const durationPatterns = [
//       /Duration:\s*(\d+)ms/i,
//       /durationMs[=:]\s*(\d+)/i,
//       /timeTaken[=:]\s*(\d+)/i,
//       /timeElapsed[=:]\s*(\d+)/i,
//     ];
    
//     for (const pattern of durationPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         durationMs = parseInt(match[1], 10);
//         break;
//       }
//     }
    
//     let speed = 0;
//     const speedPatterns = [
//       /speed[=:]\s*(\d+)/i,
//       /Speed:\s*(\d+)/i,
//       /(\d+)\/s/i,
//       /rate[=:]\s*(\d+)/i
//     ];
    
//     for (const pattern of speedPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         speed = parseInt(match[1], 10);
//         break;
//       }
//     }
    
//     if (speed === 0 && durationMs > 0 && transferred > 0) {
//       speed = Math.round((transferred * 1000) / durationMs);
//     }
    
//     let status = 'UNKNOWN';
//     const lowerMessage = message.toLowerCase();
    
//     if (lowerMessage.includes('completed') || lowerMessage.includes('finished') || lowerMessage.includes('done') || (transferred >= total && total > 0)) {
//       status = 'COMPLETED';
//     } else if (lowerMessage.includes('error') || lowerMessage.includes('failed')) {
//       status = 'ERROR';
//     } else if (transferred > 0 || lowerMessage.includes('progress') || lowerMessage.includes('processing') || lowerMessage.includes('active')) {
//       status = 'IN_PROGRESS';
//     } else {
//       status = 'NOT_STARTED';
//     }
    
//     return {
//       transferred,
//       currentTotal: total,
//       originalTotal: total,
//       status,
//       speed,
//       durationMs
//     };
//   };

//   // Stable progress update
//   const updateProgress = useCallback((newData) => {
//     // Always update the references
//     if (newData.transferred > lastTransferredRef.current) {
//       lastTransferredRef.current = newData.transferred;
//     }

//     const isTableDone = newData.status === 'COMPLETED' || 
//                        (newData.transferred >= newData.currentTotal && newData.currentTotal > 0);
    
//     // Use actual values, no batching
//     const displayData = {
//       ...newData,
//       transferred: newData.transferred
//     };

//     stableUIUpdate(displayData);
    
//     if (isTableDone && !currentTableCompleted) {
//       setCurrentTableCompleted(true);
//       setShowStats(true);

//       // Force 100% display when completed
//       stableUIUpdate({
//         ...newData,
//         transferred: newData.currentTotal,
//         status: 'COMPLETED'
//       });
//     } else if (!isTableDone && currentTableCompleted) {
//       setCurrentTableCompleted(false);
//     }
//   }, [stableUIUpdate, currentTableCompleted]);

//   // Check if ALL tables are completed
//   useEffect(() => {
//     const allDone = currentTableCompleted && pendingTables.length === 0;
//     setAllTablesCompleted(allDone);
    
//     if (currentTableCompleted && table && lastMessageRef.current && !hasNotifiedCompletion.current) {
//       const finalStats = {
//         table: table,
//         collection: collection,
//         transferred: lastMessageRef.current.transferred,
//         currentTotal: lastMessageRef.current.currentTotal,
//         originalTotal: lastMessageRef.current.originalTotal,
//         speed: lastMessageRef.current.speed,
//         durationMs: lastMessageRef.current.durationMs,
//         completedAt: new Date().toLocaleTimeString()
//       };
      
//       if (allDone) {
//         hasNotifiedCompletion.current = true;
//         if (typeof onMigrationEnd === 'function') {
//           onMigrationEnd('COMPLETED', finalStats);
//         }
//       }
//     }
//   }, [currentTableCompleted, pendingTables.length, table, collection, onMigrationEnd]);

//   // WebSocket connection
//   useEffect(() => {
//     if (!showProgress || !migrationStarted) {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//         setConnected(false);
//       }
//       if (updateTimeoutRef.current) {
//         clearTimeout(updateTimeoutRef.current);
//         updateTimeoutRef.current = null;
//       }
//       return;
//     }

//     // Prevent multiple connections
//     if (clientRef.current && clientRef.current.connected) {
//       return;
//     }

//     const stompClient = new Client({
//       webSocketFactory: () => new SockJS(WS_CONFIG.url),
//       reconnectDelay: WS_CONFIG.reconnectDelay,
      
//       onConnect: () => {
//         console.log('WebSocket connected for migration:', { migrationId, table });
//         setConnected(true);
//         setError(null);
        
//         stompClient.subscribe('/topic/migration-progress', (message) => {
//           try {
//             const parsedData = parseProgressMessage(message.body);
//             if (parsedData) {
//               updateProgress(parsedData);
//             }
//           } catch (error) {
//             console.error('Error processing message:', error);
//           }
//         });

//         if (migrationId) {
//           stompClient.publish({
//             destination: '/app/identify',
//             body: JSON.stringify({ 
//               migrationId,
//               table: table ? `${namespace}:${table}` : 'unknown',
//               collection: `${bucket}.${scope}.${collection}`
//             })
//           });
//         }
//       },
      
//       onStompError: (frame) => {
//         console.error('STOMP error:', frame);
//         setError('Connection error: ' + frame.headers?.message);
//       },
      
//       onWebSocketError: (error) => {
//         console.error('WebSocket error:', error);
//         setError('WebSocket connection failed');
//       },
      
//       onDisconnect: () => {
//         console.log('WebSocket disconnected');
//         setConnected(false);
//       }
//     });

//     stompClient.activate();
//     clientRef.current = stompClient;

//     return () => {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//       }
//     };
//   }, [showProgress, migrationStarted, migrationId, namespace, table, bucket, scope, collection, parseProgressMessage, updateProgress]);

//   // Reset when migration starts
//   useEffect(() => {
//     if (migrationStarted) {
//       console.log('Migration started, resetting progress');
//       currentTableStartTimeRef.current = Date.now();
//       lastUpdateTimeRef.current = 0;
//       lastTransferredRef.current = 0;
//       isUpdatingRef.current = false;
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
      
//       const resetData = {
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       };
      
//       progressRef.current = resetData;
//       lastMessageRef.current = null;
      
//       setProgressData(resetData);
//       setCurrentTableCompleted(false);
//       setAllTablesCompleted(false);
//       setShowStats(false);
//       setCurrentStatusMessage('');
//       hasNotifiedCompletion.current = false;
//     }
//   }, [migrationStarted]);

//   // Reset when table changes
//   useEffect(() => {
//     if (table && migrationStarted) {
//       console.log('Table changed to:', table);
//       currentTableStartTimeRef.current = Date.now();
//       lastTransferredRef.current = 0;
//       isUpdatingRef.current = false;
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
      
//       const resetData = {
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       };
      
//       progressRef.current = resetData;
      
//       setProgressData(resetData);
//       setCurrentTableCompleted(false);
//       setShowStats(false);
//       setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
//     }
//   }, [table, collection, migrationStarted]);

//   if (!showProgress) {
//     return null;
//   }

//   // Calculate percentage using actual values
//   const actualTransferred = lastMessageRef.current?.transferred || progressData.transferred;
//   const actualTotal = lastMessageRef.current?.currentTotal || progressData.currentTotal;
  
//   const percent = actualTotal > 0
//     ? Math.min(100, ((actualTransferred / actualTotal) * 100))
//     : (actualTransferred > 0 ? 100 : 0);

//   const isCurrentTableInProgress = !currentTableCompleted && 
//                                   (progressData.status === 'IN_PROGRESS' || 
//                                    progressData.status === 'ACTIVE' ||
//                                    (actualTransferred > 0 && progressData.status !== 'COMPLETED'));

//   const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

//   // Use actual values for display
//   const displayTransferred = currentTableCompleted ? actualTotal : actualTransferred;
//   const displayTotal = currentTableCompleted ? actualTotal : actualTotal;

//   // Render migration statuses
//   const renderMigrationStatuses = () => {
//     const statusElements = [];

//     // Show completed tables
//     completedTables.forEach(completedTable => {
//       statusElements.push(
//         <div key={completedTable} style={styles.completedStatus}>
//           {completedTable} to {collection} migration done✅ 
//         </div>
//       );
//     });

//     // Show current table status
//     if (currentStatusMessage) {
//       let statusStyle = styles.waitingStatus;
      
//       if (currentStatusMessage.includes('done✅')) {
//         statusStyle = styles.completedStatus;
//       } else if (currentStatusMessage.includes('in progress... ⏳')) {
//         statusStyle = styles.inProgressStatus;
//       }
      
//       statusElements.push(
//         <div key={table || 'current'} style={statusStyle}>
//           {currentStatusMessage}
//           {currentStatusMessage.includes('in progress... ⏳') && displayTime > 0 && (
//             <div style={styles.statusDetails}>
//               Time: {formatDuration(displayTime)} | Speed: {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : 'Calculating...'}
//             </div>
//           )}
//         </div>
//       );
//     }

//     return statusElements;
//   };

//   return (
//     <div style={styles.container}>
//       {error && (
//         <div style={styles.errorContainer}>
//           <span style={styles.errorText}>⚠️ {error}</span>
//         </div>
//       )}

//       <div style={styles.heading}>
//         Migration Progress
//         {table && <div style={styles.subHeading}>Current Table: {table}</div>}
//         {/* {pendingTables.length > 0 && (
//           <div style={styles.pendingCount}>
//             Pending Tables: {pendingTables.length}
//           </div>
//         )} */}

//       {pendingTables.length > 0 && pendingTables.map((tableName) => (
//   <div key={tableName} style={styles.inProgressStatus}>
//     {tableName} to {collection} migration in progress... ⏳
//   </div>
// ))}


// {/* for one table */}
//         {/* {pendingTables.length === 1 ? (
//   <div style={styles.pendingCount}>
//     {pendingTables[0]} to {collection} migration in progress... ⏳
//   </div>
// ) : pendingTables.length > 1 ? (
//   <div style={styles.pendingCount}>
//     Pending Tables: {pendingTables.length}
//   </div>
// ) : null} */}
//       </div>
     
//       <div style={styles.statusContainer}>
//         {renderMigrationStatuses()}
//       </div>

//       {(isCurrentTableInProgress || progressData.transferred > 0) && (
//         <div style={styles.progressSection}>
//           <div style={styles.progressBarContainer}>
//             <div
//               style={{
//                 ...styles.progressBarFill,
//                 width: `${percent}%`,
//                 backgroundColor: currentTableCompleted ? '#4CAF50' : '#4CAF50'
//               }}
//             >
//               {Math.round(percent)}%
//             </div>
//           </div>
         
//           <div style={styles.progressInfo}>
//             <strong>
//               {displayTransferred.toLocaleString()} / {displayTotal.toLocaleString()} ({Math.round(percent)}%)
//             </strong>
//           </div>
//         </div>
//       )}

//       {/* Show stats when table is completed */}
//       {(currentTableCompleted || showStats) && (
//         <div style={styles.progressStats}>
//           <div style={styles.sectionHeading}>
//             Migration Complete - {table}
//           </div>
//           <div style={styles.statsGrid}>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Documents:</div>
//               <div style={styles.statNumber}>
//                 {actualTransferred.toLocaleString()}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Time Taken:</div>
//               <div style={styles.statNumber}>
//                 {formatDuration(displayTime)}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>Speed:</div>
//               <div style={styles.statNumber}>
//                 {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {!connected && !allTablesCompleted && migrationStarted && (
//         <div style={styles.connectionStatus}>
//           🔄 Connecting to progress updates...
//         </div>
//       )}
//     </div>
//   );
// };

// const styles = {
//   container: {
//     marginTop: '30px',
//     padding: '20px',
//     fontFamily: 'Arial, sans-serif',
//     width: '1200px',
//     marginLeft: 'auto',
//     marginRight: 'auto',
//     border: '1px solid #ddd',
//     borderRadius: '8px',
//     backgroundColor: '#fafafa',
//     boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   errorContainer: {
//     backgroundColor: '#ffebee',
//     border: '1px solid #f44336',
//     borderRadius: '4px',
//     padding: '10px',
//     marginBottom: '15px',
//     color: '#c62828'
//   },
//   errorText: {
//     fontWeight: 'bold'
//   },
//   heading: {
//     fontSize: '24px',
//     fontWeight: 'bold',
//     color: '#333',
//     marginBottom: '10px'
//   },
//   subHeading: {
//     fontSize: '16px',
//     color: '#666',
//     marginTop: '5px'
//   },
//   pendingCount: {
//     fontSize: '14px',
//     color: '#000000',
//     marginTop: '5px',
//     fontStyle: 'italic'
//   },
//   statusContainer: {
//     marginBottom: '20px',
//     textAlign: 'center'
//   },
//   completedStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#2E7D32',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   inProgressStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#000000',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   waitingStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#FF9800',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   statusDetails: {
//     fontSize: '14px',
//     color: '#666',
//     marginTop: '5px',
//     fontFamily: 'monospace'
//   },
//   progressSection: {
//     marginBottom: '25px'
//   },
//   progressBarContainer: {
//     width: '100%',
//     backgroundColor: '#e0e0e0',
//     borderRadius: '10px',
//     marginBottom: '10px',
//     height: '35px',
//     overflow: 'hidden'
//   },
//   progressBarFill: {
//     height: '100%',
//     borderRadius: '10px',
//     transition: 'width 0.3s ease',
//     display: 'flex',
//     alignItems: 'center',
//     justifyContent: 'center',
//     color: 'white',
//     fontWeight: 'bold',
//     fontSize: '14px',
//     minWidth: '60px'
//   },
//   progressInfo: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'monospace',
//     textAlign: 'center'
//   },
//   progressStats: {
//     marginTop: '20px',
//     padding: '20px',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '8px',
//     border: '2px solid #4CAF50'
//   },
//   sectionHeading: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     marginBottom: '15px',
//     textAlign: 'center'
//   },
//   statsGrid: {
//     display: 'grid',
//     gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
//     gap: '15px'
//   },
//   statCard: {
//     padding: '15px',
//     borderRadius: '6px',
//     backgroundColor: 'white',
//     boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   statLabel: {
//     fontSize: '14px',
//     color: '#666',
//     marginBottom: '5px',
//     fontWeight: 'bold'
//   },
//   statNumber: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'monospace'
//   },
//   connectionStatus: {
//     marginTop: '10px',
//     color: '#666',
//     fontSize: '14px'
//   }
// };

// export default HBaseProgressbar;





// latest UI 




// last updated code  
import React, { useState, useEffect, useRef, useCallback } from 'react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';

const WS_CONFIG = {
  url: 'http://localhost:8080/ws-migration',
  reconnectDelay: 5000,
  heartbeatIncoming: 4000,
  heartbeatOutgoing: 4000,
};

const HBaseProgressbar = ({
  showProgress,
  migrationStarted,
  migrationId,
  namespace,
  table,
  bucket,
  scope,
  collection,
  onMigrationEnd,
  completedTables = [],
  pendingTables = []
}) => {
  const [progressData, setProgressData] = useState({
    transferred: 0,
    currentTotal: 0,
    originalTotal: 0,
    status: 'NOT_STARTED',
    speed: 0,
    durationMs: 0
  });
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);
  const [currentTableCompleted, setCurrentTableCompleted] = useState(false);
  const [allTablesCompleted, setAllTablesCompleted] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [currentStatusMessage, setCurrentStatusMessage] = useState('');
  
  // Refs for instant updates and message tracking
  const progressRef = useRef(progressData);
  const lastMessageRef = useRef(null);
  const clientRef = useRef(null);
  const hasNotifiedCompletion = useRef(false);
  const currentTableStartTimeRef = useRef(null);
  const lastUpdateTimeRef = useRef(0);
  const updateTimeoutRef = useRef(null);
  const lastTransferredRef = useRef(0);
  const isUpdatingRef = useRef(false);
  const hasShownStartingMessage = useRef(false);
  const hasShownInProgressMessage = useRef(false);
  const migrationSessionRef = useRef(null);

  // Format time as MILLISECONDS only
  const formatDuration = (ms) => {
    if (!ms || ms === 0) return '0ms';
    return `${ms}ms`;
  };

  // Safe number conversion
  const safeNumber = useCallback((val) => {
    if (val === null || val === undefined) return 0;
    if (typeof val === 'string') {
      // Remove commas from numbers like "1,98,000"
      const noComma = val.replace(/,/g, '');
      const parsed = parseInt(noComma, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    if (typeof val === 'number') {
      return val;
    }
    return 0;
  }, []);

  // Update status message based on current state
  const updateStatusMessage = useCallback((status, transferred, total) => {
    if (!table) return;

    const isTableDone = status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS';
    const isInProgress = status === 'IN_PROGRESS' || (transferred > 0 && transferred < total);
    const isStarting = status === 'NOT_STARTED' && transferred === 0;

    if (isTableDone) {
      setCurrentStatusMessage(`${table} to ${collection} migration done✅`);
      hasShownStartingMessage.current = false;
      hasShownInProgressMessage.current = false;
    } else if (isInProgress && !hasShownInProgressMessage.current) {
      setCurrentStatusMessage(`${table} to ${collection} migration in progress... ⏳`);
      hasShownInProgressMessage.current = true;
    } else if (isStarting && !hasShownStartingMessage.current && migrationStarted) {
      setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
      hasShownStartingMessage.current = true;
    }
  }, [table, collection, migrationStarted]);

  // Stable UI update without blinking
  const stableUIUpdate = useCallback((newData) => {
    if (isUpdatingRef.current) return;
    
    isUpdatingRef.current = true;
    
    progressRef.current = newData;
    lastMessageRef.current = newData;
    
    setProgressData(newData);
    
    // Update status message
    updateStatusMessage(newData.status, newData.transferred, newData.currentTotal);
    
    lastUpdateTimeRef.current = Date.now();
    
    // Small delay to prevent rapid updates
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, [updateStatusMessage]);

  // Enhanced message parsing with safe number conversion
  const parseProgressMessage = useCallback((message) => {
    try {
      console.log('Raw WebSocket message:', message);
      
      let parsedData;
      
      if (typeof message === 'string' && message.trim().startsWith('{')) {
        try {
          parsedData = JSON.parse(message);
        } catch (e) {
          return parseTextMessage(message);
        }
      } else if (typeof message === 'object') {
        parsedData = message;
      } else {
        return parseTextMessage(message);
      }
      
      // Use safeNumber to handle comma-separated numbers
      const transferred = safeNumber(parsedData.transferred || parsedData.migratedCount || parsedData.processed || 0);
      const total = safeNumber(parsedData.total || parsedData.totalCount || parsedData.currentTotal || parsedData.expected || 0);
      const originalTotal = safeNumber(parsedData.originalTotal || total);
      
      let status = 'UNKNOWN';
      const statusStr = (parsedData.status || '').toUpperCase();
      
      if (statusStr.includes('COMPLETED') || statusStr.includes('FINISHED') || statusStr.includes('DONE')) {
        status = 'COMPLETED';
      } else if (statusStr.includes('COMPLETED_WITH_ERRORS')) {
        status = 'COMPLETED_WITH_ERRORS';
      } else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING') || statusStr.includes('PROCESSING')) {
        status = 'IN_PROGRESS';
      } else if (statusStr.includes('ERROR') || statusStr.includes('FAILED')) {
        status = 'ERROR';
      } else if (transferred > 0 && transferred < total) {
        status = 'IN_PROGRESS';
      } else if (transferred >= total && total > 0) {
        status = 'COMPLETED';
      } else {
        status = 'NOT_STARTED';
      }
      
      const durationMs = safeNumber(parsedData.durationMs || parsedData.timeTaken || parsedData.timeElapsed || 0);
      
      let speed = safeNumber(parsedData.speed || parsedData.rate || 0);
      if (speed === 0 && durationMs > 0 && transferred > 0) {
        speed = Math.round((transferred * 1000) / durationMs);
      }
      
      return {
        transferred,
        currentTotal: total,
        originalTotal,
        status,
        speed,
        durationMs
      };
    } catch (error) {
      console.error('Error parsing message:', error);
      return parseTextMessage(message);
    }
  }, [safeNumber]);

  // Text message parsing with safe number conversion
  const parseTextMessage = useCallback((message) => {
    if (typeof message !== 'string') return null;
    
    let transferred = 0;
    let total = 0;
    
    const progressPatterns = [
      /(\d+)\/(\d+)/,
      /progress[:\s]*(\d+)\s*\/\s*(\d+)/i,
      /transferred[:\s]*(\d+)\s*of\s*(\d+)/i,
      /migrated[:\s]*(\d+)\s*\/\s*(\d+)/i,
    ];
    
    for (const pattern of progressPatterns) {
      const match = message.match(pattern);
      if (match) {
        transferred = safeNumber(match[1]);
        total = safeNumber(match[2]);
        break;
      }
    }
    
    if (transferred === 0 && total === 0) {
      const numbers = message.match(/\d+/g);
      if (numbers && numbers.length >= 2) {
        transferred = safeNumber(numbers[0]);
        total = safeNumber(numbers[1]);
      }
    }
    
    let durationMs = 0;
    const durationPatterns = [
      /Duration:\s*(\d+)ms/i,
      /durationMs[=:]\s*(\d+)/i,
      /timeTaken[=:]\s*(\d+)/i,
      /timeElapsed[=:]\s*(\d+)/i,
    ];
    
    for (const pattern of durationPatterns) {
      const match = message.match(pattern);
      if (match) {
        durationMs = safeNumber(match[1]);
        break;
      }
    }
    
    let speed = 0;
    const speedPatterns = [
      /speed[=:]\s*(\d+)/i,
      /Speed:\s*(\d+)/i,
      /(\d+)\/s/i,
      /rate[=:]\s*(\d+)/i
    ];
    
    for (const pattern of speedPatterns) {
      const match = message.match(pattern);
      if (match) {
        speed = safeNumber(match[1]);
        break;
      }
    }
    
    if (speed === 0 && durationMs > 0 && transferred > 0) {
      speed = Math.round((transferred * 1000) / durationMs);
    }
    
    let status = 'UNKNOWN';
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('completed') || lowerMessage.includes('finished') || lowerMessage.includes('done') || (transferred >= total && total > 0)) {
      status = 'COMPLETED';
    } else if (lowerMessage.includes('error') || lowerMessage.includes('failed')) {
      status = 'ERROR';
    } else if (transferred > 0 || lowerMessage.includes('progress') || lowerMessage.includes('processing') || lowerMessage.includes('active')) {
      status = 'IN_PROGRESS';
    } else {
      status = 'NOT_STARTED';
    }
    
    return {
      transferred,
      currentTotal: total,
      originalTotal: total,
      status,
      speed,
      durationMs
    };
  }, [safeNumber]);

  // Stable progress update with FORCED completion detection
  const updateProgress = useCallback((newData) => {
    // Skip if this is from a previous migration session
    if (migrationSessionRef.current !== migrationId) {
      console.log('Ignoring message from previous migration session');
      return;
    }

    // Always update the references
    if (newData.transferred > lastTransferredRef.current) {
      lastTransferredRef.current = newData.transferred;
    }

    // STRONG completion detection
    const isTableDone = 
      newData.status === 'COMPLETED' || 
      newData.status === 'COMPLETED_WITH_ERRORS' ||
      (newData.currentTotal > 0 && newData.transferred >= newData.currentTotal);

    console.log('Progress update:', {
      transferred: newData.transferred,
      total: newData.currentTotal,
      status: newData.status,
      isTableDone: isTableDone
    });

    // If table is done, FORCE the completion values
    if (isTableDone && !currentTableCompleted) {
      console.log('🔄 FORCING COMPLETION STATE');
      
      const completedData = {
        ...newData,
        transferred: newData.currentTotal, // FORCE transferred to equal total
        status: newData.status === 'COMPLETED_WITH_ERRORS' ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
      };

      stableUIUpdate(completedData);
      setCurrentTableCompleted(true);
      setShowStats(true);
      
    } else if (!isTableDone) {
      // Normal progress update
      stableUIUpdate(newData);
      
      if (currentTableCompleted) {
        setCurrentTableCompleted(false);
        setShowStats(false);
      }
    }
  }, [stableUIUpdate, currentTableCompleted, migrationId]);

  // Check if ALL tables are completed
  useEffect(() => {
    const allDone = currentTableCompleted && pendingTables.length === 0;
    setAllTablesCompleted(allDone);
    
    if (currentTableCompleted && table && lastMessageRef.current && !hasNotifiedCompletion.current) {
      const finalStats = {
        table: table,
        collection: collection,
        transferred: lastMessageRef.current.currentTotal, // Use total as transferred when completed
        currentTotal: lastMessageRef.current.currentTotal,
        originalTotal: lastMessageRef.current.originalTotal,
        speed: lastMessageRef.current.speed,
        durationMs: lastMessageRef.current.durationMs,
        completedAt: new Date().toLocaleTimeString()
      };
      
      console.log('Migration completion detected, calling onMigrationEnd:', finalStats);
      
      if (allDone) {
        hasNotifiedCompletion.current = true;
        if (typeof onMigrationEnd === 'function') {
          onMigrationEnd('COMPLETED', finalStats);
        }
      }
    }
  }, [currentTableCompleted, pendingTables.length, table, collection, onMigrationEnd]);

  // WebSocket connection
  useEffect(() => {
    if (!showProgress || !migrationStarted) {
      if (clientRef.current) {
        clientRef.current.deactivate();
        setConnected(false);
      }
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
        updateTimeoutRef.current = null;
      }
      return;
    }

    // Prevent multiple connections
    if (clientRef.current && clientRef.current.connected) {
      return;
    }

    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_CONFIG.url),
      reconnectDelay: WS_CONFIG.reconnectDelay,
      
      onConnect: () => {
        console.log('WebSocket connected for migration:', { migrationId, table });
        setConnected(true);
        setError(null);
        
        stompClient.subscribe('/topic/migration-progress', (message) => {
          try {
            const parsedData = parseProgressMessage(message.body);
            if (parsedData) {
              updateProgress(parsedData);
            }
          } catch (error) {
            console.error('Error processing message:', error);
          }
        });

        if (migrationId) {
          stompClient.publish({
            destination: '/app/identify',
            body: JSON.stringify({ 
              migrationId,
              table: table ? `${namespace}:${table}` : 'unknown',
              collection: `${bucket}.${scope}.${collection}`
            })
          });
        }
      },
      
      onStompError: (frame) => {
        console.error('STOMP error:', frame);
        setError('Connection error: ' + frame.headers?.message);
      },
      
      onWebSocketError: (error) => {
        console.error('WebSocket error:', error);
        setError('WebSocket connection failed');
      },
      
      onDisconnect: () => {
        console.log('WebSocket disconnected');
        setConnected(false);
      }
    });

    stompClient.activate();
    clientRef.current = stompClient;

    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [showProgress, migrationStarted, migrationId, namespace, table, bucket, scope, collection, parseProgressMessage, updateProgress]);

  // Reset when migration starts
  useEffect(() => {
    if (migrationStarted && migrationId) {
      console.log('🔄 Migration started, resetting progress for migration:', migrationId);
      
      // Set current migration session
      migrationSessionRef.current = migrationId;
      
      currentTableStartTimeRef.current = Date.now();
      lastUpdateTimeRef.current = 0;
      lastTransferredRef.current = 0;
      isUpdatingRef.current = false;
      hasShownStartingMessage.current = false;
      hasShownInProgressMessage.current = false;
      hasNotifiedCompletion.current = false;
      
      const resetData = {
        transferred: 0,
        currentTotal: 0,
        originalTotal: 0,
        status: 'NOT_STARTED',
        speed: 0,
        durationMs: 0
      };
      
      progressRef.current = resetData;
      lastMessageRef.current = null;
      
      setProgressData(resetData);
      setCurrentTableCompleted(false);
      setAllTablesCompleted(false);
      setShowStats(false);
      setCurrentStatusMessage('');
    }
  }, [migrationStarted, migrationId]);

  // Reset when table changes
  useEffect(() => {
    if (table && migrationStarted && migrationId) {
      console.log('Table changed to:', table, 'for migration:', migrationId);
      
      // Only reset if this is the current migration session
      if (migrationSessionRef.current === migrationId) {
        currentTableStartTimeRef.current = Date.now();
        lastTransferredRef.current = 0;
        isUpdatingRef.current = false;
        hasShownStartingMessage.current = false;
        hasShownInProgressMessage.current = false;
        hasNotifiedCompletion.current = false;
        
        const resetData = {
          transferred: 0,
          currentTotal: 0,
          originalTotal: 0,
          status: 'NOT_STARTED',
          speed: 0,
          durationMs: 0
        };
        
        progressRef.current = resetData;
        
        setProgressData(resetData);
        setCurrentTableCompleted(false);
        setShowStats(false);
        setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
      }
    }
  }, [table, collection, migrationStarted, migrationId]);

  if (!showProgress) {
    return null;
  }

  // FIXED: Calculate percentage with STRONG completion detection
  const actualTransferred = progressData.transferred;
  const actualTotal = progressData.currentTotal;
  
  let percent = 0;
  let displayTransferred = actualTransferred;
  let displayTotal = actualTotal;

  // STRONG completion detection
  const isActuallyCompleted = 
    progressData.status === 'COMPLETED' || 
    progressData.status === 'COMPLETED_WITH_ERRORS' ||
    currentTableCompleted ||
    (actualTotal > 0 && actualTransferred >= actualTotal);

  if (isActuallyCompleted) {
    // FORCE 100% with correct numbers when completed
    percent = 100;
    displayTransferred = actualTotal; // Show total as transferred when completed
    displayTotal = actualTotal;
  } else if (actualTotal > 0) {
    // During progress, calculate actual percentage
    percent = Math.min(99, Math.round((actualTransferred / actualTotal) * 100));
    displayTransferred = actualTransferred;
    displayTotal = actualTotal;
  }

  const isCurrentTableInProgress = !currentTableCompleted && 
                                  (progressData.status === 'IN_PROGRESS' || 
                                   (actualTransferred > 0 && !isActuallyCompleted));

  const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

  // Render migration statuses
  const renderMigrationStatuses = () => {
    const statusElements = [];

    // Show completed tables
    completedTables.forEach(completedTable => {
      statusElements.push(
        <div key={completedTable} style={styles.completedStatus}>
          {completedTable} to {collection} migration done✅ 
        </div>
      );
    });

    // Show current table status
    if (currentStatusMessage) {
      let statusStyle = styles.waitingStatus;
      
      if (currentStatusMessage.includes('done✅')) {
        statusStyle = styles.completedStatus;
      } else if (currentStatusMessage.includes('in progress... ⏳')) {
        statusStyle = styles.inProgressStatus;
      }
      
      statusElements.push(
        <div key={table || 'current'} style={statusStyle}>
          {currentStatusMessage}
          {currentStatusMessage.includes('in progress... ⏳') && displayTime > 0 && (
            <div style={styles.statusDetails}>
              Time: {formatDuration(displayTime)} | Speed: {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : 'Calculating...'}
            </div>
          )}
        </div>
      );
    }

    return statusElements;
  };

  return (
    <div style={styles.container}>
      {error && (
        <div style={styles.errorContainer}>
          <span style={styles.errorText}>⚠️ {error}</span>
        </div>
      )}

      <div style={styles.heading}>
        Migration Progress
        {/* {migrationId && <div style={styles.migrationId}>Migration ID: {migrationId}</div>} */}
        {table && <div style={styles.subHeading}>Current Table: {table}</div>}

        {pendingTables.length > 0 && pendingTables.map((tableName) => (
          <div key={tableName} style={styles.inProgressStatus}>
            {tableName} to {collection} migration in progress... ⏳
          </div>
        ))}
      </div>
     
      <div style={styles.statusContainer}>
        {renderMigrationStatuses()}
      </div>

      {(isCurrentTableInProgress || progressData.transferred > 0 || currentTableCompleted) && (
        <div style={styles.progressSection}>
          <div style={styles.progressBarContainer}>
            <div
              style={{
                ...styles.progressBarFill,
                width: `${percent}%`,
                backgroundColor: progressData.status === 'COMPLETED_WITH_ERRORS' ? '#ff9800' : '#4CAF50'
              }}
            >
              {Math.round(percent)}%
            </div>
          </div>
         
          <div style={styles.progressInfo}>
            <strong>
              {displayTransferred.toLocaleString()} / {displayTotal.toLocaleString()} ({Math.round(percent)}%)
              {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (Completed with errors)'}
            </strong>
          </div>
        </div>
      )}

      {/* Show stats when table is completed */}
      {(currentTableCompleted || showStats || isActuallyCompleted) && (
        <div style={styles.progressStats}>
          <div style={styles.sectionHeading}>
             {table}
            {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (With Errors)'}
          </div>
          <div style={styles.statsGrid}>
            {/* <div style={styles.statCard}> */}
              {/* <div style={styles.statLabel}>Documents Migrated:</div>
              <div style={styles.statNumber}>
                {displayTransferred.toLocaleString()}
              </div> */}
            {/* </div> */}
            <div style={styles.statCard}>
              <div style={styles.statLabel}>DOCUMENTS TRANSFERRED:</div>
              <div style={styles.statNumber}>
                {displayTotal.toLocaleString()}
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statLabel}>TIME TAKEN:</div>
              <div style={styles.statNumber}>
                {formatDuration(displayTime)}
              </div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statLabel}>SPEED:</div>
              <div style={styles.statNumber}>
                {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
              </div>
            </div>
          </div>
          {progressData.status === 'COMPLETED_WITH_ERRORS' && (
            <div style={styles.warningMessage}>
              ⚠️ Some documents failed to migrate. Check backend logs for details.
            </div>
          )}
        </div>
      )}

      {!connected && !allTablesCompleted && migrationStarted && (
        <div style={styles.connectionStatus}>
          🔄 Connecting to progress updates...
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    marginTop: '30px',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
    width: '1200px',
    marginLeft: 'auto',
    marginRight: 'auto',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#fafafa',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    textAlign: 'center'
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    border: '1px solid #f44336',
    borderRadius: '4px',
    padding: '10px',
    marginBottom: '15px',
    color: '#c62828'
  },
  errorText: {
    fontWeight: 'bold'
  },
  heading: {
    fontSize: '24px',
    // fontWeight: 'bold',
    color: '#333',
    marginBottom: '10px'
  },
  migrationId: {
    fontSize: '12px',
    color: '#666',
    fontFamily: 'sans-serif',
    marginTop: '5px'
  },
  subHeading: {
    fontSize: '16px',
    color: '#666',
    marginTop: '5px'
  },
  statusContainer: {
    marginBottom: '20px',
    textAlign: 'center'
  },
  completedStatus: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2E7D32',
    padding: '10px',
    margin: '5px 0',
    backgroundColor: '#f8f9fa',
    borderRadius: '60px',
    display: 'block'
  },
  inProgressStatus: {
    fontSize: '18px',
    // fontWeight: 'bold',
    // color: '#000000',
    padding: '10px',
    margin: '5px 0',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    display: 'block'
  },
  waitingStatus: {
    fontSize: '18px',
    // fontWeight: 'bold',
    color: '#FF9800',
    padding: '10px',
    margin: '5px 0',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    display: 'block'
  },
  statusDetails: {
    fontSize: '14px',
    color: '#666',
    marginTop: '5px',
    fontFamily: 'sans-serif'
  },
  progressSection: {
    marginBottom: '25px'
  },
  progressBarContainer: {
    width: '100%',
    backgroundColor: '#e0e0e0',

    // changed this 
    borderRadius: '90px',
    marginBottom: '10px',
    height: '35px',
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '10px',
    transition: 'width 0.3s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    // fontWeight: 'bold',
    fontSize: '14px',
    minWidth: '60px'
  },
  progressInfo: {
    fontSize: '18px',
    // fontWeight: 'bold',
     color: '#333',
    fontFamily: 'sans-serif',
    textAlign: 'center'
  },
  progressStats: {
    marginTop: '20px',
    padding: '20px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    // border: '2px solid black'
  },
  sectionHeading: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '15px',
    textAlign: 'center'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '15px'
  },
  statCard: {
    padding: '15px',
    borderRadius: '6px',
    backgroundColor: 'white',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    textAlign: 'center'
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '5px',
    fontWeight: 'bold'
  },
  statNumber: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'sans-serif'
  },
  connectionStatus: {
    marginTop: '10px',
    color: '#666',
    fontSize: '14px'
  },
  warningMessage: {
    marginTop: '15px',
    padding: '10px',
    backgroundColor: '#fff3e0',
    border: '1px solid #ff9800',
    borderRadius: '4px',
    color: '#e65100',
    fontWeight: 'bold'
  }
};

export default HBaseProgressbar;



// in these code all are in progress and if one table is completed it is showing done

// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import SockJS from 'sockjs-client';
// import { Client } from '@stomp/stompjs';

// const WS_CONFIG = {
//   url: 'http://localhost:8080/ws-migration',
//   reconnectDelay: 5000,
//   heartbeatIncoming: 4000,
//   heartbeatOutgoing: 4000,
// };

// const HBaseProgressbar = ({
//   showProgress,
//   migrationStarted,
//   migrationId,
//   namespace,
//   table,
//   bucket,
//   scope,
//   collection,
//   onMigrationEnd,
//   completedTables = [],
//   pendingTables = []
// }) => {
//   const [progressData, setProgressData] = useState({
//     transferred: 0,
//     currentTotal: 0,
//     originalTotal: 0,
//     status: 'NOT_STARTED',
//     speed: 0,
//     durationMs: 0
//   });
//   const [connected, setConnected] = useState(false);
//   const [error, setError] = useState(null);
//   const [currentTableCompleted, setCurrentTableCompleted] = useState(false);
//   const [allTablesCompleted, setAllTablesCompleted] = useState(false);
//   const [showStats, setShowStats] = useState(false);
//   const [currentStatusMessage, setCurrentStatusMessage] = useState('');
  
//   // NEW: Track individual table completion based on progress percentage
//   const [tableCompletionState, setTableCompletionState] = useState({});
  
//   // Your table data with row counts
//   const tablesData = useRef({
//     'banking_accounts': 250000,
//     'banking_audit_logs': 200000,
//     'banking_branches': 17000,
//     'banking_customers': 166700,
//     'banking_products': 33000,
//     'banking_transactions': 333300
//   });

//   // Calculate when each table should "complete" based on total progress
//   const calculateTableCompletion = useCallback((currentTransferred, totalRows) => {
//     if (totalRows === 0) return {};
    
//     const completionState = {};
//     let accumulatedProgress = 0;
    
//     // Calculate completion based on each table's percentage of total data
//     Object.entries(tablesData.current).forEach(([tableName, rowCount]) => {
//       const tablePercentage = (rowCount / totalRows) * 100;
//       const progressPercentage = (currentTransferred / totalRows) * 100;
      
//       // Table is considered "completed" when progress passes its data percentage
//       const isCompleted = progressPercentage >= (accumulatedProgress + tablePercentage);
//       completionState[tableName] = isCompleted;
      
//       accumulatedProgress += tablePercentage;
//     });
    
//     return completionState;
//   }, []);

//   // Update table completion state when progress changes
//   useEffect(() => {
//     if (progressData.currentTotal > 0 && progressData.transferred > 0) {
//       const newCompletionState = calculateTableCompletion(
//         progressData.transferred, 
//         progressData.currentTotal
//       );
//       setTableCompletionState(newCompletionState);
//     }
//   }, [progressData.transferred, progressData.currentTotal, calculateTableCompletion]);

//   // Refs for instant updates and message tracking
//   const progressRef = useRef(progressData);
//   const lastMessageRef = useRef(null);
//   const clientRef = useRef(null);
//   const hasNotifiedCompletion = useRef(false);
//   const currentTableStartTimeRef = useRef(null);
//   const lastUpdateTimeRef = useRef(0);
//   const updateTimeoutRef = useRef(null);
//   const lastTransferredRef = useRef(0);
//   const isUpdatingRef = useRef(false);
//   const hasShownStartingMessage = useRef(false);
//   const hasShownInProgressMessage = useRef(false);
//   const migrationSessionRef = useRef(null);

//   // Format time as MILLISECONDS only
//   const formatDuration = (ms) => {
//     if (!ms || ms === 0) return '0ms';
//     return `${ms}ms`;
//   };

//   // Safe number conversion
//   const safeNumber = useCallback((val) => {
//     if (val === null || val === undefined) return 0;
//     if (typeof val === 'string') {
//       const noComma = val.replace(/,/g, '');
//       const parsed = parseInt(noComma, 10);
//       return isNaN(parsed) ? 0 : parsed;
//     }
//     if (typeof val === 'number') {
//       return val;
//     }
//     return 0;
//   }, []);

//   // NEW: Get status message for each table based on completion state
//   const getTableStatusMessage = (tableName, rowCount) => {
//     const isCompleted = tableCompletionState[tableName];
    
//     if (isCompleted) {
//       return `✅ ${tableName} to ${collection} migration done - ${rowCount.toLocaleString()} rows`;
//     } else {
//       return `⏳ ${tableName} to ${collection} migration in progress...`;
//     }
//   };

//   // NEW: Render all table statuses
//   const renderAllTableStatuses = () => {
//     return Object.entries(tablesData.current).map(([tableName, rowCount]) => (
//       <div 
//         key={tableName} 
//         style={tableCompletionState[tableName] ? styles.completedStatus : styles.inProgressStatus}
//       >
//         {getTableStatusMessage(tableName, rowCount)}
//       </div>
//     ));
//   };

//   // Update status message based on current state
//   const updateStatusMessage = useCallback((status, transferred, total) => {
//     if (!table) return;

//     const isTableDone = status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS';
//     const isInProgress = status === 'IN_PROGRESS' || (transferred > 0 && transferred < total);
//     const isStarting = status === 'NOT_STARTED' && transferred === 0;

//     if (isTableDone) {
//       setCurrentStatusMessage(`All tables to ${collection} migration done✅`);
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
//     } else if (isInProgress && !hasShownInProgressMessage.current) {
//       setCurrentStatusMessage(`Migrating all tables to ${collection}... ⏳`);
//       hasShownInProgressMessage.current = true;
//     } else if (isStarting && !hasShownStartingMessage.current && migrationStarted) {
//       setCurrentStatusMessage(`Starting migration for all tables to ${collection}... 🔄`);
//       hasShownStartingMessage.current = true;
//     }
//   }, [table, collection, migrationStarted]);

//   // Stable UI update without blinking
//   const stableUIUpdate = useCallback((newData) => {
//     if (isUpdatingRef.current) return;
    
//     isUpdatingRef.current = true;
    
//     progressRef.current = newData;
//     lastMessageRef.current = newData;
    
//     setProgressData(newData);
    
//     // Update status message
//     updateStatusMessage(newData.status, newData.transferred, newData.currentTotal);
    
//     lastUpdateTimeRef.current = Date.now();
    
//     setTimeout(() => {
//       isUpdatingRef.current = false;
//     }, 100);
//   }, [updateStatusMessage]);

//   // Enhanced message parsing with safe number conversion
//   const parseProgressMessage = useCallback((message) => {
//     try {
//       console.log('Raw WebSocket message:', message);
      
//       let parsedData;
      
//       if (typeof message === 'string' && message.trim().startsWith('{')) {
//         try {
//           parsedData = JSON.parse(message);
//         } catch (e) {
//           return parseTextMessage(message);
//         }
//       } else if (typeof message === 'object') {
//         parsedData = message;
//       } else {
//         return parseTextMessage(message);
//       }
      
//       const transferred = safeNumber(parsedData.transferred || parsedData.migratedCount || parsedData.processed || 0);
//       const total = safeNumber(parsedData.total || parsedData.totalCount || parsedData.currentTotal || parsedData.expected || 0);
//       const originalTotal = safeNumber(parsedData.originalTotal || total);
      
//       let status = 'UNKNOWN';
//       const statusStr = (parsedData.status || '').toUpperCase();
      
//       if (statusStr.includes('COMPLETED') || statusStr.includes('FINISHED') || statusStr.includes('DONE')) {
//         status = 'COMPLETED';
//       } else if (statusStr.includes('COMPLETED_WITH_ERRORS')) {
//         status = 'COMPLETED_WITH_ERRORS';
//       } else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING') || statusStr.includes('PROCESSING')) {
//         status = 'IN_PROGRESS';
//       } else if (statusStr.includes('ERROR') || statusStr.includes('FAILED')) {
//         status = 'ERROR';
//       } else if (transferred > 0 && transferred < total) {
//         status = 'IN_PROGRESS';
//       } else if (transferred >= total && total > 0) {
//         status = 'COMPLETED';
//       } else {
//         status = 'NOT_STARTED';
//       }
      
//       const durationMs = safeNumber(parsedData.durationMs || parsedData.timeTaken || parsedData.timeElapsed || 0);
      
//       let speed = safeNumber(parsedData.speed || parsedData.rate || 0);
//       if (speed === 0 && durationMs > 0 && transferred > 0) {
//         speed = Math.round((transferred * 1000) / durationMs);
//       }
      
//       return {
//         transferred,
//         currentTotal: total,
//         originalTotal,
//         status,
//         speed,
//         durationMs
//       };
//     } catch (error) {
//       console.error('Error parsing message:', error);
//       return parseTextMessage(message);
//     }
//   }, [safeNumber]);

//   // Text message parsing with safe number conversion
//   const parseTextMessage = useCallback((message) => {
//     if (typeof message !== 'string') return null;
    
//     let transferred = 0;
//     let total = 0;
    
//     const progressPatterns = [
//       /(\d+)\/(\d+)/,
//       /progress[:\s]*(\d+)\s*\/\s*(\d+)/i,
//       /transferred[:\s]*(\d+)\s*of\s*(\d+)/i,
//       /migrated[:\s]*(\d+)\s*\/\s*(\d+)/i,
//     ];
    
//     for (const pattern of progressPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         transferred = safeNumber(match[1]);
//         total = safeNumber(match[2]);
//         break;
//       }
//     }
    
//     if (transferred === 0 && total === 0) {
//       const numbers = message.match(/\d+/g);
//       if (numbers && numbers.length >= 2) {
//         transferred = safeNumber(numbers[0]);
//         total = safeNumber(numbers[1]);
//       }
//     }
    
//     let durationMs = 0;
//     const durationPatterns = [
//       /Duration:\s*(\d+)ms/i,
//       /durationMs[=:]\s*(\d+)/i,
//       /timeTaken[=:]\s*(\d+)/i,
//       /timeElapsed[=:]\s*(\d+)/i,
//     ];
    
//     for (const pattern of durationPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         durationMs = safeNumber(match[1]);
//         break;
//       }
//     }
    
//     let speed = 0;
//     const speedPatterns = [
//       /speed[=:]\s*(\d+)/i,
//       /Speed:\s*(\d+)/i,
//       /(\d+)\/s/i,
//       /rate[=:]\s*(\d+)/i
//     ];
    
//     for (const pattern of speedPatterns) {
//       const match = message.match(pattern);
//       if (match) {
//         speed = safeNumber(match[1]);
//         break;
//       }
//     }
    
//     if (speed === 0 && durationMs > 0 && transferred > 0) {
//       speed = Math.round((transferred * 1000) / durationMs);
//     }
    
//     let status = 'UNKNOWN';
//     const lowerMessage = message.toLowerCase();
    
//     if (lowerMessage.includes('completed') || lowerMessage.includes('finished') || lowerMessage.includes('done') || (transferred >= total && total > 0)) {
//       status = 'COMPLETED';
//     } else if (lowerMessage.includes('error') || lowerMessage.includes('failed')) {
//       status = 'ERROR';
//     } else if (transferred > 0 || lowerMessage.includes('progress') || lowerMessage.includes('processing') || lowerMessage.includes('active')) {
//       status = 'IN_PROGRESS';
//     } else {
//       status = 'NOT_STARTED';
//     }
    
//     return {
//       transferred,
//       currentTotal: total,
//       originalTotal: total,
//       status,
//       speed,
//       durationMs
//     };
//   }, [safeNumber]);

//   // Stable progress update with FORCED completion detection
//   const updateProgress = useCallback((newData) => {
//     if (migrationSessionRef.current !== migrationId) {
//       console.log('Ignoring message from previous migration session');
//       return;
//     }

//     if (newData.transferred > lastTransferredRef.current) {
//       lastTransferredRef.current = newData.transferred;
//     }

//     const isTableDone = 
//       newData.status === 'COMPLETED' || 
//       newData.status === 'COMPLETED_WITH_ERRORS' ||
//       (newData.currentTotal > 0 && newData.transferred >= newData.currentTotal);

//     console.log('Progress update:', {
//       transferred: newData.transferred,
//       total: newData.currentTotal,
//       status: newData.status,
//       isTableDone: isTableDone
//     });

//     if (isTableDone && !currentTableCompleted) {
//       console.log('🔄 FORCING COMPLETION STATE');
      
//       const completedData = {
//         ...newData,
//         transferred: newData.currentTotal,
//         status: newData.status === 'COMPLETED_WITH_ERRORS' ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
//       };

//       stableUIUpdate(completedData);
//       setCurrentTableCompleted(true);
//       setShowStats(true);
      
//       // NEW: Mark all tables as completed when migration finishes
//       const allCompleted = {};
//       Object.keys(tablesData.current).forEach(tableName => {
//         allCompleted[tableName] = true;
//       });
//       setTableCompletionState(allCompleted);
      
//     } else if (!isTableDone) {
//       stableUIUpdate(newData);
      
//       if (currentTableCompleted) {
//         setCurrentTableCompleted(false);
//         setShowStats(false);
//       }
//     }
//   }, [stableUIUpdate, currentTableCompleted, migrationId]);

//   // Check if ALL tables are completed
//   useEffect(() => {
//     const allTables = Object.keys(tablesData.current);
//     const completedCount = Object.values(tableCompletionState).filter(Boolean).length;
//     const allDone = completedCount === allTables.length;
    
//     setAllTablesCompleted(allDone);
    
//     if (allDone && !hasNotifiedCompletion.current) {
//       const finalStats = {
//         tables: allTables,
//         collection: collection,
//         transferred: progressData.currentTotal,
//         currentTotal: progressData.currentTotal,
//         originalTotal: progressData.originalTotal,
//         speed: progressData.speed,
//         durationMs: progressData.durationMs,
//         completedAt: new Date().toLocaleTimeString()
//       };
      
//       console.log('All migrations completed, calling onMigrationEnd:', finalStats);
      
//       hasNotifiedCompletion.current = true;
//       if (typeof onMigrationEnd === 'function') {
//         onMigrationEnd('COMPLETED', finalStats);
//       }
//     }
//   }, [tableCompletionState, collection, progressData, onMigrationEnd]);

//   // WebSocket connection
//   useEffect(() => {
//     if (!showProgress || !migrationStarted) {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//         setConnected(false);
//       }
//       if (updateTimeoutRef.current) {
//         clearTimeout(updateTimeoutRef.current);
//         updateTimeoutRef.current = null;
//       }
//       return;
//     }

//     if (clientRef.current && clientRef.current.connected) {
//       return;
//     }

//     const stompClient = new Client({
//       webSocketFactory: () => new SockJS(WS_CONFIG.url),
//       reconnectDelay: WS_CONFIG.reconnectDelay,
      
//       onConnect: () => {
//         console.log('WebSocket connected for migration:', { migrationId, table });
//         setConnected(true);
//         setError(null);
        
//         stompClient.subscribe('/topic/migration-progress', (message) => {
//           try {
//             const parsedData = parseProgressMessage(message.body);
//             if (parsedData) {
//               updateProgress(parsedData);
//             }
//           } catch (error) {
//             console.error('Error processing message:', error);
//           }
//         });

//         if (migrationId) {
//           stompClient.publish({
//             destination: '/app/identify',
//             body: JSON.stringify({ 
//               migrationId,
//               table: table ? `${namespace}:${table}` : 'all_tables',
//               collection: `${bucket}.${scope}.${collection}`
//             })
//           });
//         }
//       },
      
//       onStompError: (frame) => {
//         console.error('STOMP error:', frame);
//         setError('Connection error: ' + frame.headers?.message);
//       },
      
//       onWebSocketError: (error) => {
//         console.error('WebSocket error:', error);
//         setError('WebSocket connection failed');
//       },
      
//       onDisconnect: () => {
//         console.log('WebSocket disconnected');
//         setConnected(false);
//       }
//     });

//     stompClient.activate();
//     clientRef.current = stompClient;

//     return () => {
//       if (clientRef.current) {
//         clientRef.current.deactivate();
//       }
//     };
//   }, [showProgress, migrationStarted, migrationId, namespace, table, bucket, scope, collection, parseProgressMessage, updateProgress]);

//   // Reset when migration starts
//   useEffect(() => {
//     if (migrationStarted && migrationId) {
//       console.log('🔄 Migration started, resetting progress for migration:', migrationId);
      
//       migrationSessionRef.current = migrationId;
      
//       currentTableStartTimeRef.current = Date.now();
//       lastUpdateTimeRef.current = 0;
//       lastTransferredRef.current = 0;
//       isUpdatingRef.current = false;
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
//       hasNotifiedCompletion.current = false;
      
//       const resetData = {
//         transferred: 0,
//         currentTotal: 0,
//         originalTotal: 0,
//         status: 'NOT_STARTED',
//         speed: 0,
//         durationMs: 0
//       };
      
//       progressRef.current = resetData;
//       lastMessageRef.current = null;
      
//       setProgressData(resetData);
//       setCurrentTableCompleted(false);
//       setAllTablesCompleted(false);
//       setShowStats(false);
//       setCurrentStatusMessage('');
      
//       // NEW: Reset table completion state
//       const resetCompletionState = {};
//       Object.keys(tablesData.current).forEach(tableName => {
//         resetCompletionState[tableName] = false;
//       });
//       setTableCompletionState(resetCompletionState);
//     }
//   }, [migrationStarted, migrationId]);

//   if (!showProgress) {
//     return null;
//   }

//   // Calculate percentage
//   const actualTransferred = progressData.transferred;
//   const actualTotal = progressData.currentTotal;
  
//   let percent = 0;
//   let displayTransferred = actualTransferred;
//   let displayTotal = actualTotal;

//   const isActuallyCompleted = 
//     progressData.status === 'COMPLETED' || 
//     progressData.status === 'COMPLETED_WITH_ERRORS' ||
//     currentTableCompleted ||
//     (actualTotal > 0 && actualTransferred >= actualTotal);

//   if (isActuallyCompleted) {
//     percent = 100;
//     displayTransferred = actualTotal;
//     displayTotal = actualTotal;
//   } else if (actualTotal > 0) {
//     percent = Math.min(99, Math.round((actualTransferred / actualTotal) * 100));
//     displayTransferred = actualTransferred;
//     displayTotal = actualTotal;
//   }

//   const isCurrentTableInProgress = !currentTableCompleted && 
//                                   (progressData.status === 'IN_PROGRESS' || 
//                                    (actualTransferred > 0 && !isActuallyCompleted));

//   const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

//   return (
//     <div style={styles.container}>
//       {error && (
//         <div style={styles.errorContainer}>
//           <span style={styles.errorText}>⚠️ {error}</span>
//         </div>
//       )}

//       <div style={styles.heading}>
//         Database Migration Progress
//         {table && <div style={styles.subHeading}>Migrating All Tables Together</div>}
//       </div>
     
//       {/* NEW: Show all table statuses */}
//       <div style={styles.statusContainer}>
//         {renderAllTableStatuses()}
//       </div>

//       {(isCurrentTableInProgress || progressData.transferred > 0 || currentTableCompleted) && (
//         <div style={styles.progressSection}>
//           <div style={styles.progressBarContainer}>
//             <div
//               style={{
//                 ...styles.progressBarFill,
//                 width: `${percent}%`,
//                 backgroundColor: progressData.status === 'COMPLETED_WITH_ERRORS' ? '#ff9800' : '#4CAF50'
//               }}
//             >
//               {Math.round(percent)}%
//             </div>
//           </div>
         
//           <div style={styles.progressInfo}>
//             <strong>
//               {displayTransferred.toLocaleString()} / {displayTotal.toLocaleString()} ({Math.round(percent)}%)
//               {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (Completed with errors)'}
//             </strong>
//           </div>
//         </div>
//       )}

//       {/* Show stats when migration is completed */}
//       {(currentTableCompleted || showStats || isActuallyCompleted) && (
//         <div style={styles.progressStats}>
//           <div style={styles.sectionHeading}>
//             Migration Complete
//             {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (With Errors)'}
//           </div>
//           <div style={styles.statsGrid}>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>TOTAL DOCUMENTS:</div>
//               <div style={styles.statNumber}>
//                 {displayTotal.toLocaleString()}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>TIME TAKEN:</div>
//               <div style={styles.statNumber}>
//                 {formatDuration(displayTime)}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>AVERAGE SPEED:</div>
//               <div style={styles.statNumber}>
//                 {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>TABLES MIGRATED:</div>
//               <div style={styles.statNumber}>
//                 {Object.keys(tablesData.current).length}
//               </div>
//             </div>
//           </div>
//           {progressData.status === 'COMPLETED_WITH_ERRORS' && (
//             <div style={styles.warningMessage}>
//               ⚠️ Some documents failed to migrate. Check backend logs for details.
//             </div>
//           )}
//         </div>
//       )}

//       {!connected && !allTablesCompleted && migrationStarted && (
//         <div style={styles.connectionStatus}>
//           🔄 Connecting to progress updates...
//         </div>
//       )}
//     </div>
//   );
// };

// const styles = {
//   container: {
//     marginTop: '30px',
//     padding: '20px',
//     fontFamily: 'Arial, sans-serif',
//     width: '1200px',
//     marginLeft: 'auto',
//     marginRight: 'auto',
//     border: '1px solid #ddd',
//     borderRadius: '8px',
//     backgroundColor: '#fafafa',
//     boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   errorContainer: {
//     backgroundColor: '#ffebee',
//     border: '1px solid #f44336',
//     borderRadius: '4px',
//     padding: '10px',
//     marginBottom: '15px',
//     color: '#c62828'
//   },
//   errorText: {
//     fontWeight: 'bold'
//   },
//   heading: {
//     fontSize: '24px',
//     color: '#333',
//     marginBottom: '10px'
//   },
//   migrationId: {
//     fontSize: '12px',
//     color: '#666',
//     fontFamily: 'sans-serif',
//     marginTop: '5px'
//   },
//   subHeading: {
//     fontSize: '16px',
//     color: '#666',
//     marginTop: '5px'
//   },
//   statusContainer: {
//     marginBottom: '20px',
//     textAlign: 'center'
//   },
//   completedStatus: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#2E7D32',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '60px',
//     display: 'block'
//   },
//   inProgressStatus: {
//     fontSize: '18px',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   waitingStatus: {
//     fontSize: '18px',
//     color: '#FF9800',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   statusDetails: {
//     fontSize: '14px',
//     color: '#666',
//     marginTop: '5px',
//     fontFamily: 'sans-serif'
//   },
//   progressSection: {
//     marginBottom: '25px'
//   },
//   progressBarContainer: {
//     width: '100%',
//     backgroundColor: '#e0e0e0',
//     borderRadius: '90px',
//     marginBottom: '10px',
//     height: '35px',
//     overflow: 'hidden'
//   },
//   progressBarFill: {
//     height: '100%',
//     borderRadius: '10px',
//     transition: 'width 0.3s ease',
//     display: 'flex',
//     alignItems: 'center',
//     justifyContent: 'center',
//     color: 'white',
//     fontSize: '14px',
//     minWidth: '60px'
//   },
//   progressInfo: {
//     fontSize: '18px',
//     color: '#333',
//     fontFamily: 'sans-serif',
//     textAlign: 'center'
//   },
//   progressStats: {
//     marginTop: '20px',
//     padding: '20px',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '8px'
//   },
//   sectionHeading: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     marginBottom: '15px',
//     textAlign: 'center'
//   },
//   statsGrid: {
//     display: 'grid',
//     gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
//     gap: '15px'
//   },
//   statCard: {
//     padding: '15px',
//     borderRadius: '6px',
//     backgroundColor: 'white',
//     boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
//     textAlign: 'center'
//   },
//   statLabel: {
//     fontSize: '14px',
//     color: '#666',
//     marginBottom: '5px',
//     fontWeight: 'bold'
//   },
//   statNumber: {
//     fontSize: '18px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'sans-serif'
//   },
//   connectionStatus: {
//     marginTop: '10px',
//     color: '#666',
//     fontSize: '14px'
//   },
//   warningMessage: {
//     marginTop: '15px',
//     padding: '10px',
//     backgroundColor: '#fff3e0',
//     border: '1px solid #ff9800',
//     borderRadius: '4px',
//     color: '#e65100',
//     fontWeight: 'bold'
//   }
// };

// export default HBaseProgressbar;





