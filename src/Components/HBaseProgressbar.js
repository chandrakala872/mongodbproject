// // last updated code working with showing all tables names in progress and completed all done ata a same time  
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
//   const migrationSessionRef = useRef(null);

//   // Format time as MILLISECONDS only
//   // const formatDuration = (ms) => {
//   //   if (!ms || ms === 0) return '0ms';
//   //   return `${ms}ms`;
//   // };


//   // Format time as SECONDS only
// const formatDuration = (ms) => {
//   if (!ms || ms === 0) return '0s';
//   const seconds = Math.round(ms / 1000);
//   return `${seconds}s`;
// };

//   // Safe number conversion
//   const safeNumber = useCallback((val) => {
//     if (val === null || val === undefined) return 0;
//     if (typeof val === 'string') {
//       // Remove commas from numbers like "1,98,000"
//       const noComma = val.replace(/,/g, '');
//       const parsed = parseInt(noComma, 10);
//       return isNaN(parsed) ? 0 : parsed;
//     }
//     if (typeof val === 'number') {
//       return val;
//     }
//     return 0;
//   }, []);

//   // Update status message based on current state
//   const updateStatusMessage = useCallback((status, transferred, total) => {
//     if (!table) return;

//     const isTableDone = status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS';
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
      
//       // Use safeNumber to handle comma-separated numbers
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
//     // Skip if this is from a previous migration session
//     if (migrationSessionRef.current !== migrationId) {
//       console.log('Ignoring message from previous migration session');
//       return;
//     }

//     // Always update the references
//     if (newData.transferred > lastTransferredRef.current) {
//       lastTransferredRef.current = newData.transferred;
//     }

//     // STRONG completion detection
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

//     // If table is done, FORCE the completion values
//     if (isTableDone && !currentTableCompleted) {
//       console.log('🔄 FORCING COMPLETION STATE');
      
//       const completedData = {
//         ...newData,
//         transferred: newData.currentTotal, // FORCE transferred to equal total
//         status: newData.status === 'COMPLETED_WITH_ERRORS' ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
//       };

//       stableUIUpdate(completedData);
//       setCurrentTableCompleted(true);
//       setShowStats(true);
      
//     } else if (!isTableDone) {
//       // Normal progress update
//       stableUIUpdate(newData);
      
//       if (currentTableCompleted) {
//         setCurrentTableCompleted(false);
//         setShowStats(false);
//       }
//     }
//   }, [stableUIUpdate, currentTableCompleted, migrationId]);

//   // Check if ALL tables are completed
//   useEffect(() => {
//     const allDone = currentTableCompleted && pendingTables.length === 0;
//     setAllTablesCompleted(allDone);
    
//     if (currentTableCompleted && table && lastMessageRef.current && !hasNotifiedCompletion.current) {
//       const finalStats = {
//         table: table,
//         collection: collection,
//         transferred: lastMessageRef.current.currentTotal, // Use total as transferred when completed
//         currentTotal: lastMessageRef.current.currentTotal,
//         originalTotal: lastMessageRef.current.originalTotal,
//         speed: lastMessageRef.current.speed,
//         durationMs: lastMessageRef.current.durationMs,
//         completedAt: new Date().toLocaleTimeString()
//       };
      
//       console.log('Migration completion detected, calling onMigrationEnd:', finalStats);
      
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
//     if (migrationStarted && migrationId) {
//       console.log('🔄 Migration started, resetting progress for migration:', migrationId);
      
//       // Set current migration session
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
//     }
//   }, [migrationStarted, migrationId]);

//   // Reset when table changes
//   useEffect(() => {
//     if (table && migrationStarted && migrationId) {
//       console.log('Table changed to:', table, 'for migration:', migrationId);
      
//       // Only reset if this is the current migration session
//       if (migrationSessionRef.current === migrationId) {
//         currentTableStartTimeRef.current = Date.now();
//         lastTransferredRef.current = 0;
//         isUpdatingRef.current = false;
//         hasShownStartingMessage.current = false;
//         hasShownInProgressMessage.current = false;
//         hasNotifiedCompletion.current = false;
        
//         const resetData = {
//           transferred: 0,
//           currentTotal: 0,
//           originalTotal: 0,
//           status: 'NOT_STARTED',
//           speed: 0,
//           durationMs: 0
//         };
        
//         progressRef.current = resetData;
        
//         setProgressData(resetData);
//         setCurrentTableCompleted(false);
//         setShowStats(false);
//         setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
//       }
//     }
//   }, [table, collection, migrationStarted, migrationId]);

//   if (!showProgress) {
//     return null;
//   }

//   // FIXED: Calculate percentage with STRONG completion detection
//   const actualTransferred = progressData.transferred;
//   const actualTotal = progressData.currentTotal;
  
//   let percent = 0;
//   let displayTransferred = actualTransferred;
//   let displayTotal = actualTotal;

//   // STRONG completion detection
//   const isActuallyCompleted = 
//     progressData.status === 'COMPLETED' || 
//     progressData.status === 'COMPLETED_WITH_ERRORS' ||
//     currentTableCompleted ||
//     (actualTotal > 0 && actualTransferred >= actualTotal);

//   if (isActuallyCompleted) {
//     // FORCE 100% with correct numbers when completed
//     percent = 100;
//     displayTransferred = actualTotal; // Show total as transferred when completed
//     displayTotal = actualTotal;
//   } else if (actualTotal > 0) {
//     // During progress, calculate actual percentage
//     percent = Math.min(99, Math.round((actualTransferred / actualTotal) * 100));
//     displayTransferred = actualTransferred;
//     displayTotal = actualTotal;
//   }

//   const isCurrentTableInProgress = !currentTableCompleted && 
//                                   (progressData.status === 'IN_PROGRESS' || 
//                                    (actualTransferred > 0 && !isActuallyCompleted));

//   const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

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
//         {/* {migrationId && <div style={styles.migrationId}>Migration ID: {migrationId}</div>} */}
//         {table && <div style={styles.subHeading}>Current Table: {table}</div>}

//         {pendingTables.length > 0 && pendingTables.map((tableName) => (
//           <div key={tableName} style={styles.inProgressStatus}>
//             {tableName} to {collection} migration in progress... ⏳
//           </div>
//         ))}
//       </div>
     
//       <div style={styles.statusContainer}>
//         {renderMigrationStatuses()}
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

//       {/* Show stats when table is completed */}
//       {(currentTableCompleted || showStats || isActuallyCompleted) && (
//         <div style={styles.progressStats}>
//           <div style={styles.sectionHeading}>
//              {table}
//             {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (With Errors)'}
//           </div>
//           <div style={styles.statsGrid}>
//             {/* <div style={styles.statCard}> */}
//               {/* <div style={styles.statLabel}>Documents Migrated:</div>
//               <div style={styles.statNumber}>
//                 {displayTransferred.toLocaleString()}
//               </div> */}
//             {/* </div> */}
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>DOCUMENTS TRANSFERRED:</div>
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
//               <div style={styles.statLabel}>SPEED:</div>
//               <div style={styles.statNumber}>
//                 {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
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
//     // fontWeight: 'bold',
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
//     // fontWeight: 'bold',
//     // color: '#000000',
//     padding: '10px',
//     margin: '5px 0',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '6px',
//     display: 'block'
//   },
//   waitingStatus: {
//     fontSize: '18px',
//     // fontWeight: 'bold',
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

//     // changed this 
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
//     // fontWeight: 'bold',
//     fontSize: '14px',
//     minWidth: '60px'
//   },
//   progressInfo: {
//     fontSize: '18px',
//     // fontWeight: 'bold',
//      color: '#333',
//     fontFamily: 'sans-serif',
//     textAlign: 'center'
//   },
//   progressStats: {
//     marginTop: '20px',
//     padding: '20px',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '8px',
//     // border: '2px solid black'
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


// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import SockJS from 'sockjs-client';
// import { Client } from '@stomp/stompjs';

// const WS_CONFIG = {
//   brokerURL: 'http://localhost:8080/ws-migration',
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
//   const lastTransferredRef = useRef(0);
//   const isUpdatingRef = useRef(false);
//   const hasShownStartingMessage = useRef(false);
//   const hasShownInProgressMessage = useRef(false);
//   const migrationSessionRef = useRef(null);

//   // Track WebSocket message reception
//   const [hasReceivedProgress, setHasReceivedProgress] = useState(false);
//   const [lastMessageTime, setLastMessageTime] = useState(0);
//   const [connectionAttempts, setConnectionAttempts] = useState(0);

//   // JWT Token Management
//   const [jwtToken, setJwtToken] = useState(null);
//   const [authError, setAuthError] = useState(null);

//   // Get JWT Token from storage
//   const getJwtToken = useCallback(() => {
//     try {
//       const token = 
//         localStorage.getItem('jwtToken') ||
//         localStorage.getItem('token') ||
//         sessionStorage.getItem('jwtToken') ||
//         sessionStorage.getItem('token');
      
//       if (!token) {
//         console.warn('No JWT token found in storage');
//         setAuthError('Authentication required. Please login first.');
//         return null;
//       }
      
//       console.log('JWT token found:', token.substring(0, 20) + '...');
//       return token;
//     } catch (error) {
//       console.error('Error retrieving JWT token:', error);
//       setAuthError('Failed to retrieve authentication token');
//       return null;
//     }
//   }, []);

//   // Format time as SECONDS only
//   const formatDuration = (ms) => {
//     if (!ms || ms === 0) return '0s';
//     const seconds = Math.round(ms / 1000);
//     return `${seconds}s`;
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

//   // Update status message based on current state
//   const updateStatusMessage = useCallback((status, transferred, total) => {
//     if (!table) return;

//     const isTableDone = status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS';
//     const isInProgress = status === 'IN_PROGRESS' || (transferred > 0 && transferred < total);
//     const isStarting = status === 'NOT_STARTED' && transferred === 0;

//     if (isTableDone) {
//       setCurrentStatusMessage(`${table} to ${collection} migration done✅`);
//       hasShownStartingMessage.current = false;
//       hasShownInProgressMessage.current = false;
//     } else if (isInProgress && !hasShownInProgressMessage.current) {
//       setCurrentStatusMessage(`${table} to ${collection} migration in progress... ⏳`);
//       hasShownInProgressMessage.current = true;
//     }
//   }, [table, collection]);

//   // Stable UI update without blinking
//   const stableUIUpdate = useCallback((newData) => {
//     if (isUpdatingRef.current) return;
    
//     isUpdatingRef.current = true;
    
//     progressRef.current = newData;
//     lastMessageRef.current = newData;
    
//     setProgressData(newData);
    
//     updateStatusMessage(newData.status, newData.transferred, newData.currentTotal);
    
//     lastUpdateTimeRef.current = Date.now();
    
//     setTimeout(() => {
//       isUpdatingRef.current = false;
//     }, 100);
//   }, [updateStatusMessage]);

//   // Enhanced message parsing with safe number conversion
//   const parseProgressMessage = useCallback((message) => {
//     try {
//       console.log('📨 Raw WebSocket message:', message);
      
//       let parsedData;
      
//       if (typeof message === 'string') {
//         try {
//           parsedData = JSON.parse(message);
//         } catch (e) {
//           console.log('Message is not JSON, treating as text:', message);
//           // If it's not JSON, try to extract progress from text
//           return parseTextMessage(message);
//         }
//       } else if (typeof message === 'object') {
//         parsedData = message;
//       } else {
//         return parseTextMessage(message);
//       }
      
//       // Extract all possible field names from backend WebSocket messages
//       const transferred = safeNumber(
//         parsedData.transferred || 
//         parsedData.migratedCount || 
//         parsedData.processed || 
//         parsedData.successCount ||
//         parsedData.currentSuccessCount ||
//         0
//       );
      
//       const total = safeNumber(
//         parsedData.total || 
//         parsedData.totalCount || 
//         parsedData.currentTotal || 
//         parsedData.expected || 
//         parsedData.totalRecords ||
//         parsedData.originalTotal ||
//         0
//       );
      
//       const originalTotal = safeNumber(parsedData.originalTotal || total);
      
//       let status = 'UNKNOWN';
//       const statusStr = (parsedData.status || '').toUpperCase();
      
//       if (statusStr.includes('COMPLETED') || statusStr.includes('FINISHED') || statusStr.includes('DONE')) {
//         status = 'COMPLETED';
//       } else if (statusStr.includes('COMPLETED_WITH_ERRORS')) {
//         status = 'COMPLETED_WITH_ERRORS';
//       } else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING') || statusStr.includes('PROCESSING') || statusStr.includes('RUNNING')) {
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
      
//       console.log('📊 Parsed progress data:', {
//         transferred,
//         total,
//         originalTotal,
//         status,
//         speed,
//         durationMs
//       });
      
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

//     console.log('🔄 Progress update:', {
//       transferred: newData.transferred,
//       total: newData.currentTotal,
//       status: newData.status,
//       isTableDone: isTableDone
//     });

//     if (isTableDone && !currentTableCompleted) {
//       console.log('✅ FORCING COMPLETION STATE');
      
//       const completedData = {
//         ...newData,
//         transferred: newData.currentTotal,
//         status: newData.status === 'COMPLETED_WITH_ERRORS' ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
//       };

//       stableUIUpdate(completedData);
//       setCurrentTableCompleted(true);
//       setShowStats(true);
      
//       // ✅ FIX: Call onMigrationEnd immediately when table completes
//       if (typeof onMigrationEnd === 'function') {
//         console.log('📞 Immediately calling onMigrationEnd from updateProgress');
//         const finalStats = {
//           table: table,
//           collection: collection,
//           transferred: completedData.currentTotal,
//           currentTotal: completedData.currentTotal,
//           originalTotal: completedData.originalTotal,
//           speed: completedData.speed,
//           durationMs: completedData.durationMs,
//           completedAt: new Date().toLocaleTimeString()
//         };
//         onMigrationEnd(completedData.status, finalStats);
//         hasNotifiedCompletion.current = true;
//       } else {
//         console.error('❌ onMigrationEnd is not a function');
//       }
      
//     } else if (!isTableDone) {
//       stableUIUpdate(newData);
      
//       if (currentTableCompleted) {
//         setCurrentTableCompleted(false);
//         setShowStats(false);
//         hasNotifiedCompletion.current = false; // Reset for next table
//       }
//     }
//   }, [stableUIUpdate, currentTableCompleted, migrationId, table, collection, onMigrationEnd]);

//   // FIXED: Completion detection - call onMigrationEnd for EACH completed table
//   useEffect(() => {
//     console.log('🔍 [COMPLETION CHECK]', {
//       currentTableCompleted,
//       pendingTablesLength: pendingTables.length,
//       table,
//       hasNotified: hasNotifiedCompletion.current,
//       onMigrationEndType: typeof onMigrationEnd
//     });

//     // Call onMigrationEnd when table completes, regardless of pending tables
//     if (currentTableCompleted && table && lastMessageRef.current && !hasNotifiedCompletion.current) {
//       const finalStats = {
//         table: table,
//         collection: collection,
//         transferred: lastMessageRef.current.currentTotal,
//         currentTotal: lastMessageRef.current.currentTotal,
//         originalTotal: lastMessageRef.current.originalTotal,
//         speed: lastMessageRef.current.speed,
//         durationMs: lastMessageRef.current.durationMs,
//         completedAt: new Date().toLocaleTimeString()
//       };
      
//       console.log('🎉 [COMPLETION] Table migration completed, calling onMigrationEnd:', finalStats);
      
//       // ✅ FIX: Remove the "allDone" check - call for EACH completed table
//       hasNotifiedCompletion.current = true;
//       if (typeof onMigrationEnd === 'function') {
//         onMigrationEnd('COMPLETED', finalStats);
//       } else {
//         console.error('❌ onMigrationEnd is not a function');
//       }
//     }

//     // Track all tables completion separately
//     const allDone = currentTableCompleted && pendingTables.length === 0;
//     setAllTablesCompleted(allDone);
    
//   }, [currentTableCompleted, pendingTables.length, table, collection, onMigrationEnd]);

//   // WebSocket connection with JWT - FIXED VERSION
//   useEffect(() => {
//     if (!showProgress || !migrationStarted) {
//       if (clientRef.current) {
//         console.log('🛑 Disconnecting WebSocket - migration not started');
//         clientRef.current.deactivate().then(() => {
//           console.log('WebSocket deactivated');
//         });
//         setConnected(false);
//         setHasReceivedProgress(false);
//       }
//       return;
//     }

//     // Prevent multiple connections
//     if (clientRef.current && clientRef.current.connected) {
//       console.log('⚠️ WebSocket already connected, skipping new connection');
//       return;
//     }

//     // Get JWT token
//     const token = getJwtToken();
//     if (!token) {
//       console.error('❌ No JWT token found for WebSocket connection');
//       setError('Authentication required. Please login first.');
//       return;
//     }

//     console.log('🔄 Starting WebSocket connection...');
//     console.log('   URL:', WS_CONFIG.brokerURL);
//     console.log('   Token present:', !!token);
//     console.log('   Token preview:', token.substring(0, 20) + '...');

//     setConnectionAttempts(prev => prev + 1);

//     // Create new STOMP client
//     const stompClient = new Client({
//       brokerURL: WS_CONFIG.brokerURL,
//       reconnectDelay: WS_CONFIG.reconnectDelay,
//       heartbeatIncoming: WS_CONFIG.heartbeatIncoming,
//       heartbeatOutgoing: WS_CONFIG.heartbeatOutgoing,
      
//       // Use webSocketFactory for SockJS
//       webSocketFactory: () => {
//         console.log('🔌 Creating SockJS connection...');
//         try {
//           const socket = new SockJS(WS_CONFIG.brokerURL);
          
//           // Add event listeners for debugging
//           socket.onopen = () => {
//             console.log('✅ SockJS connection opened successfully');
//           };
          
//           socket.onclose = (event) => {
//             console.log('🔌 SockJS connection closed:', event);
//           };
          
//           socket.onerror = (error) => {
//             console.error('❌ SockJS error:', error);
//           };
          
//           return socket;
//         } catch (error) {
//           console.error('❌ Failed to create SockJS connection:', error);
//           throw error;
//         }
//       },
      
//       connectHeaders: {
//         'Authorization': `Bearer ${token}`
//       },
      
//       onConnect: (frame) => {
//         console.log('✅ STOMP CONNECTED SUCCESSFULLY!');
//         console.log('📦 Connection frame:', frame);
//         setConnected(true);
//         setError(null);
//         setAuthError(null);
//         setHasReceivedProgress(false);
//         setLastMessageTime(Date.now());
        
//         // Subscribe to migration progress
//         const subscription = stompClient.subscribe('/topic/migration-progress', (message) => {
//           console.log('📨 Received WebSocket message:', message.body);
//           setHasReceivedProgress(true);
//           setLastMessageTime(Date.now());
          
//           try {
//             const parsedData = parseProgressMessage(message.body);
//             if (parsedData) {
//               updateProgress(parsedData);
//             }
//           } catch (error) {
//             console.error('❌ Error processing message:', error);
//           }
//         });

//         console.log('📡 Subscribed to /topic/migration-progress, subscription:', subscription);
        
//         // Send identification message to get initial progress
//         if (migrationId) {
//           setTimeout(() => {
//             try {
//               stompClient.publish({
//                 destination: '/app/identify',
//                 body: JSON.stringify({ 
//                   migrationId,
//                   table: table ? `${namespace}:${table}` : 'unknown',
//                   collection: `${bucket}.${scope}.${collection}`
//                 })
//               });
//               console.log('📤 Sent identification message for migration:', migrationId);
//             } catch (publishError) {
//               console.error('❌ Failed to send identification message:', publishError);
//             }
//           }, 1000);
//         }
//       },
      
//       onStompError: (frame) => {
//         console.error('❌ STOMP ERROR:', frame);
//         const errorMessage = frame.headers?.message || 'Unknown STOMP error';
        
//         console.error('STOMP Error details:', {
//           command: frame.command,
//           headers: frame.headers,
//           body: frame.body
//         });
        
//         if (errorMessage.includes('JWT') || errorMessage.includes('token') || errorMessage.includes('auth')) {
//           setAuthError('Authentication failed: ' + errorMessage);
//         } else {
//           setError('STOMP connection error: ' + errorMessage);
//         }
//         setConnected(false);
//       },
      
//       onWebSocketError: (error) => {
//         console.error('❌ WebSocket ERROR:', error);
//         console.error('WebSocket error details:', error);
//         setError('WebSocket connection failed: ' + (error.message || 'Unknown error'));
//         setConnected(false);
//       },
      
//       onDisconnect: (frame) => {
//         console.log('🔌 WebSocket disconnected:', frame);
//         setConnected(false);
//       },
      
//       onWebSocketClose: (closeEvent) => {
//         console.log('🔌 WebSocket closed:', closeEvent);
//       },
      
//       debug: (str) => {
//         // Only log debug messages if needed
//         if (str.includes('ERROR') || str.includes('Failed')) {
//           console.error('🐛 STOMP Debug Error:', str);
//         } else if (str.includes('CONNECT') || str.includes('CONNECTED')) {
//           console.log('🐛 STOMP Debug:', str);
//         }
//       },
      
//       // Add connection timeout
//       connectionTimeout: 5000,
      
//       // Add beforeConnect callback
//       beforeConnect: () => {
//         console.log('🔗 Attempting to connect to WebSocket...');
//         return Promise.resolve();
//       }
//     });

//     // Activate the client
//     stompClient.activate();
//     clientRef.current = stompClient;

//     // Cleanup function
//     return () => {
//       console.log('🧹 Cleaning up WebSocket connection');
//       if (clientRef.current) {
//         clientRef.current.deactivate().then(() => {
//           console.log('WebSocket cleanup completed');
//         }).catch(error => {
//           console.error('Error during WebSocket cleanup:', error);
//         });
//         clientRef.current = null;
//       }
//     };
//   }, [
//     showProgress, 
//     migrationStarted, 
//     migrationId, 
//     namespace, 
//     table, 
//     bucket, 
//     scope, 
//     collection, 
//     parseProgressMessage, 
//     updateProgress, 
//     getJwtToken
//   ]);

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
//       setHasReceivedProgress(false);
//       setLastMessageTime(0);
//       setConnectionAttempts(0);
      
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
//       setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
//       setError(null);
//       setAuthError(null);
//     }
//   }, [migrationStarted, migrationId, table, collection]);

//   if (!showProgress) {
//     return null;
//   }

//   // Calculate percentage with STRONG completion detection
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
//   } else {
//     // If no total is known yet, show 0%
//     percent = 0;
//     displayTransferred = 0;
//     displayTotal = 0;
//   }

//   const isCurrentTableInProgress = !currentTableCompleted && 
//                                   (progressData.status === 'IN_PROGRESS' || 
//                                    (actualTransferred > 0 && !isActuallyCompleted));

//   const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

//   // Render migration statuses
//   const renderMigrationStatuses = () => {
//     const statusElements = [];

//     completedTables.forEach(completedTable => {
//       statusElements.push(
//         <div key={completedTable} style={styles.completedStatus}>
//           {completedTable} to {collection} migration done✅ 
//         </div>
//       );
//     });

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
//       <div style={styles.heading}>
//         Migration Progress
//         {/* {table && <div style={styles.subHeading}>Current Table: {table}</div>} */}

//         {pendingTables.length > 0 && pendingTables.map((tableName) => (
//           <div key={tableName} style={styles.inProgressStatus}>
//             {tableName} to {collection} migration in progress... ⏳
//           </div>
//         ))}
//       </div>
     
//       <div style={styles.statusContainer}>
//         {renderMigrationStatuses()}
//       </div>

//       {/* Progress Bar Section - Always show when migration is active */}
//       {migrationStarted && (
//         <div style={styles.progressSection}>
//           <div style={styles.progressBarContainer}>
//             <div
//               style={{
//                 ...styles.progressBarFill,
//                 width: `${percent}%`,
//                 // backgroundColor: progressData.status === 'COMPLETED_WITH_ERRORS' ? '#ff9800' : 
//                 //                percent === 100 ? '#4CAF50' : '#2196F3'
//                  backgroundColor: '#4CAF50' // Always green
//               }}
//             >
              
//             </div>
//           </div>
         
//           <div style={styles.progressInfo}>
//             <strong>
//               {displayTransferred.toLocaleString()} / {displayTotal.toLocaleString()} ({percent}%)
//               {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (Completed with errors)'}
//             </strong>
//           </div>

//           {/* Real-time progress details */}
//           {/* {progressData.status === 'IN_PROGRESS' && actualTotal > 0 && (
//             <div style={styles.realtimeInfo}>
//               <small>
//                 ⚡ Real-time Updates: {hasReceivedProgress ? '✅ Receiving' : '⏳ Waiting'} | 
//                 Speed: {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : 'Calculating...'} | 
//                 Time: {formatDuration(displayTime)} | 
//                 Connection: {connected ? '✅ Connected' : '❌ Disconnected'}
//               </small>
//             </div>
//           )} */}
//         </div>
//       )}

//       {/* Show stats when table is completed */}
//       {(currentTableCompleted || isActuallyCompleted) && (
//         <div style={styles.progressStats}>
//           <div style={styles.summaryBox}>
//             {/* Summary content */}
//           </div>

//           <div style={styles.statsGrid}>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>TOTAL DOCUMENTS</div>
//               <div style={styles.statNumber}>
//                 {displayTotal.toLocaleString()}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}>TIME TAKEN</div>
//               <div style={styles.statNumber}>
//                 {formatDuration(displayTime)}
//               </div>
//             </div>
//             <div style={styles.statCard}>
//               <div style={styles.statLabel}> SPEED</div>
//               <div style={styles.statNumber}>
//                 {progressData.speed > 0 ? `${progressData.speed.toLocaleString()}/s` : '--'}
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

//       {!connected && migrationStarted && !authError && (
//         <div style={styles.connectionStatus}>
//           🔄 Connecting to real-time progress updates... (Attempt {connectionAttempts})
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
//   connectionStatus: {
//     padding: '10px',
//     borderRadius: '4px',
//     marginBottom: '15px',
//     fontWeight: 'bold',
//     textAlign: 'center'
//   },
//   authErrorContainer: {
//     backgroundColor: '#fff3e0',
//     border: '1px solid #ff9800',
//     borderRadius: '4px',
//     padding: '15px',
//     marginBottom: '15px',
//     color: '#e65100'
//   },
//   authErrorText: {
//     fontWeight: 'bold',
//     fontSize: '16px'
//   },
//   authHelp: {
//     fontSize: '14px',
//     marginTop: '8px',
//     color: '#bf360c'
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
//     overflow: 'hidden',
//     position: 'relative'
//   },
//   progressBarFill: {
//     height: '100%',
//     borderRadius: '90px',
//     transition: 'width 0.5s ease-in-out',
//     display: 'flex',
//     alignItems: 'center',
//     justifyContent: 'center',
//     color: 'white',
//     fontSize: '14px',
//     fontWeight: 'bold',
//     minWidth: '60px'
//   },
//   progressInfo: {
//     fontSize: '18px',
//     color: '#333',
//     fontFamily: 'sans-serif',
//     textAlign: 'center',
//     marginBottom: '10px'
//   },
//   realtimeInfo: {
//     fontSize: '12px',
//     color: '#666',
//     fontFamily: 'monospace',
//     backgroundColor: '#f0f0f0',
//     padding: '8px',
//     borderRadius: '4px',
//     marginTop: '10px'
//   },
//   progressStats: {
//     marginTop: '20px',
//     padding: '25px',
//     backgroundColor: '#f8f9fa',
//     borderRadius: '8px',
//     border: '2px solid #4CAF50'
//   },
//   sectionHeading: {
//     fontSize: '22px',
//     fontWeight: 'bold',
//     color: '#2E7D32',
//     marginBottom: '20px',
//     textAlign: 'center'
//   },
//   summaryBox: {
//     display: 'flex',
//     alignItems: 'center',
//     justifyContent: 'center',
//     backgroundColor: '#e8f5e8',
//     padding: '15px',
//     borderRadius: '8px',
//     marginBottom: '20px'
//   },
//   summaryIcon: {
//     fontSize: '24px',
//     marginRight: '15px'
//   },
//   summaryText: {
//     fontSize: '16px',
//     color: '#2E7D32',
//     fontWeight: 'bold'
//   },
//   statsGrid: {
//     display: 'grid',
//     gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
//     gap: '15px',
//     marginBottom: '20px'
//   },
//   statCard: {
//     padding: '20px',
//     borderRadius: '8px',
//     backgroundColor: 'white',
//     boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
//     textAlign: 'center',
//     border: '1px solid #e0e0e0'
//   },
//   statLabel: {
//     fontSize: '14px',
//     color: '#666',
//     marginBottom: '8px',
//     fontWeight: 'bold',
//     textTransform: 'uppercase'
//   },
//   statNumber: {
//     fontSize: '20px',
//     fontWeight: 'bold',
//     color: '#333',
//     fontFamily: 'sans-serif'
//   },
//   warningMessage: {
//     marginTop: '15px',
//     padding: '12px',
//     backgroundColor: '#fff3e0',
//     border: '1px solid #ff9800',
//     borderRadius: '6px',
//     color: '#e65100',
//     fontWeight: 'bold'
//   }
// };

// export default HBaseProgressbar;








import React, { useState, useEffect, useRef, useCallback } from 'react';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';

const WS_CONFIG = {
  brokerURL: 'http://localhost:8080/ws-migration',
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
  pendingTables = [],
  allTables = [] // Add this prop for all tables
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
  
  // Track migration statistics for all tables
  const [migrationStats, setMigrationStats] = useState({
    totalTables: allTables.length,
    completedTables: 0,
    failedTables: 0,
    totalDocuments: 0,
    migratedDocuments: 0,
    totalTime: 0,
    averageSpeed: 0
  });

  // Track individual table statistics
  const [tableStats, setTableStats] = useState({});

  // Refs for instant updates and message tracking
  const progressRef = useRef(progressData);
  const lastMessageRef = useRef(null);
  const clientRef = useRef(null);
  const hasNotifiedCompletion = useRef(false);
  const currentTableStartTimeRef = useRef(null);
  const lastUpdateTimeRef = useRef(0);
  const lastTransferredRef = useRef(0);
  const isUpdatingRef = useRef(false);
  const hasShownStartingMessage = useRef(false);
  const hasShownInProgressMessage = useRef(false);
  const migrationSessionRef = useRef(null);

  // Track WebSocket message reception
  const [hasReceivedProgress, setHasReceivedProgress] = useState(false);
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const [connectionAttempts, setConnectionAttempts] = useState(0);

  // JWT Token Management
  const [jwtToken, setJwtToken] = useState(null);
  const [authError, setAuthError] = useState(null);

  // Get JWT Token from storage
  const getJwtToken = useCallback(() => {
    try {
      const token = 
        localStorage.getItem('jwtToken') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('jwtToken') ||
        sessionStorage.getItem('token');
      
      if (!token) {
        console.warn('No JWT token found in storage');
        setAuthError('Authentication required. Please login first.');
        return null;
      }
      
      console.log('JWT token found:', token.substring(0, 20) + '...');
      return token;
    } catch (error) {
      console.error('Error retrieving JWT token:', error);
      setAuthError('Failed to retrieve authentication token');
      return null;
    }
  }, []);

  // Format time as SECONDS only
  const formatDuration = (ms) => {
    if (!ms || ms === 0) return '0s';
    const seconds = Math.round(ms / 1000);
    return `${seconds}s`;
  };

  // Format time for display (minutes and seconds)
  const formatTimeDisplay = (ms) => {
    if (!ms || ms === 0) return '0s';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${remainingSeconds}s`;
  };

  // Safe number conversion
  const safeNumber = useCallback((val) => {
    if (val === null || val === undefined) return 0;
    if (typeof val === 'string') {
      const noComma = val.replace(/,/g, '');
      const parsed = parseInt(noComma, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    if (typeof val === 'number') {
      return val;
    }
    return 0;
  }, []);

  // Update overall migration statistics
  const updateMigrationStats = useCallback((completedTable, stats) => {
    setTableStats(prev => ({
      ...prev,
      [completedTable]: {
        ...stats,
        completedAt: new Date().toLocaleTimeString()
      }
    }));

    setMigrationStats(prev => {
      const completedCount = Object.keys(tableStats).length + 1;
      const failedCount = stats.status === 'COMPLETED_WITH_ERRORS' ? prev.failedTables + 1 : prev.failedTables;
      
      const totalDocs = prev.totalDocuments + stats.currentTotal;
      const migratedDocs = prev.migratedDocuments + stats.transferred;
      const totalTime = prev.totalTime + stats.durationMs;
      
      const averageSpeed = completedCount > 0 ? Math.round(migratedDocs / (totalTime / 1000)) : 0;

      return {
        totalTables: allTables.length,
        completedTables: completedCount,
        failedTables: failedCount,
        totalDocuments: totalDocs,
        migratedDocuments: migratedDocs,
        totalTime: totalTime,
        averageSpeed: averageSpeed
      };
    });
  }, [allTables.length, tableStats]);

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
    }
  }, [table, collection]);

  // Stable UI update without blinking
  const stableUIUpdate = useCallback((newData) => {
    if (isUpdatingRef.current) return;
    
    isUpdatingRef.current = true;
    
    progressRef.current = newData;
    lastMessageRef.current = newData;
    
    setProgressData(newData);
    
    updateStatusMessage(newData.status, newData.transferred, newData.currentTotal);
    
    lastUpdateTimeRef.current = Date.now();
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, [updateStatusMessage]);

  // Enhanced message parsing with safe number conversion
  const parseProgressMessage = useCallback((message) => {
    try {
      console.log('📨 Raw WebSocket message:', message);
      
      let parsedData;
      
      if (typeof message === 'string') {
        try {
          parsedData = JSON.parse(message);
        } catch (e) {
          console.log('Message is not JSON, treating as text:', message);
          return parseTextMessage(message);
        }
      } else if (typeof message === 'object') {
        parsedData = message;
      } else {
        return parseTextMessage(message);
      }
      
      const transferred = safeNumber(
        parsedData.transferred || 
        parsedData.migratedCount || 
        parsedData.processed || 
        parsedData.successCount ||
        parsedData.currentSuccessCount ||
        0
      );
      
      const total = safeNumber(
        parsedData.total || 
        parsedData.totalCount || 
        parsedData.currentTotal || 
        parsedData.expected || 
        parsedData.totalRecords ||
        parsedData.originalTotal ||
        0
      );
      
      const originalTotal = safeNumber(parsedData.originalTotal || total);
      
      let status = 'UNKNOWN';
      const statusStr = (parsedData.status || '').toUpperCase();
      
      if (statusStr.includes('COMPLETED') || statusStr.includes('FINISHED') || statusStr.includes('DONE')) {
        status = 'COMPLETED';
      } else if (statusStr.includes('COMPLETED_WITH_ERRORS')) {
        status = 'COMPLETED_WITH_ERRORS';
      } else if (statusStr.includes('ACTIVE') || statusStr.includes('IN_PROGRESS') || statusStr.includes('STARTING') || statusStr.includes('PROCESSING') || statusStr.includes('RUNNING')) {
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
        total,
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
      total,
      originalTotal: total,
      status,
      speed,
      durationMs
    };
  }, [safeNumber]);

  // Stable progress update with FORCED completion detection
  const updateProgress = useCallback((newData) => {
    if (migrationSessionRef.current !== migrationId) {
      console.log('Ignoring message from previous migration session');
      return;
    }

    if (newData.transferred > lastTransferredRef.current) {
      lastTransferredRef.current = newData.transferred;
    }

    const isTableDone = 
      newData.status === 'COMPLETED' || 
      newData.status === 'COMPLETED_WITH_ERRORS' ||
      (newData.total > 0 && newData.transferred >= newData.total);

    console.log('🔄 Progress update:', {
      transferred: newData.transferred,
      total: newData.total,
      status: newData.status,
      isTableDone: isTableDone
    });

    if (isTableDone && !currentTableCompleted) {
      console.log('✅ FORCING COMPLETION STATE');
      
      const completedData = {
        ...newData,
        transferred: newData.total,
        status: newData.status === 'COMPLETED_WITH_ERRORS' ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
      };

      stableUIUpdate(completedData);
      setCurrentTableCompleted(true);
      setShowStats(true);
      
      // Update migration statistics when table completes
      if (table) {
        updateMigrationStats(table, {
          table: table,
          collection: collection,
          transferred: completedData.total,
          currentTotal: completedData.total,
          originalTotal: completedData.originalTotal,
          speed: completedData.speed,
          durationMs: completedData.durationMs,
          status: completedData.status
        });
      }
      
      if (typeof onMigrationEnd === 'function') {
        console.log('📞 Immediately calling onMigrationEnd from updateProgress');
        const finalStats = {
          table: table,
          collection: collection,
          transferred: completedData.total,
          currentTotal: completedData.total,
          originalTotal: completedData.originalTotal,
          speed: completedData.speed,
          durationMs: completedData.durationMs,
          completedAt: new Date().toLocaleTimeString()
        };
        onMigrationEnd(completedData.status, finalStats);
        hasNotifiedCompletion.current = true;
      } else {
        console.error('❌ onMigrationEnd is not a function');
      }
      
    } else if (!isTableDone) {
      stableUIUpdate(newData);
      
      if (currentTableCompleted) {
        setCurrentTableCompleted(false);
        setShowStats(false);
        hasNotifiedCompletion.current = false;
      }
    }
  }, [stableUIUpdate, currentTableCompleted, migrationId, table, collection, onMigrationEnd, updateMigrationStats]);

  // FIXED: Completion detection - call onMigrationEnd for EACH completed table
  useEffect(() => {
    console.log('🔍 [COMPLETION CHECK]', {
      currentTableCompleted,
      pendingTablesLength: pendingTables.length,
      table,
      hasNotified: hasNotifiedCompletion.current,
      onMigrationEndType: typeof onMigrationEnd
    });

    if (currentTableCompleted && table && lastMessageRef.current && !hasNotifiedCompletion.current) {
      const finalStats = {
        table: table,
        collection: collection,
        transferred: lastMessageRef.current.total,
        currentTotal: lastMessageRef.current.total,
        originalTotal: lastMessageRef.current.originalTotal,
        speed: lastMessageRef.current.speed,
        durationMs: lastMessageRef.current.durationMs,
        completedAt: new Date().toLocaleTimeString()
      };
      
      console.log('🎉 [COMPLETION] Table migration completed, calling onMigrationEnd:', finalStats);
      
      hasNotifiedCompletion.current = true;
      if (typeof onMigrationEnd === 'function') {
        onMigrationEnd('COMPLETED', finalStats);
      } else {
        console.error('❌ onMigrationEnd is not a function');
      }
    }

    const allDone = currentTableCompleted && pendingTables.length === 0;
    setAllTablesCompleted(allDone);
    
  }, [currentTableCompleted, pendingTables.length, table, collection, onMigrationEnd]);

  // WebSocket connection with JWT
  useEffect(() => {
    if (!showProgress || !migrationStarted) {
      if (clientRef.current) {
        console.log('🛑 Disconnecting WebSocket - migration not started');
        clientRef.current.deactivate().then(() => {
          console.log('WebSocket deactivated');
        });
        setConnected(false);
        setHasReceivedProgress(false);
      }
      return;
    }

    if (clientRef.current && clientRef.current.connected) {
      console.log('⚠️ WebSocket already connected, skipping new connection');
      return;
    }

    const token = getJwtToken();
    if (!token) {
      console.error('❌ No JWT token found for WebSocket connection');
      setError('Authentication required. Please login first.');
      return;
    }

    console.log('🔄 Starting WebSocket connection...');
    setConnectionAttempts(prev => prev + 1);

    const stompClient = new Client({
      brokerURL: WS_CONFIG.brokerURL,
      reconnectDelay: WS_CONFIG.reconnectDelay,
      heartbeatIncoming: WS_CONFIG.heartbeatIncoming,
      heartbeatOutgoing: WS_CONFIG.heartbeatOutgoing,
      
      webSocketFactory: () => {
        console.log('🔌 Creating SockJS connection...');
        try {
          const socket = new SockJS(WS_CONFIG.brokerURL);
          
          socket.onopen = () => {
            console.log('✅ SockJS connection opened successfully');
          };
          
          socket.onclose = (event) => {
            console.log('🔌 SockJS connection closed:', event);
          };
          
          socket.onerror = (error) => {
            console.error('❌ SockJS error:', error);
          };
          
          return socket;
        } catch (error) {
          console.error('❌ Failed to create SockJS connection:', error);
          throw error;
        }
      },
      
      connectHeaders: {
        'Authorization': `Bearer ${token}`
      },
      
      onConnect: (frame) => {
        console.log('✅ STOMP CONNECTED SUCCESSFULLY!');
        setConnected(true);
        setError(null);
        setAuthError(null);
        setHasReceivedProgress(false);
        setLastMessageTime(Date.now());
        
        const subscription = stompClient.subscribe('/topic/migration-progress', (message) => {
          console.log('📨 Received WebSocket message:', message.body);
          setHasReceivedProgress(true);
          setLastMessageTime(Date.now());
          
          try {
            const parsedData = parseProgressMessage(message.body);
            if (parsedData) {
              updateProgress(parsedData);
            }
          } catch (error) {
            console.error('❌ Error processing message:', error);
          }
        });

        console.log('📡 Subscribed to /topic/migration-progress');
        
        if (migrationId) {
          setTimeout(() => {
            try {
              stompClient.publish({
                destination: '/app/identify',
                body: JSON.stringify({ 
                  migrationId,
                  table: table ? `${namespace}:${table}` : 'unknown',
                  collection: `${bucket}.${scope}.${collection}`
                })
              });
              console.log('📤 Sent identification message for migration:', migrationId);
            } catch (publishError) {
              console.error('❌ Failed to send identification message:', publishError);
            }
          }, 1000);
        }
      },
      
      onStompError: (frame) => {
        console.error('❌ STOMP ERROR:', frame);
        const errorMessage = frame.headers?.message || 'Unknown STOMP error';
        
        if (errorMessage.includes('JWT') || errorMessage.includes('token') || errorMessage.includes('auth')) {
          setAuthError('Authentication failed: ' + errorMessage);
        } else {
          setError('STOMP connection error: ' + errorMessage);
        }
        setConnected(false);
      },
      
      onWebSocketError: (error) => {
        console.error('❌ WebSocket ERROR:', error);
        setError('WebSocket connection failed: ' + (error.message || 'Unknown error'));
        setConnected(false);
      },
      
      onDisconnect: (frame) => {
        console.log('🔌 WebSocket disconnected:', frame);
        setConnected(false);
      },
      
      debug: (str) => {
        if (str.includes('ERROR') || str.includes('Failed')) {
          console.error('🐛 STOMP Debug Error:', str);
        } else if (str.includes('CONNECT') || str.includes('CONNECTED')) {
          console.log('🐛 STOMP Debug:', str);
        }
      },
      
      connectionTimeout: 5000,
      
      beforeConnect: () => {
        console.log('🔗 Attempting to connect to WebSocket...');
        return Promise.resolve();
      }
    });

    stompClient.activate();
    clientRef.current = stompClient;

    return () => {
      console.log('🧹 Cleaning up WebSocket connection');
      if (clientRef.current) {
        clientRef.current.deactivate().then(() => {
          console.log('WebSocket cleanup completed');
        }).catch(error => {
          console.error('Error during WebSocket cleanup:', error);
        });
        clientRef.current = null;
      }
    };
  }, [
    showProgress, 
    migrationStarted, 
    migrationId, 
    namespace, 
    table, 
    bucket, 
    scope, 
    collection, 
    parseProgressMessage, 
    updateProgress, 
    getJwtToken
  ]);

  // Reset when migration starts
  useEffect(() => {
    if (migrationStarted && migrationId) {
      console.log('🔄 Migration started, resetting progress for migration:', migrationId);
      
      migrationSessionRef.current = migrationId;
      
      currentTableStartTimeRef.current = Date.now();
      lastUpdateTimeRef.current = 0;
      lastTransferredRef.current = 0;
      isUpdatingRef.current = false;
      hasShownStartingMessage.current = false;
      hasShownInProgressMessage.current = false;
      hasNotifiedCompletion.current = false;
      setHasReceivedProgress(false);
      setLastMessageTime(0);
      setConnectionAttempts(0);
      
      // Reset migration stats
      setMigrationStats({
        totalTables: allTables.length,
        completedTables: 0,
        failedTables: 0,
        totalDocuments: 0,
        migratedDocuments: 0,
        totalTime: 0,
        averageSpeed: 0
      });
      setTableStats({});
      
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
      setCurrentStatusMessage(`${table} to ${collection} migration starting... 🔄`);
      setError(null);
      setAuthError(null);
    }
  }, [migrationStarted, migrationId, table, collection, allTables.length]);

  if (!showProgress) {
    return null;
  }

  // Calculate percentage with STRONG completion detection
  const actualTransferred = progressData.transferred;
  const actualTotal = progressData.currentTotal;
  
  let percent = 0;
  let displayTransferred = actualTransferred;
  let displayTotal = actualTotal;

  const isActuallyCompleted = 
    progressData.status === 'COMPLETED' || 
    progressData.status === 'COMPLETED_WITH_ERRORS' ||
    currentTableCompleted ||
    (actualTotal > 0 && actualTransferred >= actualTotal);

  if (isActuallyCompleted) {
    percent = 100;
    displayTransferred = actualTotal;
    displayTotal = actualTotal;
  } else if (actualTotal > 0) {
    percent = Math.min(99, Math.round((actualTransferred / actualTotal) * 100));
    displayTransferred = actualTransferred;
    displayTotal = actualTotal;
  } else {
    percent = 0;
    displayTransferred = 0;
    displayTotal = 0;
  }

  const isCurrentTableInProgress = !currentTableCompleted && 
                                  (progressData.status === 'IN_PROGRESS' || 
                                   (actualTransferred > 0 && !isActuallyCompleted));

  const displayTime = progressData.durationMs > 0 ? progressData.durationMs : 0;

  // Render migration statuses
  const renderMigrationStatuses = () => {
    const statusElements = [];

    completedTables.forEach(completedTable => {
      statusElements.push(
        <div key={completedTable} style={styles.completedStatus}>
          {completedTable} to {collection} migration done✅ 
        </div>
      );
    });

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

  // Render overall migration summary
  const renderMigrationSummary = () => {
    const completedCount = Object.keys(tableStats).length;
    const progressPercent = allTables.length > 0 ? Math.round((completedCount / allTables.length) * 100) : 0;

    return (
      <div style={styles.summaryContainer}>
        <div style={styles.summaryHeader}>
          <h3 style={styles.summaryTitle}>Migration Summary</h3>
          <div style={styles.overallProgress}>
            Overall Progress: {completedCount}/{allTables.length} tables ({progressPercent}%)
          </div>
        </div>

        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>TOTAL TABLES</div>
            <div style={styles.statNumber}>{allTables.length}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>COMPLETED</div>
            <div style={styles.statNumber}>{completedCount}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>FAILED</div>
            <div style={styles.statNumber}>{migrationStats.failedTables}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>TOTAL DOCUMENTS</div>
            <div style={styles.statNumber}>{migrationStats.totalDocuments.toLocaleString()}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>MIGRATED DOCUMENTS</div>
            <div style={styles.statNumber}>{migrationStats.migratedDocuments.toLocaleString()}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>TOTAL TIME</div>
            <div style={styles.statNumber}>{formatTimeDisplay(migrationStats.totalTime)}</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>AVERAGE SPEED</div>
            <div style={styles.statNumber}>
              {migrationStats.averageSpeed > 0 ? `${migrationStats.averageSpeed.toLocaleString()}/s` : '--'}
            </div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statLabel}>SUCCESS RATE</div>
            <div style={styles.statNumber}>
              {allTables.length > 0 ? Math.round(((allTables.length - migrationStats.failedTables) / allTables.length) * 100) : 0}%
            </div>
          </div>
        </div>

        {/* Individual Table Statistics */}
        {Object.keys(tableStats).length > 0 && (
          <div style={styles.tableDetails}>
            <h4 style={styles.detailsTitle}>Table Details</h4>
            <div style={styles.tableStatsGrid}>
              {Object.entries(tableStats).map(([tableName, stats]) => (
                <div key={tableName} style={styles.tableStatCard}>
                  <div style={styles.tableName}>{tableName}</div>
                  <div style={styles.tableDetailsRow}>
                    <span>Documents:</span>
                    <span>{stats.currentTotal.toLocaleString()}</span>
                  </div>
                  <div style={styles.tableDetailsRow}>
                    <span>Time:</span>
                    <span>{formatTimeDisplay(stats.durationMs)}</span>
                  </div>
                  <div style={styles.tableDetailsRow}>
                    <span>Speed:</span>
                    <span>{stats.speed > 0 ? `${stats.speed.toLocaleString()}/s` : '--'}</span>
                  </div>
                  <div style={{
                    ...styles.statusBadge,
                    backgroundColor: stats.status === 'COMPLETED_WITH_ERRORS' ? '#ff9800' : '#4CAF50'
                  }}>
                    {stats.status === 'COMPLETED_WITH_ERRORS' ? 'Completed with Errors' : 'Completed'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <div style={styles.heading}>
        Migration Progress
        {pendingTables.length > 0 && pendingTables.map((tableName) => (
          <div key={tableName} style={styles.inProgressStatus}>
            {tableName} to {collection} migration in progress... ⏳
          </div>
        ))}
      </div>
     
      <div style={styles.statusContainer}>
        {renderMigrationStatuses()}
      </div>

      {/* Progress Bar Section - Always show when migration is active */}
      {migrationStarted && (
        <div style={styles.progressSection}>
          <div style={styles.progressBarContainer}>
            <div
              style={{
                ...styles.progressBarFill,
                width: `${percent}%`,
                backgroundColor: '#4CAF50'
              }}
            />
          </div>
         
          <div style={styles.progressInfo}>
            <strong>
              {displayTransferred.toLocaleString()} / {displayTotal.toLocaleString()} ({percent}%)
              {progressData.status === 'COMPLETED_WITH_ERRORS' && ' (Completed with errors)'}
            </strong>
          </div>
        </div>
      )}

      {/* Show overall migration summary when tables are completed */}
      {(currentTableCompleted || isActuallyCompleted || Object.keys(tableStats).length > 0) && (
        <div style={styles.progressStats}>
          {renderMigrationSummary()}
        </div>
      )}

      {!connected && migrationStarted && !authError && (
        <div style={styles.connectionStatus}>
          🔄 Connecting to real-time progress updates... (Attempt {connectionAttempts})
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
  connectionStatus: {
    padding: '10px',
    borderRadius: '4px',
    marginBottom: '15px',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  heading: {
    fontSize: '24px',
    color: '#333',
    marginBottom: '10px'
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
    padding: '10px',
    margin: '5px 0',
    backgroundColor: '#f8f9fa',
    borderRadius: '6px',
    display: 'block'
  },
  waitingStatus: {
    fontSize: '18px',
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
    borderRadius: '90px',
    marginBottom: '10px',
    height: '35px',
    overflow: 'hidden',
    position: 'relative'
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '90px',
    transition: 'width 0.5s ease-in-out',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontSize: '14px',
    fontWeight: 'bold',
    minWidth: '60px'
  },
  progressInfo: {
    fontSize: '18px',
    color: '#333',
    fontFamily: 'sans-serif',
    textAlign: 'center',
    marginBottom: '10px'
  },
  progressStats: {
    marginTop: '20px',
    padding: '25px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    border: '2px solid #4CAF50'
  },
  summaryContainer: {
    textAlign: 'left'
  },
  summaryHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    borderBottom: '2px solid #4CAF50',
    paddingBottom: '10px'
  },
  summaryTitle: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#2E7D32',
    margin: 0
  },
  overallProgress: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    backgroundColor: '#e8f5e8',
    padding: '8px 15px',
    borderRadius: '20px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '30px'
  },
  statCard: {
    padding: '20px',
    borderRadius: '8px',
    backgroundColor: 'white',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    textAlign: 'center',
    border: '1px solid #e0e0e0'
  },
  statLabel: {
    fontSize: '12px',
    color: '#666',
    marginBottom: '8px',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  statNumber: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'sans-serif'
  },
  tableDetails: {
    marginTop: '20px'
  },
  detailsTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '15px',
    textAlign: 'center'
  },
  tableStatsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '15px'
  },
  tableStatCard: {
    padding: '15px',
    borderRadius: '8px',
    backgroundColor: 'white',
    boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
    border: '1px solid #e0e0e0',
    textAlign: 'left'
  },
  tableName: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '10px',
    borderBottom: '1px solid #eee',
    paddingBottom: '5px'
  },
  tableDetailsRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    marginBottom: '5px',
    color: '#666'
  },
  statusBadge: {
    display: 'inline-block',
    padding: '4px 8px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'white',
    marginTop: '10px'
  }
};

export default HBaseProgressbar;






