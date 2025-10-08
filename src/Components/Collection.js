// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import { useNavigate } from "react-router-dom";
// import './Collection.css';
// import Migrationwebsocket from './Migrationwebsocket';
// import React, { useState, useEffect, useMemo, useRef } from 'react';
// import UnifiedFunctionTransfer from './Function';
// import FunctionProgressbar from './FunctionProgressbar';

// const API_BASE = 'http://localhost:8080/api/transfer';

// const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

// export default function Collection() {
//   const { getAccessTokenSilently } = useAuth0();
//   const navigate = useNavigate();

//   // Use refs to track user selections without causing re-renders
//   const userSelectedDatabase = useRef('');
//   const userSelectedBucket = useRef('');
//   const userSelectedScope = useRef('');

//   // MongoDB State
//   const [databases, setDatabases] = useState([]);
//   const [selectedDatabase, setSelectedDatabase] = useState('');
//   const [collections, setCollections] = useState(['All']);
//   const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
//   const [mongoSearchTerm, setMongoSearchTerm] = useState('');

//   // Couchbase State
//   const [buckets, setBuckets] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [scopes, setScopes] = useState([]);
//   const [selectedScope, setSelectedScope] = useState('');
//   const [couchCollections, setCouchCollections] = useState(['All']);
//   const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
//   const [couchSearchTerm, setCouchSearchTerm] = useState('');

//   // Status / errors
//   const [error, setError] = useState(null);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [lastRefresh, setLastRefresh] = useState(new Date());
//   const [migrationStarted, setMigrationStarted] = useState(false);
//   const [migrationCompleted, setMigrationCompleted] = useState(false);

//   // Migration progress tracking
//   const [migrationQueue, setMigrationQueue] = useState([]);
//   const [currentMigrationIndex, setCurrentMigrationIndex] = useState(0);
//   const [migrationLogs, setMigrationLogs] = useState([]);
  
//   // Function migration state
//   const [showMigrationFunctions, setShowMigrationFunctions] = useState(false);
//   const [isFunctionMigrating, setIsFunctionMigrating] = useState(false);
//   const [functionMigrationProgress, setFunctionMigrationProgress] = useState(0);
//   const [functionMigrationLogs, setFunctionMigrationLogs] = useState([]);
//   const [functionMigrationCompleted, setFunctionMigrationCompleted] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { Authorization: `Bearer ${token}` };
//   };

//   // Update refs when user makes selections
//   useEffect(() => {
//     if (selectedDatabase) {
//       userSelectedDatabase.current = selectedDatabase;
//     }
//   }, [selectedDatabase]);

//   useEffect(() => {
//     if (selectedBucket) {
//       userSelectedBucket.current = selectedBucket;
//     }
//   }, [selectedBucket]);

//   useEffect(() => {
//     if (selectedScope) {
//       userSelectedScope.current = selectedScope;
//     }
//   }, [selectedScope]);

//   // Auto-refresh MongoDB + Couchbase metadata - FIXED VERSION
//   useEffect(() => {
//     if (isMigrating) return;
    
//     const refreshData = async () => {
//       try {
//         setIsLoading(true);
//         const headers = await getAuthHeader();

//         // Get databases but preserve user selection
//         const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
//         if (Array.isArray(dbRes.data)) {
//           setDatabases(dbRes.data);
          
//           // Only set default if no selection has been made yet
//           if (!userSelectedDatabase.current && dbRes.data.length) {
//             const newSelection = dbRes.data[0];
//             setSelectedDatabase(newSelection);
//             userSelectedDatabase.current = newSelection;
//           }
//           // If user has made a selection, keep it even if it's not in the new list
//           else if (userSelectedDatabase.current && !dbRes.data.includes(userSelectedDatabase.current)) {
//             // If the user's selection is no longer available, reset to first available
//             const newSelection = dbRes.data.length ? dbRes.data[0] : '';
//             setSelectedDatabase(newSelection);
//             userSelectedDatabase.current = newSelection;
//           }
//           // Otherwise, maintain the user's selection
//           else if (userSelectedDatabase.current) {
//             setSelectedDatabase(userSelectedDatabase.current);
//           }
//         }

//         // Get buckets but preserve user selection
//         const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
//         const bucketList = bucketRes.data?.buckets || [];
//         setBuckets(bucketList);
        
//         // Only set default if no selection has been made yet
//         if (!userSelectedBucket.current && bucketList.length) {
//           const newSelection = bucketList[0];
//           setSelectedBucket(newSelection);
//           userSelectedBucket.current = newSelection;
//         }
//         // If user has made a selection, keep it even if it's not in the new list
//         else if (userSelectedBucket.current && !bucketList.includes(userSelectedBucket.current)) {
//           // If the user's selection is no longer available, reset to first available
//           const newSelection = bucketList.length ? bucketList[0] : '';
//           setSelectedBucket(newSelection);
//           userSelectedBucket.current = newSelection;
//         }
//         // Otherwise, maintain the user's selection
//         else if (userSelectedBucket.current) {
//           setSelectedBucket(userSelectedBucket.current);
//         }
        
//         setLastRefresh(new Date());
//       } catch (e) {
//         setError('Failed to refresh data');
//         console.error('Auto-refresh error:', e);
//       } finally {
//         setIsLoading(false);
//       }
//     };
    
//     refreshData();
//     const interval = setInterval(refreshData, 10000);
//     return () => clearInterval(interval);
//   }, [isMigrating]);

//   // Fetch MongoDB collections when selectedDatabase changes
//   useEffect(() => {
//     if (!selectedDatabase) return;
//     const fetchCollections = async () => {
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(
//           `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
//           { headers }
//         );
//         if (Array.isArray(res.data)) {
//           setCollections(prependAll(res.data));
//         }
//       } catch (e) {
//         setError('Failed to refresh collections');
//         console.error('Failed to refresh collections:', e);
//       }
//     };
//     fetchCollections();
//     const interval = setInterval(fetchCollections, 5000);
//     return () => clearInterval(interval);
//   }, [selectedDatabase]);

//   // Fetch Couchbase scopes and collections when selectedBucket changes
//   useEffect(() => {
//     if (!selectedBucket) return;
//     const fetchBucketData = async () => {
//       try {
//         const headers = await getAuthHeader();
//         await axios.post(
//           `${API_BASE}/select-bucket`,
//           null,
//           { headers, params: { bucketName: selectedBucket } }
//         );
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
//         if (res.data && typeof res.data === 'object') {
//           const mapping = res.data;
//           const scopeList = Object.keys(mapping);
//           setScopes(scopeList);
          
//           // Only set default scope if no selection has been made yet
//           if (!userSelectedScope.current && scopeList.length) {
//             const newSelection = scopeList[0];
//             setSelectedScope(newSelection);
//             userSelectedScope.current = newSelection;
//           }
//           // If user has made a selection, keep it even if it's not in the new list
//           else if (userSelectedScope.current && !scopeList.includes(userSelectedScope.current)) {
//             // If the user's selection is no longer available, reset to first available
//             const newSelection = scopeList.length ? scopeList[0] : '';
//             setSelectedScope(newSelection);
//             userSelectedScope.current = newSelection;
//           }
//           // Otherwise, maintain the user's selection
//           else if (userSelectedScope.current) {
//             setSelectedScope(userSelectedScope.current);
//           }
          
//           const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
//           if (activeScope) {
//             setCouchCollections(prependAll(mapping[activeScope] || []));
//           }
//         }
//       } catch (e) {
//         setError('Failed to refresh bucket data');
//         console.error('Failed to refresh bucket data:', e);
//       }
//     };
//     fetchBucketData();
//   }, [selectedBucket]);

//   // Fetch Couchbase collections for scope change
//   useEffect(() => {
//     if (!selectedScope || !selectedBucket) return;
//     const fetchScopeCollections = async () => {
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
//         if (res.data && typeof res.data === 'object') {
//           setCouchCollections(prependAll(res.data[selectedScope] || []));
//         }
//       } catch (e) {
//         setError('Failed to refresh collections for scope');
//         console.error('Failed to refresh collections for scope:', e);
//       }
//     };
//     fetchScopeCollections();
//   }, [selectedScope, selectedBucket]);

//   // Filters
//   const filteredMongoCollections = useMemo(() =>
//     collections.filter(c => c.toLowerCase().includes(mongoSearchTerm.toLowerCase())),
//     [collections, mongoSearchTerm]
//   );
//   const filteredCouchCollections = useMemo(() =>
//     couchCollections.filter(c => c.toLowerCase().includes(couchSearchTerm.toLowerCase())),
//     [couchCollections, couchSearchTerm]
//   );

//   // Mongo toggle
//   const toggleMongoCollection = (col) => {
//     if (col === 'All') {
//       if (selectedMongoCollections.includes('All')) {
//         setSelectedMongoCollections([]);
//       } else {
//         setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedMongoCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
//         if (withoutAll.includes(col)) {
//           const newSelection = withoutAll.filter((c) => c !== col);
//           return newSelection.length === 0 ? ['All'] : newSelection;
//         } else {
//           const newSelection = [...withoutAll, col];
//           return newSelection.length === collections.filter(c => c !== 'All').length
//             ? ['All']
//             : newSelection;
//         }
//       });
//     }
//   };

//   // Couch toggle
//   const toggleCouchCollection = (col) => {
//     if (col === 'All') {
//       if (selectedCouchCollections.includes('All')) {
//         setSelectedCouchCollections([]);
//       } else {
//         setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedCouchCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
//         if (withoutAll.includes(col)) {
//           const newSelection = withoutAll.filter((c) => c !== col);
//           return newSelection.length === 0 ? ['All'] : newSelection;
//         } else {
//           const newSelection = [...withoutAll, col];
//           return newSelection.length === couchCollections.filter(c => c !== 'All').length
//             ? ['All']
//             : newSelection;
//         }
//       });
//     }
//   };

//   // Effective sets
//   const effectiveMongoCollections = useMemo(() =>
//     selectedMongoCollections.includes('All')
//       ? collections.filter((c) => c !== 'All')
//       : selectedMongoCollections,
//     [selectedMongoCollections, collections]
//   );

//   const effectiveCouchCollections = useMemo(() =>
//     selectedCouchCollections.includes('All')
//       ? couchCollections.filter((c) => c !== 'All')
//       : selectedCouchCollections,
//     [selectedCouchCollections, couchCollections]
//   );

//   // Data Migration Runner
//   const handleMigrate = async () => {
//     setError(null);

//     if (!selectedDatabase) {
//       setError('Please select a MongoDB database');
//       return;
//     }
//     if (!effectiveMongoCollections.length) {
//       setError('Please select at least one MongoDB collection');
//       return;
//     }
//     if (!selectedBucket) {
//       setError('Please select a Couchbase bucket');
//       return;
//     }
//     if (!selectedScope) {
//       setError('Please select a Couchbase scope');
//       return;
//     }
//     if (!effectiveCouchCollections.length) {
//       setError('Please select at least one Couchbase collection');
//       return;
//     }

//     const batchQueue = effectiveMongoCollections.flatMap(mongoCol =>
//       effectiveCouchCollections.map(couchCol => ({
//         source: { database: selectedDatabase, collection: mongoCol },
//         target: { bucket: selectedBucket, scope: selectedScope, collection: couchCol },
//       }))
//     );

//     setMigrationQueue(batchQueue);
//     setCurrentMigrationIndex(0);
//     setMigrationStarted(true);
//     setIsMigrating(true);
//     setMigrationCompleted(false);
//     setMigrationLogs([]);

//     const tokenHeader = await getAuthHeader();

//     try {
//       for (let i = 0; i < batchQueue.length; i++) {
//         setCurrentMigrationIndex(i);
//         const task = batchQueue[i];

//         // Add "in progress" log
//         setMigrationLogs(prev => [...prev, `${task.source.collection} → ${task.target.collection} migration in progress... ⏳`]);

//         const payload = {
//           mongoDatabase: task.source.database,
//           mongoCollection: task.source.collection,
//           bucketName: task.target.bucket,
//           scopeName: task.target.scope,
//           collectionName: task.target.collection,
//         };

//         try {
//           await axios.post(`${API_BASE}/transfer`, payload, {
//             headers: {
//               ...tokenHeader,
//               'Content-Type': 'application/json',
//             },
//           });

//           // Replace "in progress..." with "done ✅"
//           setMigrationLogs(prev => {
//             const updated = [...prev];
//             updated[updated.length - 1] = `${task.source.collection} → ${task.target.collection} migration done ✅`;
//             return updated;
//           });

//         } catch (e) {
//           console.error(`Failed to migrate: ${task.source.collection} → ${task.target.collection}`, e);

//           // Replace last one with failed ❌
//           setMigrationLogs(prev => {
//             const updated = [...prev];
//             updated[updated.length - 1] = `${task.source.collection} → ${task.target.collection} FAILED ❌`;
//             return updated;
//           });
//         }
//       }
//     } finally {
//       setIsMigrating(false);
//       setMigrationCompleted(true);
//     }
//   };

//   return (
//     <div className="migration-container">
//       <div className="migration-header">
//         {/* <h1>Database Migration Dashboard</h1> */}
//         <div className="last-refresh">
//           {/* Last refreshed: {lastRefresh.toLocaleTimeString()} */}
//         </div>
//       </div>

//       {!showMigrationFunctions ? (
//         // Show collection selection UI
//         <div className="migration-content">
//           <div className="database-panels">
//             {/* MongoDB */}
//             <div className="database-panel mongo-panel">
//               <div className="panel-header">
//                 <h2>Source: MongoDB</h2>
//               </div>
//               <div className="form-group">
//                 <label>Database</label>
//                 <select
//                   value={selectedDatabase}
//                   onChange={(e) => {
//                     setSelectedDatabase(e.target.value);
//                     userSelectedDatabase.current = e.target.value;
//                   }}
//                   disabled={isLoading || isMigrating}
//                 >
//                   {databases.map((db) => (
//                     <option key={db} value={db}>{db}</option>
//                   ))}
//                 </select>
//               </div>
//               <div className="form-group">
//                 <label>Collections</label>
//                 <div className="search-box">
//                   <input
//                     type="text"
//                     placeholder="Search collections..."
//                     value={mongoSearchTerm}
//                     onChange={(e) => setMongoSearchTerm(e.target.value)}
//                     disabled={isMigrating}
//                   />
//                 </div>
//                 <div className="collections-list">
//                   {filteredMongoCollections.map((col) => (
//                     <div key={col} className="collection-item">
//                       <label>
//                         <input
//                           type="checkbox"
//                           checked={selectedMongoCollections.includes(col)}
//                           onChange={() => toggleMongoCollection(col)}
//                           disabled={isMigrating}
//                         />
//                         <span>{col}</span>
//                       </label>
//                     </div>
//                   ))}
//                 </div>
//                 <div className="selection-hint">
//                   {selectedMongoCollections.includes('All')
//                     ? 'All collections selected'
//                     : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
//                 </div>
//               </div>
//             </div>

//             {/* Couchbase */}
//             <div className="database-panel couchbase-panel">
//               <div className="panel-header">
//                 <h2>Target: Couchbase NoSQL</h2>
//               </div>
//               <div className="form-group">
//                 <label>Bucket</label>
//                 <select
//                   value={selectedBucket}
//                   onChange={(e) => {
//                     setSelectedBucket(e.target.value);
//                     userSelectedBucket.current = e.target.value;
//                   }}
//                   disabled={isLoading || isMigrating}
//                 >
//                   {buckets.map((b) => (
//                     <option key={b} value={b}>{b}</option>
//                   ))}
//                 </select>
//               </div>
//               <div className="form-group">
//                 <label>Scope</label>
//                 <select
//                   value={selectedScope}
//                   onChange={(e) => {
//                     setSelectedScope(e.target.value);
//                     userSelectedScope.current = e.target.value;
//                   }}
//                   disabled={isLoading || isMigrating}
//                 >
//                   {scopes.map((s) => (
//                     <option key={s} value={s}>{s}</option>
//                   ))}
//                 </select>
//               </div>
//               <div className="form-group">
//                 <label>Collections</label>
//                 <div className="search-box">
//                   <input
//                     type="text"
//                     placeholder="Search collections..."
//                     value={couchSearchTerm}
//                     onChange={(e) => setCouchSearchTerm(e.target.value)}
//                     disabled={isMigrating}
//                   />
//                 </div>
//                 <div className="collections-list">
//                   {filteredCouchCollections.map((col) => (
//                     <div key={col} className="collection-item">
//                       <label>
//                         <input
//                           type="checkbox"
//                           checked={selectedCouchCollections.includes(col)}
//                           onChange={() => toggleCouchCollection(col)}
//                           disabled={isMigrating}
//                         />
//                         <span>{col}</span>
//                       </label>
//                     </div>
//                   ))}
//                 </div>
//                 <div className="selection-hint">
//                   {selectedCouchCollections.includes('All')
//                     ? 'All collections selected'
//                     : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Migration Controls - Now positioned below the database panels */}
//           <div className="migration-controls">
//             {error && <div className="error-message">{error}</div>}
            
//             {/* NEW: Container for side-by-side migration sections */}
//             <div className="migration-sections-container">
//               {/* Data Migration Section */}
//               <div className="migration-section">
//                 <h3>Data Migration</h3>
//                 <button
//                   onClick={handleMigrate}
//                   disabled={isLoading || isMigrating || migrationCompleted}
//                   className="migrate-button"
//                 >
//                   {isMigrating ? (
//                     <>
//                       <span className="spinner"></span>
//                       Migrating...
//                     </>
//                   ) : migrationCompleted ? 'Migration Completed' : 'Start Migration'}
//                 </button>

//                 {migrationStarted && (
//                   <div className="progress-container">
//                     <div className="progress-header">
//                       <span>Data Migration Progress</span>
//                       <span>{Math.round((currentMigrationIndex / migrationQueue.length) * 100)}%</span>
//                     </div>
//                     <div className="progress-bar">
//                       <div 
//                         className="progress-fill" 
//                         style={{width: `${(currentMigrationIndex / migrationQueue.length) * 100}%`}}
//                       ></div>
//                     </div>
                    
//                     <div className="migration-log">
//                       <ul>
//                         {migrationLogs.map((log, idx) => (
//                           <li key={idx}>{log}</li>
//                         ))}
//                       </ul>
//                     </div>
//                   </div>
//                 )}
//               </div>

//               {/* Function Migration Section */}
//               <div className="migration-section">
//                 <h3>Function Migration</h3>
//                 <button
//                   onClick={() => setShowMigrationFunctions(true)}
//                   className="function-button"
//                 >
//                   Migrate Functions
//                 </button>
                
//                 {/* Function Migration Progress */}
//                 {isFunctionMigrating && (
//                   <FunctionProgressbar 
//                     progress={functionMigrationProgress}
//                     logs={functionMigrationLogs}
//                   />
//                 )}
//               </div>
//             </div>

//             {/* Keep Migrationwebsocket if needed */}
//             {/* {migrationStarted && (
//               <Migrationwebsocket
//                 migrationBatch={migrationQueue.slice(0, currentMigrationIndex + 1)}
//               />
//             )} */}
//           </div>
//         </div>
//       ) : (
//         // Show function migration UI using your separate component
//         <div className="function-migration-container">
//           <div className="function-migration-content">
//              <UnifiedFunctionTransfer
//               selectedDatabase={selectedDatabase}
//               selectedBucket={selectedBucket}
//               selectedScope={selectedScope}
//               databases={databases}
//               buckets={buckets}
//               scopes={scopes}
//               collections={collections}
//               onFunctionMigrationStart={() => setIsFunctionMigrating(true)}
//               onFunctionMigrationProgress={setFunctionMigrationProgress}
//               onFunctionMigrationLog={setFunctionMigrationLogs}
//               onFunctionMigrationComplete={() => {
//                 setIsFunctionMigrating(false);
//                 setFunctionMigrationCompleted(true);
//               }}
//             /> 
            
//             {/* Function Migration Progress */}
//             {isFunctionMigrating && (
//               <FunctionProgressbar 
//                 progress={functionMigrationProgress}
//                 logs={functionMigrationLogs}
//               />
//             )}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// this code is working properly 

// import React, { useState, useEffect, useMemo } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import { useNavigate } from "react-router-dom";
// import './Collection.css';
// import Migrationwebsocket from './Migrationwebsocket';

// const API_BASE = 'http://localhost:8080/api/transfer';

// const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

// export default function Collection() {
//   const { getAccessTokenSilently } = useAuth0();

//   // MongoDB State
//   const [databases, setDatabases] = useState([]);
//   const [selectedDatabase, setSelectedDatabase] = useState('');
//   const [collections, setCollections] = useState(['All']);
//   const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
//   const [mongoSearchTerm, setMongoSearchTerm] = useState('');

//   // Couchbase State
//   const [buckets, setBuckets] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [scopes, setScopes] = useState([]);
//   const [selectedScope, setSelectedScope] = useState('');
//   const [couchCollections, setCouchCollections] = useState(['All']);
//   const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
//   const [couchSearchTerm, setCouchSearchTerm] = useState('');

//   // Status / errors
//   const [error, setError] = useState(null);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [lastRefresh, setLastRefresh] = useState(new Date());
//   const [migrationStarted, setMigrationStarted] = useState(false);
//   const [migrationCompleted, setMigrationCompleted] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { Authorization: `Bearer ${token}` };
//   };

//   // Auto-refresh data every 5 seconds
//   useEffect(() => {
//     const refreshData = async () => {
//       if (isMigrating) return; // Don't refresh during migration

//       try {
//         setIsLoading(true);
//         const headers = await getAuthHeader();

//         // Refresh databases
//         const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
//         if (Array.isArray(dbRes.data)) {
//           setDatabases(dbRes.data);
//           if (!selectedDatabase && dbRes.data.length) {
//             setSelectedDatabase(dbRes.data[0]);
//           }
//         }

//         // Refresh buckets
//         const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
//         const bucketList = bucketRes.data?.buckets || [];
//         setBuckets(bucketList);
//         if (!selectedBucket && bucketList.length) {
//           setSelectedBucket(bucketList[0]);
//         }

//         setLastRefresh(new Date());
//       } catch (e) {
//         console.error('Auto-refresh error:', e);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     // Initial load
//     refreshData();

//     // Set up interval for auto-refresh
//     const interval = setInterval(refreshData, 8000);
//     return () => clearInterval(interval);
//   }, [isMigrating, selectedDatabase, selectedBucket]);

//   // Refresh collections when database changes or on auto-refresh
//   useEffect(() => {
//     const fetchCollections = async () => {
//       if (!selectedDatabase) return;
     
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(
//           `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
//           { headers }
//         );
//         if (Array.isArray(res.data)) {
//           setCollections(prependAll(res.data));
//         }
//       } catch (e) {
//         console.error('Failed to refresh collections:', e);
//       }
//     };

//     fetchCollections();
    
//     // Set up interval for auto-refresh of collections
//     const interval = setInterval(fetchCollections, 5000);
//     return () => clearInterval(interval);
//   }, [selectedDatabase, lastRefresh]);

//   // Refresh scopes and collections when bucket changes or on auto-refresh
//   useEffect(() => {
//     const fetchBucketData = async () => {
//       if (!selectedBucket) return;
     
//       try {
//         const headers = await getAuthHeader();
//         await axios.post(
//           `${API_BASE}/select-bucket`,
//           null,
//           { headers, params: { bucketName: selectedBucket } }
//         );
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
       
//         if (res.data && typeof res.data === 'object') {
//           const mapping = res.data;
//           const scopeList = Object.keys(mapping);
//           setScopes(scopeList);
         
//           if (!selectedScope && scopeList.length) {
//             setSelectedScope(scopeList[0]);
//           }
         
//           const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
//           if (activeScope) {
//             setCouchCollections(prependAll(mapping[activeScope] || []));
//           }
//         }
//       } catch (e) {
//         console.error('Failed to refresh bucket data:', e);
//       }
//     };

//     fetchBucketData();
    
//     // Set up interval for auto-refresh of scopes and collections
//     const interval = setInterval(fetchBucketData, 5000);
//     return () => clearInterval(interval);
//   }, [selectedBucket, selectedScope, lastRefresh]);

//   // Filter collections based on search term
//   const filteredMongoCollections = useMemo(() => {
//     return collections.filter(collection =>
//       collection.toLowerCase().includes(mongoSearchTerm.toLowerCase())
//     );
//   }, [collections, mongoSearchTerm]);

//   const filteredCouchCollections = useMemo(() => {
//     return couchCollections.filter(collection =>
//       collection.toLowerCase().includes(couchSearchTerm.toLowerCase())
//     );
//   }, [couchCollections, couchSearchTerm]);

//   // Toggle MongoDB collection selection - UPDATED with proper "All" behavior
//   const toggleMongoCollection = (col) => {
//     if (col === 'All') {
//       if (selectedMongoCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedMongoCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedMongoCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === collections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Toggle Couchbase collection selection - UPDATED with proper "All" behavior
//   const toggleCouchCollection = (col) => {
//     if (col === 'All') {
//       if (selectedCouchCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedCouchCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedCouchCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === couchCollections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Get effective collections to migrate (excluding 'All' if selected)
//   const effectiveMongoCollections = useMemo(() => {
//     if (selectedMongoCollections.includes('All')) {
//       return collections.filter((c) => c !== 'All');
//     }
//     return selectedMongoCollections;
//   }, [selectedMongoCollections, collections]);

//   const effectiveCouchCollections = useMemo(() => {
//     if (selectedCouchCollections.includes('All')) {
//       return couchCollections.filter((c) => c !== 'All');
//     }
//     return selectedCouchCollections;
//   }, [selectedCouchCollections, couchCollections]);

//   // Handle migration process
//   const handleMigrate = async () => {
//     setError(null);
   
//     // Validation
//     if (!selectedDatabase) {
//       setError('Please select a MongoDB database');
//       return;
//     }
//     if (!effectiveMongoCollections.length) {
//       setError('Please select at least one MongoDB collection');
//       return;
//     }
//     if (!selectedBucket) {
//       setError('Please select a Couchbase bucket');
//       return;
//     }
//     if (!selectedScope) {
//       setError('Please select a Couchbase scope');
//       return;
//     }
//     if (!effectiveCouchCollections.length) {
//       setError('Please select at least one Couchbase collection');
//       return;
//     }

//     setMigrationStarted(true);
//     setIsMigrating(true);
//     setMigrationCompleted(false);
//     const tokenHeader = await getAuthHeader();

//     try {
//       // Process each combination of source and target collections
//       for (const mongoCol of effectiveMongoCollections) {
//         for (const couchCol of effectiveCouchCollections) {
//           const payload = {
//             mongoDatabase: selectedDatabase,
//             mongoCollection: mongoCol,
//             bucketName: selectedBucket,
//             scopeName: selectedScope,
//             collectionName: couchCol,
//           };

//           try {
//             await axios.post(`${API_BASE}/transfer`, payload, {
//               headers: {
//                 ...tokenHeader,
//                 'Content-Type': 'application/json',
//               },
//             });
//           } catch (e) {
//             console.error(`Failed to migrate: ${mongoCol} → ${couchCol}`, e);
//           }
//         }
//       }
//     } finally {
//       setIsMigrating(false);
//       setMigrationCompleted(true);
//     }
//   };

//   const navigate = useNavigate();

//   return (
//     <div className="migration-container">
//       <div className="migration-header">
//         <div className="refresh-info">
//         </div>
//       </div>

//       <div className="migration-content">
//         <div className="database-panels">
//           {/* MongoDB Source Panel */}
//           <div className="database-panel mongo-panel">
//             <div className="panel-header">
//               <h2>MongoDB Source</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Database</label>
//               <select
//                 value={selectedDatabase}
//                 onChange={(e) => setSelectedDatabase(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {databases.map((db) => (
//                   <option key={db} value={db}>{db}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={mongoSearchTerm}
//                   onChange={(e) => setMongoSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredMongoCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedMongoCollections.includes(col)}
//                         onChange={() => toggleMongoCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedMongoCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>

//           {/* Couchbase Target Panel */}
//           <div className="database-panel couchbase-panel">
//             <div className="panel-header">
//               <h2>Couchbase Target</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Bucket</label>
//               <select
//                 value={selectedBucket}
//                 onChange={(e) => setSelectedBucket(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {buckets.map((b) => (
//                   <option key={b} value={b}>{b}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Scope</label>
//               <select
//                 value={selectedScope}
//                 onChange={(e) => setSelectedScope(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {scopes.map((s) => (
//                   <option key={s} value={s}>{s}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={couchSearchTerm}
//                   onChange={(e) => setCouchSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredCouchCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedCouchCollections.includes(col)}
//                         onChange={() => toggleCouchCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedCouchCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Migration Controls */}
//         <div className="migration-controls">
//           {error && <div className="error-message">{error}</div>}
         
//           <div className="button-row">
//             {/* Start Migration Button */}
//             <button
//               onClick={handleMigrate}
//               disabled={isLoading || isMigrating}
//               className="migrate-button"
//             >
//               {isMigrating ? (
//                 <>
//                   <span className="spinner"></span>
//                   Migrating...
//                 </>
//               ) : 'Start Migration'}
//             </button>

//             {/* Migrate Functions Button - Always visible */}
//             <button
//               className="function-button"
//               onClick={() => navigate('/functions', {
//                 state: {
//                   selectedDatabase,
//                   selectedBucket,
//                   selectedScope
//                 }
//               })}
//               disabled={isMigrating}
//             >
//               Migrate Functions
//             </button>
//           </div>

//           {/* Migration Progress */}
//           {migrationStarted && (
//             <Migrationwebsocket
//               migrationBatch={effectiveMongoCollections.flatMap(mongoCol =>
//                 effectiveCouchCollections.map(couchCol => ({
//                   source: { 
//                     database: selectedDatabase, 
//                     collection: mongoCol 
//                   },
//                   target: { 
//                     bucket: selectedBucket, 
//                     scope: selectedScope, 
//                     collection: couchCol 
//                   }
//                 }))
//               )}
//             />
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

// 88888

// import React, { useState, useEffect, useMemo } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './Collection.css';
// import Migrationwebsocket from './Migrationwebsocket';
// import Function from './Function'; // Import the FunctionMigration component

// const API_BASE = 'http://localhost:8080/api/transfer';

// const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

// export default function Collection() {
//   const { getAccessTokenSilently } = useAuth0();

//   // MongoDB State
//   const [databases, setDatabases] = useState([]);
//   const [selectedDatabase, setSelectedDatabase] = useState('');
//   const [collections, setCollections] = useState(['All']);
//   const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
//   const [mongoSearchTerm, setMongoSearchTerm] = useState('');

//   // Couchbase State
//   const [buckets, setBuckets] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [scopes, setScopes] = useState([]);
//   const [selectedScope, setSelectedScope] = useState('');
//   const [couchCollections, setCouchCollections] = useState(['All']);
//   const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
//   const [couchSearchTerm, setCouchSearchTerm] = useState('');

//   // Status / errors
//   const [error, setError] = useState(null);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [lastRefresh, setLastRefresh] = useState(new Date());
//   const [migrationStarted, setMigrationStarted] = useState(false);
//   const [migrationCompleted, setMigrationCompleted] = useState(false);
  
//   // New state for showing function migration
//   const [showFunctionMigration, setShowFunctionMigration] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { Authorization: `Bearer ${token}` };
//   };

//   // Auto-refresh data every 5 seconds
//   useEffect(() => {
//     const refreshData = async () => {
//       if (isMigrating) return; // Don't refresh during migration

//       try {
//         setIsLoading(true);
//         const headers = await getAuthHeader();

//         // Refresh databases
//         const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
//         if (Array.isArray(dbRes.data)) {
//           setDatabases(dbRes.data);
//           if (!selectedDatabase && dbRes.data.length) {
//             setSelectedDatabase(dbRes.data[0]);
//           }
//         }

//         // Refresh buckets
//         const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
//         const bucketList = bucketRes.data?.buckets || [];
//         setBuckets(bucketList);
//         if (!selectedBucket && bucketList.length) {
//           setSelectedBucket(bucketList[0]);
//         }

//         setLastRefresh(new Date());
//       } catch (e) {
//         console.error('Auto-refresh error:', e);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     // Initial load
//     refreshData();

//     // Set up interval for auto-refresh
//     const interval = setInterval(refreshData, 8000);
//     return () => clearInterval(interval);
//   }, [isMigrating, selectedDatabase, selectedBucket]);

//   // Refresh collections when database changes or on auto-refresh
//   useEffect(() => {
//     const fetchCollections = async () => {
//       if (!selectedDatabase) return;
     
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(
//           `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
//           { headers }
//         );
//         if (Array.isArray(res.data)) {
//           setCollections(prependAll(res.data));
//         }
//       } catch (e) {
//         console.error('Failed to refresh collections:', e);
//       }
//     };

//     fetchCollections();
    
//     // Set up interval for auto-refresh of collections
//     const interval = setInterval(fetchCollections, 5000);
//     return () => clearInterval(interval);
//   }, [selectedDatabase, lastRefresh]);

//   // Refresh scopes and collections when bucket changes or on auto-refresh
//   useEffect(() => {
//     const fetchBucketData = async () => {
//       if (!selectedBucket) return;
     
//       try {
//         const headers = await getAuthHeader();
//         await axios.post(
//           `${API_BASE}/select-bucket`,
//           null,
//           { headers, params: { bucketName: selectedBucket } }
//         );
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
       
//         if (res.data && typeof res.data === 'object') {
//           const mapping = res.data;
//           const scopeList = Object.keys(mapping);
//           setScopes(scopeList);
         
//           if (!selectedScope && scopeList.length) {
//             setSelectedScope(scopeList[0]);
//           }
         
//           const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
//           if (activeScope) {
//             setCouchCollections(prependAll(mapping[activeScope] || []));
//           }
//         }
//       } catch (e) {
//         console.error('Failed to refresh bucket data:', e);
//       }
//     };

//     fetchBucketData();
    
//     // Set up interval for auto-refresh of scopes and collections
//     const interval = setInterval(fetchBucketData, 5000);
//     return () => clearInterval(interval);
//   }, [selectedBucket, selectedScope, lastRefresh]);

//   // Filter collections based on search term
//   const filteredMongoCollections = useMemo(() => {
//     return collections.filter(collection =>
//       collection.toLowerCase().includes(mongoSearchTerm.toLowerCase())
//     );
//   }, [collections, mongoSearchTerm]);

//   const filteredCouchCollections = useMemo(() => {
//     return couchCollections.filter(collection =>
//       collection.toLowerCase().includes(couchSearchTerm.toLowerCase())
//     );
//   }, [couchCollections, couchSearchTerm]);

//   // Toggle MongoDB collection selection - UPDATED with proper "All" behavior
//   const toggleMongoCollection = (col) => {
//     if (col === 'All') {
//       if (selectedMongoCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedMongoCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedMongoCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === collections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Toggle Couchbase collection selection - UPDATED with proper "All" behavior
//   const toggleCouchCollection = (col) => {
//     if (col === 'All') {
//       if (selectedCouchCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedCouchCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedCouchCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === couchCollections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Get effective collections to migrate (excluding 'All' if selected)
//   const effectiveMongoCollections = useMemo(() => {
//     if (selectedMongoCollections.includes('All')) {
//       return collections.filter((c) => c !== 'All');
//     }
//     return selectedMongoCollections;
//   }, [selectedMongoCollections, collections]);

//   const effectiveCouchCollections = useMemo(() => {
//     if (selectedCouchCollections.includes('All')) {
//       return couchCollections.filter((c) => c !== 'All');
//     }
//     return selectedCouchCollections;
//   }, [selectedCouchCollections, couchCollections]);

//   // Handle migration process
//   const handleMigrate = async () => {
//     setError(null);
   
//     // Validation
//     if (!selectedDatabase) {
//       setError('Please select a MongoDB database');
//       return;
//     }
//     if (!effectiveMongoCollections.length) {
//       setError('Please select at least one MongoDB collection');
//       return;
//     }
//     if (!selectedBucket) {
//       setError('Please select a Couchbase bucket');
//       return;
//     }
//     if (!selectedScope) {
//       setError('Please select a Couchbase scope');
//       return;
//     }
//     if (!effectiveCouchCollections.length) {
//       setError('Please select at least one Couchbase collection');
//       return;
//     }

//     setMigrationStarted(true);
//     setIsMigrating(true);
//     setMigrationCompleted(false);
//     const tokenHeader = await getAuthHeader();

//     try {
//       // Process each combination of source and target collections
//       for (const mongoCol of effectiveMongoCollections) {
//         for (const couchCol of effectiveCouchCollections) {
//           const payload = {
//             mongoDatabase: selectedDatabase,
//             mongoCollection: mongoCol,
//             bucketName: selectedBucket,
//             scopeName: selectedScope,
//             collectionName: couchCol,
//           };

//           try {
//             await axios.post(`${API_BASE}/transfer`, payload, {
//               headers: {
//                 ...tokenHeader,
//                 'Content-Type': 'application/json',
//               },
//             });
//           } catch (e) {
//             console.error(`Failed to migrate: ${mongoCol} → ${couchCol}`, e);
//           }
//         }
//       }
//     } finally {
//       setIsMigrating(false);
//       setMigrationCompleted(true);
//     }
//   };

//   // Toggle function migration view
//   const toggleFunctionMigration = () => {
//     setShowFunctionMigration(!showFunctionMigration);
//   };

//   return (
//     <div className="migration-container">
//       <div className="migration-header">
//         <div className="refresh-info">
//         </div>
//       </div>

//       <div className="migration-content">
//         <div className="database-panels">
//           {/* MongoDB Source Panel */}
//           <div className="database-panel mongo-panel">
//             <div className="panel-header">
//               <h2>MongoDB Source</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Database</label>
//               <select
//                 value={selectedDatabase}
//                 onChange={(e) => setSelectedDatabase(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {databases.map((db) => (
//                   <option key={db} value={db}>{db}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={mongoSearchTerm}
//                   onChange={(e) => setMongoSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredMongoCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedMongoCollections.includes(col)}
//                         onChange={() => toggleMongoCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedMongoCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>

//           {/* Couchbase Target Panel */}
//           <div className="database-panel couchbase-panel">
//             <div className="panel-header">
//               <h2>Couchbase Target</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Bucket</label>
//               <select
//                 value={selectedBucket}
//                 onChange={(e) => setSelectedBucket(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {buckets.map((b) => (
//                   <option key={b} value={b}>{b}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Scope</label>
//               <select
//                 value={selectedScope}
//                 onChange={(e) => setSelectedScope(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {scopes.map((s) => (
//                   <option key={s} value={s}>{s}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={couchSearchTerm}
//                   onChange={(e) => setCouchSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredCouchCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedCouchCollections.includes(col)}
//                         onChange={() => toggleCouchCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedCouchCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Migration Controls */}
//         <div className="migration-controls">
//           {error && <div className="error-message">{error}</div>}
         
//           <div className="button-row">
//             {/* Start Migration Button */}
//             <button
//               onClick={handleMigrate}
//               disabled={isLoading || isMigrating}
//               className="migrate-button"
//             >
//               {isMigrating ? (
//                 <>
//                   <span className="spinner"></span>
//                   Migrating...
//                 </>
//               ) : 'Start Migration'}
//             </button>

//             {/* Migrate Functions Button - Always visible */}
//             <button
//               className="function-button"
//               onClick={toggleFunctionMigration}
//               disabled={isMigrating}
//             >
//               {showFunctionMigration ? 'Hide Functions' : 'Migrate Functions'}
//             </button>
//           </div>

//           {/* Migration Progress */}
//           {migrationStarted && (
//             <Migrationwebsocket
//               migrationBatch={effectiveMongoCollections.flatMap(mongoCol =>
//                 effectiveCouchCollections.map(couchCol => ({
//                   source: { 
//                     database: selectedDatabase, 
//                     collection: mongoCol 
//                   },
//                   target: { 
//                     bucket: selectedBucket, 
//                     scope: selectedScope, 
//                     collection: couchCol 
//                   }
//                 }))
//               )}
//             />
//           )}
//         </div>

//         {/* Function Migration Section */}
//         {showFunctionMigration && (
//           <div className="function-migration-section">
//             <Function 
//               selectedDatabase={selectedDatabase}
//               selectedBucket={selectedBucket}
//               selectedScope={selectedScope}
//             />
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// mycode

// import React, { useState, useEffect, useMemo } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './Collection.css';
// import Migrationwebsocket from './Migrationwebsocket';
// import Function from './Function'; // Import the FunctionMigration component

// const API_BASE = 'http://localhost:8080/api/transfer';

// const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

// export default function Collection() {
//   const { getAccessTokenSilently } = useAuth0();

//   // MongoDB State
//   const [databases, setDatabases] = useState([]);
//   const [selectedDatabase, setSelectedDatabase] = useState('');
//   const [collections, setCollections] = useState(['All']);
//   const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
//   const [mongoSearchTerm, setMongoSearchTerm] = useState('');

//   // Couchbase State
//   const [buckets, setBuckets] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [scopes, setScopes] = useState([]);
//   const [selectedScope, setSelectedScope] = useState('');
//   const [couchCollections, setCouchCollections] = useState(['All']);
//   const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
//   const [couchSearchTerm, setCouchSearchTerm] = useState('');

//   // Status / errors
//   const [error, setError] = useState(null);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [lastRefresh, setLastRefresh] = useState(new Date());
//   const [migrationStarted, setMigrationStarted] = useState(false);
//   const [migrationCompleted, setMigrationCompleted] = useState(false);
  
//   // New state for showing function migration
//   const [showFunctionMigration, setShowFunctionMigration] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { Authorization: `Bearer ${token}` };
//   };

//   // Auto-refresh data every 5 seconds
//   useEffect(() => {
//     const refreshData = async () => {
//       if (isMigrating) return; // Don't refresh during migration

//       try {
//         setIsLoading(true);
//         const headers = await getAuthHeader();

//         // Refresh databases
//         const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
//         if (Array.isArray(dbRes.data)) {
//           setDatabases(dbRes.data);
//           if (!selectedDatabase && dbRes.data.length) {
//             setSelectedDatabase(dbRes.data[0]);
//           }
//         }

//         // Refresh buckets
//         const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
//         const bucketList = bucketRes.data?.buckets || [];
//         setBuckets(bucketList);
//         if (!selectedBucket && bucketList.length) {
//           setSelectedBucket(bucketList[0]);
//         }

//         setLastRefresh(new Date());
//       } catch (e) {
//         console.error('Auto-refresh error:', e);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     // Initial load
//     refreshData();

//     // Set up interval for auto-refresh
//     const interval = setInterval(refreshData, 8000);
//     return () => clearInterval(interval);
//   }, [isMigrating, selectedDatabase, selectedBucket]);

//   // Refresh collections when database changes or on auto-refresh
//   useEffect(() => {
//     const fetchCollections = async () => {
//       if (!selectedDatabase) return;
     
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(
//           `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
//           { headers }
//         );
//         if (Array.isArray(res.data)) {
//           setCollections(prependAll(res.data));
//         }
//       } catch (e) {
//         console.error('Failed to refresh collections:', e);
//       }
//     };

//     fetchCollections();
    
//     // Set up interval for auto-refresh of collections
//     const interval = setInterval(fetchCollections, 5000);
//     return () => clearInterval(interval);
//   }, [selectedDatabase, lastRefresh]);

//   // Refresh scopes and collections when bucket changes or on auto-refresh
//   useEffect(() => {
//     const fetchBucketData = async () => {
//       if (!selectedBucket) return;
     
//       try {
//         const headers = await getAuthHeader();
//         await axios.post(
//           `${API_BASE}/select-bucket`,
//           null,
//           { headers, params: { bucketName: selectedBucket } }
//         );
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
       
//         if (res.data && typeof res.data === 'object') {
//           const mapping = res.data;
//           const scopeList = Object.keys(mapping);
//           setScopes(scopeList);
         
//           if (!selectedScope && scopeList.length) {
//             setSelectedScope(scopeList[0]);
//           }
         
//           const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
//           if (activeScope) {
//             setCouchCollections(prependAll(mapping[activeScope] || []));
//           }
//         }
//       } catch (e) {
//         console.error('Failed to refresh bucket data:', e);
//       }
//     };

//     fetchBucketData();
    
//     // Set up interval for auto-refresh of scopes and collections
//     const interval = setInterval(fetchBucketData, 5000);
//     return () => clearInterval(interval);
//   }, [selectedBucket, selectedScope, lastRefresh]);

//   // Filter collections based on search term
//   const filteredMongoCollections = useMemo(() => {
//     return collections.filter(collection =>
//       collection.toLowerCase().includes(mongoSearchTerm.toLowerCase())
//     );
//   }, [collections, mongoSearchTerm]);

//   const filteredCouchCollections = useMemo(() => {
//     return couchCollections.filter(collection =>
//       collection.toLowerCase().includes(couchSearchTerm.toLowerCase())
//     );
//   }, [couchCollections, couchSearchTerm]);

//   // Toggle MongoDB collection selection - UPDATED with proper "All" behavior
//   const toggleMongoCollection = (col) => {
//     if (col === 'All') {
//       if (selectedMongoCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedMongoCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedMongoCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === collections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Toggle Couchbase collection selection - UPDATED with proper "All" behavior
//   const toggleCouchCollection = (col) => {
//     if (col === 'All') {
//       if (selectedCouchCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedCouchCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedCouchCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === couchCollections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Get effective collections to migrate (excluding 'All' if selected)
//   const effectiveMongoCollections = useMemo(() => {
//     if (selectedMongoCollections.includes('All')) {
//       return collections.filter((c) => c !== 'All');
//     }
//     return selectedMongoCollections;
//   }, [selectedMongoCollections, collections]);

//   const effectiveCouchCollections = useMemo(() => {
//     if (selectedCouchCollections.includes('All')) {
//       return couchCollections.filter((c) => c !== 'All');
//     }
//     return selectedCouchCollections;
//   }, [selectedCouchCollections, couchCollections]);

//   // Handle migration process
//   const handleMigrate = async () => {
//     setError(null);
   
//     // Validation
//     if (!selectedDatabase) {
//       setError('Please select a MongoDB database');
//       return;
//     }
//     if (!effectiveMongoCollections.length) {
//       setError('Please select at least one MongoDB collection');
//       return;
//     }
//     if (!selectedBucket) {
//       setError('Please select a Couchbase bucket');
//       return;
//     }
//     if (!selectedScope) {
//       setError('Please select a Couchbase scope');
//       return;
//     }
//     if (!effectiveCouchCollections.length) {
//       setError('Please select at least one Couchbase collection');
//       return;
//     }

//     setMigrationStarted(true);
//     setIsMigrating(true);
//     setMigrationCompleted(false);
//     const tokenHeader = await getAuthHeader();

//     try {
//       // Process each combination of source and target collections
//       for (const mongoCol of effectiveMongoCollections) {
//         for (const couchCol of effectiveCouchCollections) {
//           const payload = {
//             mongoDatabase: selectedDatabase,
//             mongoCollection: mongoCol,
//             bucketName: selectedBucket,
//             scopeName: selectedScope,
//             collectionName: couchCol,
//           };

//           try {
//             await axios.post(`${API_BASE}/transfer`, payload, {
//               headers: {
//                 ...tokenHeader,
//                 'Content-Type': 'application/json',
//               },
//             });
//           } catch (e) {
//             console.error(`Failed to migrate: ${mongoCol} → ${couchCol}`, e);
//           }
//         }
//       }
//     } finally {
//       setIsMigrating(false);
//       setMigrationCompleted(true);
//     }
//   };

//   // Toggle function migration view
//   const toggleFunctionMigration = () => {
//     setShowFunctionMigration(!showFunctionMigration);
//   };

//   return (
//     <div className="migration-container">
//       <div className="migration-header">
//         <div className="refresh-info">
//         </div>
//       </div>

//       <div className="migration-content">
//         <div className="database-panels">
//           {/* MongoDB Source Panel */}
//           <div className="database-panel mongo-panel">
//             <div className="panel-header">
//               <h2>MongoDB Source</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Database</label>
//               <select
//                 value={selectedDatabase}
//                 onChange={(e) => setSelectedDatabase(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {databases.map((db) => (
//                   <option key={db} value={db}>{db}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={mongoSearchTerm}
//                   onChange={(e) => setMongoSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredMongoCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedMongoCollections.includes(col)}
//                         onChange={() => toggleMongoCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedMongoCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>

//           {/* Couchbase Target Panel */}
//           <div className="database-panel couchbase-panel">
//             <div className="panel-header">
//               <h2>Couchbase Target</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Bucket</label>
//               <select
//                 value={selectedBucket}
//                 onChange={(e) => setSelectedBucket(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {buckets.map((b) => (
//                   <option key={b} value={b}>{b}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Scope</label>
//               <select
//                 value={selectedScope}
//                 onChange={(e) => setSelectedScope(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {scopes.map((s) => (
//                   <option key={s} value={s}>{s}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={couchSearchTerm}
//                   onChange={(e) => setCouchSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredCouchCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedCouchCollections.includes(col)}
//                         onChange={() => toggleCouchCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedCouchCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Migration Controls */}
//         <div className="migration-controls">
//           {error && <div className="error-message">{error}</div>}
         
//           <div className="button-row">
//             {/* Start Migration Button */}
//             <button
//               onClick={handleMigrate}
//               disabled={isLoading || isMigrating}
//               className="migrate-button"
//             >
//               {isMigrating ? (
//                 <>
//                   <span className="spinner"></span>
//                   Migrating...
//                 </>
//               ) : 'Start Migration'}
//             </button>

//             {/* Migrate Functions Button - Always visible */}
//             <button
//               className="function-button"
//               onClick={toggleFunctionMigration}
//               disabled={isMigrating}
//             >
//               {showFunctionMigration ? 'Hide Functions' : 'Migrate Functions'}
//             </button>
//           </div>

//           {/* Migration Progress */}
//           {migrationStarted && (
//             <Migrationwebsocket
//               migrationBatch={effectiveMongoCollections.flatMap(mongoCol =>
//                 effectiveCouchCollections.map(couchCol => ({
//                   source: { 
//                     database: selectedDatabase, 
//                     collection: mongoCol 
//                   },
//                   target: { 
//                     bucket: selectedBucket, 
//                     scope: selectedScope, 
//                     collection: couchCol 
//                   }
//                 }))
//               )}
//             />
//           )}
//         </div>

//         {/* Function Migration Section */}
//         {showFunctionMigration && (
//           <div className="function-migration-section">
//             <Function 
//               selectedDatabase={selectedDatabase}
//               selectedBucket={selectedBucket}
//               selectedScope={selectedScope}
//             />
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// collection names

// import React, { useState, useEffect, useMemo } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './Collection.css';
// import Migrationwebsocket from './Migrationwebsocket';
// import Function from './Function'; // Import the FunctionMigration component

// const API_BASE = 'http://localhost:8080/api/transfer';

// const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

// export default function Collection() {
//   const { getAccessTokenSilently } = useAuth0();

//   // MongoDB State
//   const [databases, setDatabases] = useState([]);
//   const [selectedDatabase, setSelectedDatabase] = useState('');
//   const [collections, setCollections] = useState(['All']);
//   const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
//   const [mongoSearchTerm, setMongoSearchTerm] = useState('');

//   // Couchbase State
//   const [buckets, setBuckets] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [scopes, setScopes] = useState([]);
//   const [selectedScope, setSelectedScope] = useState('');
//   const [couchCollections, setCouchCollections] = useState(['All']);
//   const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
//   const [couchSearchTerm, setCouchSearchTerm] = useState('');

//   // Status / errors
//   const [error, setError] = useState(null);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [isLoading, setIsLoading] = useState(false);
//   const [lastRefresh, setLastRefresh] = useState(new Date());
//   const [migrationStarted, setMigrationStarted] = useState(false);
//   const [migrationCompleted, setMigrationCompleted] = useState(false);
  
//   // New state for showing function migration
//   const [showFunctionMigration, setShowFunctionMigration] = useState(false);

//   // ADD MIGRATION LOGS STATE
//   const [migrationLogs, setMigrationLogs] = useState([]);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { Authorization: `Bearer ${token}` };
//   };

//   // Auto-refresh data every 5 seconds
//   useEffect(() => {
//     const refreshData = async () => {
//       if (isMigrating) return; // Don't refresh during migration

//       try {
//         setIsLoading(true);
//         const headers = await getAuthHeader();

//         // Refresh databases
//         const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
//         if (Array.isArray(dbRes.data)) {
//           setDatabases(dbRes.data);
//           if (!selectedDatabase && dbRes.data.length) {
//             setSelectedDatabase(dbRes.data[0]);
//           }
//         }

//         // Refresh buckets
//         const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
//         const bucketList = bucketRes.data?.buckets || [];
//         setBuckets(bucketList);
//         if (!selectedBucket && bucketList.length) {
//           setSelectedBucket(bucketList[0]);
//         }

//         setLastRefresh(new Date());
//       } catch (e) {
//         console.error('Auto-refresh error:', e);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     // Initial load
//     refreshData();

//     // Set up interval for auto-refresh
//     const interval = setInterval(refreshData, 8000);
//     return () => clearInterval(interval);
//   }, [isMigrating, selectedDatabase, selectedBucket]);

//   // Refresh collections when database changes or on auto-refresh
//   useEffect(() => {
//     const fetchCollections = async () => {
//       if (!selectedDatabase) return;
     
//       try {
//         const headers = await getAuthHeader();
//         const res = await axios.get(
//           `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
//           { headers }
//         );
//         if (Array.isArray(res.data)) {
//           setCollections(prependAll(res.data));
//         }
//       } catch (e) {
//         console.error('Failed to refresh collections:', e);
//       }
//     };

//     fetchCollections();
    
//     // Set up interval for auto-refresh of collections
//     const interval = setInterval(fetchCollections, 5000);
//     return () => clearInterval(interval);
//   }, [selectedDatabase, lastRefresh]);

//   // Refresh scopes and collections when bucket changes or on auto-refresh
//   useEffect(() => {
//     const fetchBucketData = async () => {
//       if (!selectedBucket) return;
     
//       try {
//         const headers = await getAuthHeader();
//         await axios.post(
//           `${API_BASE}/select-bucket`,
//           null,
//           { headers, params: { bucketName: selectedBucket } }
//         );
//         const res = await axios.get(`${API_BASE}/couchbase-collections`, {
//           headers,
//           params: { bucketName: selectedBucket },
//         });
       
//         if (res.data && typeof res.data === 'object') {
//           const mapping = res.data;
//           const scopeList = Object.keys(mapping);
//           setScopes(scopeList);
         
//           if (!selectedScope && scopeList.length) {
//             setSelectedScope(scopeList[0]);
//           }
         
//           const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
//           if (activeScope) {
//             setCouchCollections(prependAll(mapping[activeScope] || []));
//           }
//         }
//       } catch (e) {
//         console.error('Failed to refresh bucket data:', e);
//       }
//     };

//     fetchBucketData();
    
//     // Set up interval for auto-refresh of scopes and collections
//     const interval = setInterval(fetchBucketData, 5000);
//     return () => clearInterval(interval);
//   }, [selectedBucket, selectedScope, lastRefresh]);

//   // Filter collections based on search term
//   const filteredMongoCollections = useMemo(() => {
//     return collections.filter(collection =>
//       collection.toLowerCase().includes(mongoSearchTerm.toLowerCase())
//     );
//   }, [collections, mongoSearchTerm]);

//   const filteredCouchCollections = useMemo(() => {
//     return couchCollections.filter(collection =>
//       collection.toLowerCase().includes(couchSearchTerm.toLowerCase())
//     );
//   }, [couchCollections, couchSearchTerm]);

//   // Toggle MongoDB collection selection - UPDATED with proper "All" behavior
//   const toggleMongoCollection = (col) => {
//     if (col === 'All') {
//       if (selectedMongoCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedMongoCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedMongoCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === collections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Toggle Couchbase collection selection - UPDATED with proper "All" behavior
//   const toggleCouchCollection = (col) => {
//     if (col === 'All') {
//       if (selectedCouchCollections.includes('All')) {
//         // If "All" is already selected, deselect everything
//         setSelectedCouchCollections([]);
//       } else {
//         // If "All" is not selected, select "All" and all collections
//         setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
//       }
//     } else {
//       setSelectedCouchCollections((prev) => {
//         const withoutAll = prev.filter((c) => c !== 'All');
       
//         if (withoutAll.includes(col)) {
//           // Deselect this collection
//           const newSelection = withoutAll.filter((c) => c !== col);
         
//           // If no collections are selected, select "All"
//           if (newSelection.length === 0) {
//             return ['All'];
//           }
//           return newSelection;
//         } else {
//           // Select this collection
//           const newSelection = [...withoutAll, col];
         
//           // If all collections are selected, select "All" instead
//           if (newSelection.length === couchCollections.filter(c => c !== 'All').length) {
//             return ['All'];
//           }
//           return newSelection;
//         }
//       });
//     }
//   };

//   // Get effective collections to migrate (excluding 'All' if selected)
//   const effectiveMongoCollections = useMemo(() => {
//     if (selectedMongoCollections.includes('All')) {
//       return collections.filter((c) => c !== 'All');
//     }
//     return selectedMongoCollections;
//   }, [selectedMongoCollections, collections]);

//   const effectiveCouchCollections = useMemo(() => {
//     if (selectedCouchCollections.includes('All')) {
//       return couchCollections.filter((c) => c !== 'All');
//     }
//     return selectedCouchCollections;
//   }, [selectedCouchCollections, couchCollections]);

//   // Handle migration process - UPDATED WITH MIGRATION LOGS
//   const handleMigrate = async () => {
//     setError(null);
   
//     // Validation
//     if (!selectedDatabase) {
//       setError('Please select a MongoDB database');
//       return;
//     }
//     if (!effectiveMongoCollections.length) {
//       setError('Please select at least one MongoDB collection');
//       return;
//     }
//     if (!selectedBucket) {
//       setError('Please select a Couchbase bucket');
//       return;
//     }
//     if (!selectedScope) {
//       setError('Please select a Couchbase scope');
//       return;
//     }
//     if (!effectiveCouchCollections.length) {
//       setError('Please select at least one Couchbase collection');
//       return;
//     }

//     setMigrationStarted(true);
//     setIsMigrating(true);
//     setMigrationCompleted(false);
//     setMigrationLogs([]); // Clear previous logs
    
//     const tokenHeader = await getAuthHeader();

//     try {
//       // Process each combination of source and target collections
//       for (const mongoCol of effectiveMongoCollections) {
//         for (const couchCol of effectiveCouchCollections) {
//           // Add "in progress" log
//           setMigrationLogs(prev => [...prev, `${mongoCol} → ${couchCol} migration in progress... ⏳`]);

//           const payload = {
//             mongoDatabase: selectedDatabase,
//             mongoCollection: mongoCol,
//             bucketName: selectedBucket,
//             scopeName: selectedScope,
//             collectionName: couchCol,
//           };

//           try {
//             await axios.post(`${API_BASE}/transfer`, payload, {
//               headers: {
//                 ...tokenHeader,
//                 'Content-Type': 'application/json',
//               },
//             });

//             // Replace "in progress..." with "done ✅"
//             setMigrationLogs(prev => {
//               const updated = [...prev];
//               updated[updated.length - 1] = `${mongoCol} → ${couchCol} migration done ✅`;
//               return updated;
//             });

//           } catch (e) {
//             console.error(`Failed to migrate: ${mongoCol} → ${couchCol}`, e);

//             // Replace last one with failed ❌
//             setMigrationLogs(prev => {
//               const updated = [...prev];
//               updated[updated.length - 1] = `${mongoCol} → ${couchCol} FAILED ❌`;
//               return updated;
//             });
//           }
//         }
//       }
//     } finally {
//       setIsMigrating(false);
//       setMigrationCompleted(true);
//     }
//   };

//   // Toggle function migration view
//   const toggleFunctionMigration = () => {
//     setShowFunctionMigration(!showFunctionMigration);
//   };

//   return (
//     <div className="migration-container">
//       <div className="migration-header">
//         <div className="refresh-info">
//         </div>
//       </div>

//       <div className="migration-content">
//         <div className="database-panels">
//           {/* MongoDB Source Panel */}
//           <div className="database-panel mongo-panel">
//             <div className="panel-header">
//               <h2>Source: MongoDB</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Database</label>
//               <select
//                 value={selectedDatabase}
//                 onChange={(e) => setSelectedDatabase(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {databases.map((db) => (
//                   <option key={db} value={db}>{db}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={mongoSearchTerm}
//                   onChange={(e) => setMongoSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredMongoCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedMongoCollections.includes(col)}
//                         onChange={() => toggleMongoCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedMongoCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>

//           {/* Couchbase Target Panel */}
//           <div className="database-panel couchbase-panel">
//             <div className="panel-header">
//               <h2>Target: Couchbase</h2>
//             </div>
           
//             <div className="form-group">
//               <label>Bucket</label>
//               <select
//                 value={selectedBucket}
//                 onChange={(e) => setSelectedBucket(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {buckets.map((b) => (
//                   <option key={b} value={b}>{b}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Scope</label>
//               <select
//                 value={selectedScope}
//                 onChange={(e) => setSelectedScope(e.target.value)}
//                 disabled={isLoading || isMigrating}
//               >
//                 {scopes.map((s) => (
//                   <option key={s} value={s}>{s}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="form-group">
//               <label>Collections</label>
//               <div className="search-box">
//                 <input
//                   type="text"
//                   placeholder="Search collections..."
//                   value={couchSearchTerm}
//                   onChange={(e) => setCouchSearchTerm(e.target.value)}
//                   disabled={isMigrating}
//                 />
//               </div>
//               <div className="collections-list">
//                 {filteredCouchCollections.map((col) => (
//                   <div key={col} className="collection-item">
//                     <label>
//                       <input
//                         type="checkbox"
//                         checked={selectedCouchCollections.includes(col)}
//                         onChange={() => toggleCouchCollection(col)}
//                         disabled={isMigrating}
//                       />
//                       <span>{col}</span>
//                     </label>
//                   </div>
//                 ))}
//               </div>
//               <div className="selection-hint">
//                 {selectedCouchCollections.includes('All')
//                   ? 'All collections selected'
//                   : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Migration Controls */}
//         <div className="migration-controls">
//           {error && <div className="error-message">{error}</div>}
         
//           <div className="button-row">
//             {/* Start Migration Button */}
//             <button
//               onClick={handleMigrate}
//               disabled={isLoading || isMigrating}
//               className="migrate-button"
//             >
//               {isMigrating ? (
//                 <>
//                   <span className="spinner"></span>
//                   Migrating...
//                 </>
//               ) : 'Start Migration'}
//             </button>

//             {/* Migrate Functions Button - Always visible */}
//             <button
//               className="function-button"
//               onClick={toggleFunctionMigration}
//               disabled={isMigrating}
//             >
//               {showFunctionMigration ? 'Hide Functions' : 'Migrate Functions'}
//             </button>
//           </div>

//           {/* ADD MIGRATION PROGRESS LOGS */}
//           {migrationStarted && (
//             <div className="migration-log">
//               <h3>Migration Progress</h3>
//               <ul>
//                 {migrationLogs.map((log, idx) => (
//                   <li key={idx}>{log}</li>
//                 ))}
//               </ul>
//             </div>
//           )}

//           {/* Migration Progress - Existing WebSocket component */}
//           {migrationStarted && (
//             <Migrationwebsocket
//               migrationBatch={effectiveMongoCollections.flatMap(mongoCol =>
//                 effectiveCouchCollections.map(couchCol => ({
//                   source: { 
//                     database: selectedDatabase, 
//                     collection: mongoCol 
//                   },
//                   target: { 
//                     bucket: selectedBucket, 
//                     scope: selectedScope, 
//                     collection: couchCol 
//                   }
//                 }))
//               )}
//             />
//           )}
//         </div>

//         {/* Function Migration Section */}
//         {showFunctionMigration && (
//           <div className="function-migration-section">
//             <Function 
//               selectedDatabase={selectedDatabase}
//               selectedBucket={selectedBucket}
//               selectedScope={selectedScope}
//             />
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }






// these code is working for all migrations perfectly 

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useAuth0 } from '@auth0/auth0-react';
import './Collection.css';
import Migrationwebsocket from './Migrationwebsocket';
import Function from './Function'; // Import the FunctionMigration component

const API_BASE = 'http://localhost:8080/api/transfer';

const prependAll = (arr) => (Array.isArray(arr) ? ['All', ...arr] : ['All']);

export default function Collection() {
  const { getAccessTokenSilently } = useAuth0();

  // MongoDB State
  const [databases, setDatabases] = useState([]);
  const [selectedDatabase, setSelectedDatabase] = useState('');
  const [collections, setCollections] = useState(['All']);
  const [selectedMongoCollections, setSelectedMongoCollections] = useState(['All']);
  const [mongoSearchTerm, setMongoSearchTerm] = useState('');

  // Couchbase State
  const [buckets, setBuckets] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [scopes, setScopes] = useState([]);
  const [selectedScope, setSelectedScope] = useState('');
  const [couchCollections, setCouchCollections] = useState(['All']);
  const [selectedCouchCollections, setSelectedCouchCollections] = useState(['All']);
  const [couchSearchTerm, setCouchSearchTerm] = useState('');

  // Status / errors
  const [error, setError] = useState(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [migrationStarted, setMigrationStarted] = useState(false);
  const [migrationCompleted, setMigrationCompleted] = useState(false);
  
  // New state for showing function migration
  const [showFunctionMigration, setShowFunctionMigration] = useState(false);

  // ADD MIGRATION LOGS STATE
  const [migrationLogs, setMigrationLogs] = useState([]);

  // ✅ ADD STATE TO TRACK MIGRATION SESSION (for reset functionality)
  const [migrationSessionId, setMigrationSessionId] = useState(null);

  const getAuthHeader = async () => {
    const token = await getAccessTokenSilently();
    return { Authorization: `Bearer ${token}` };
  };

  // ✅ GENERATE NEW SESSION ID FOR RESET
  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  // Auto-refresh data every 5 seconds
  useEffect(() => {
    const refreshData = async () => {
      if (isMigrating) return; // Don't refresh during migration

      try {
        setIsLoading(true);
        const headers = await getAuthHeader();

        // Refresh databases
        const dbRes = await axios.get(`${API_BASE}/databases`, { headers });
        if (Array.isArray(dbRes.data)) {
          setDatabases(dbRes.data);
          if (!selectedDatabase && dbRes.data.length) {
            setSelectedDatabase(dbRes.data[0]);
          }
        }

        // Refresh buckets
        const bucketRes = await axios.get(`${API_BASE}/buckets`, { headers });
        const bucketList = bucketRes.data?.buckets || [];
        setBuckets(bucketList);
        if (!selectedBucket && bucketList.length) {
          setSelectedBucket(bucketList[0]);
        }

        setLastRefresh(new Date());
      } catch (e) {
        console.error('Auto-refresh error:', e);
      } finally {
        setIsLoading(false);
      }
    };

    // Initial load
    refreshData();

    // Set up interval for auto-refresh
    const interval = setInterval(refreshData, 8000);
    return () => clearInterval(interval);
  }, [isMigrating, selectedDatabase, selectedBucket]);

  // Refresh collections when database changes or on auto-refresh
  useEffect(() => {
    const fetchCollections = async () => {
      if (!selectedDatabase) return;
     
      try {
        const headers = await getAuthHeader();
        const res = await axios.get(
          `${API_BASE}/databases/${encodeURIComponent(selectedDatabase)}/collections`,
          { headers }
        );
        if (Array.isArray(res.data)) {
          setCollections(prependAll(res.data));
        }
      } catch (e) {
        console.error('Failed to refresh collections:', e);
      }
    };

    fetchCollections();
    
    // Set up interval for auto-refresh of collections
    const interval = setInterval(fetchCollections, 5000);
    return () => clearInterval(interval);
  }, [selectedDatabase, lastRefresh]);

  // Refresh scopes and collections when bucket changes or on auto-refresh
  useEffect(() => {
    const fetchBucketData = async () => {
      if (!selectedBucket) return;
     
      try {
        const headers = await getAuthHeader();
        await axios.post(
          `${API_BASE}/select-bucket`,
          null,
          { headers, params: { bucketName: selectedBucket } }
        );
        const res = await axios.get(`${API_BASE}/couchbase-collections`, {
          headers,
          params: { bucketName: selectedBucket },
        });
       
        if (res.data && typeof res.data === 'object') {
          const mapping = res.data;
          const scopeList = Object.keys(mapping);
          setScopes(scopeList);
         
          if (!selectedScope && scopeList.length) {
            setSelectedScope(scopeList[0]);
          }
         
          const activeScope = selectedScope || (scopeList.length ? scopeList[0] : '');
          if (activeScope) {
            setCouchCollections(prependAll(mapping[activeScope] || []));
          }
        }
      } catch (e) {
        console.error('Failed to refresh bucket data:', e);
      }
    };

    fetchBucketData();
    
    // Set up interval for auto-refresh of scopes and collections
    const interval = setInterval(fetchBucketData, 5000);
    return () => clearInterval(interval);
  }, [selectedBucket, selectedScope, lastRefresh]);

  // Filter collections based on search term
  const filteredMongoCollections = useMemo(() => {
    return collections.filter(collection =>
      collection.toLowerCase().includes(mongoSearchTerm.toLowerCase())
    );
  }, [collections, mongoSearchTerm]);

  const filteredCouchCollections = useMemo(() => {
    return couchCollections.filter(collection =>
      collection.toLowerCase().includes(couchSearchTerm.toLowerCase())
    );
  }, [couchCollections, couchSearchTerm]);

  // Toggle MongoDB collection selection - UPDATED with proper "All" behavior
  const toggleMongoCollection = (col) => {
    if (col === 'All') {
      if (selectedMongoCollections.includes('All')) {
        // If "All" is already selected, deselect everything
        setSelectedMongoCollections([]);
      } else {
        // If "All" is not selected, select "All" and all collections
        setSelectedMongoCollections(['All', ...collections.filter(c => c !== 'All')]);
      }
    } else {
      setSelectedMongoCollections((prev) => {
        const withoutAll = prev.filter((c) => c !== 'All');
       
        if (withoutAll.includes(col)) {
          // Deselect this collection
          const newSelection = withoutAll.filter((c) => c !== col);
         
          // If no collections are selected, select "All"
          if (newSelection.length === 0) {
            return ['All'];
          }
          return newSelection;
        } else {
          // Select this collection
          const newSelection = [...withoutAll, col];
         
          // If all collections are selected, select "All" instead
          if (newSelection.length === collections.filter(c => c !== 'All').length) {
            return ['All'];
          }
          return newSelection;
        }
      });
    }
  };

  // Toggle Couchbase collection selection - UPDATED with proper "All" behavior
  const toggleCouchCollection = (col) => {
    if (col === 'All') {
      if (selectedCouchCollections.includes('All')) {
        // If "All" is already selected, deselect everything
        setSelectedCouchCollections([]);
      } else {
        // If "All" is not selected, select "All" and all collections
        setSelectedCouchCollections(['All', ...couchCollections.filter(c => c !== 'All')]);
      }
    } else {
      setSelectedCouchCollections((prev) => {
        const withoutAll = prev.filter((c) => c !== 'All');
       
        if (withoutAll.includes(col)) {
          // Deselect this collection
          const newSelection = withoutAll.filter((c) => c !== col);
         
          // If no collections are selected, select "All"
          if (newSelection.length === 0) {
            return ['All'];
          }
          return newSelection;
        } else {
          // Select this collection
          const newSelection = [...withoutAll, col];
         
          // If all collections are selected, select "All" instead
          if (newSelection.length === couchCollections.filter(c => c !== 'All').length) {
            return ['All'];
          }
          return newSelection;
        }
      });
    }
  };

  // Get effective collections to migrate (excluding 'All' if selected)
  const effectiveMongoCollections = useMemo(() => {
    if (selectedMongoCollections.includes('All')) {
      return collections.filter((c) => c !== 'All');
    }
    return selectedMongoCollections;
  }, [selectedMongoCollections, collections]);

  const effectiveCouchCollections = useMemo(() => {
    if (selectedCouchCollections.includes('All')) {
      return couchCollections.filter((c) => c !== 'All');
    }
    return selectedCouchCollections;
  }, [selectedCouchCollections, couchCollections]);

  // ✅ RESET FUNCTION FOR FRESH MIGRATION
  const resetMigration = () => {
    console.log('🔄 RESETTING MIGRATION - Starting fresh session');
    
    // Generate new session ID to force Migrationwebsocket to reset
    const newSessionId = generateSessionId();
    setMigrationSessionId(newSessionId);
    
    // Reset migration states
    setMigrationStarted(true); // Keep this true to show Migrationwebsocket
    setMigrationCompleted(false);
    setMigrationLogs([]);
    
    console.log('✅ READY FOR FRESH MIGRATION - New Session ID:', newSessionId);
  };

  // Handle migration process - UPDATED WITH RESET LOGIC
  const handleMigrate = async () => {
    setError(null);
   
    // Validation
    if (!selectedDatabase) {
      setError('Please select a MongoDB database');
      return;
    }
    if (!effectiveMongoCollections.length) {
      setError('Please select at least one MongoDB collection');
      return;
    }
    if (!selectedBucket) {
      setError('Please select a Couchbase bucket');
      return;
    }
    if (!selectedScope) {
      setError('Please select a Couchbase scope');
      return;
    }
    if (!effectiveCouchCollections.length) {
      setError('Please select at least one Couchbase collection');
      return;
    }

    // ✅ RESET BEFORE STARTING NEW MIGRATION
    resetMigration();
    
    setIsMigrating(true);
    
    const tokenHeader = await getAuthHeader();

    try {
      // Process each combination of source and target collections
      for (const mongoCol of effectiveMongoCollections) {
        for (const couchCol of effectiveCouchCollections) {
          // Add "in progress" log
          setMigrationLogs(prev => [...prev, `${mongoCol} → ${couchCol} migration in progress... ⏳`]);

          const payload = {
            mongoDatabase: selectedDatabase,
            mongoCollection: mongoCol,
            bucketName: selectedBucket,
            scopeName: selectedScope,
            collectionName: couchCol,
            sessionId: migrationSessionId, // ✅ Send session ID to backend for proper tracking
          };

          try {
            await axios.post(`${API_BASE}/transfer`, payload, {
              headers: {
                ...tokenHeader,
                'Content-Type': 'application/json',
              },
            });

            // Replace "in progress..." with "done ✅"
            setMigrationLogs(prev => {
              const updated = [...prev];
              updated[updated.length - 1] = `${mongoCol} → ${couchCol} migration done ✅`;
              return updated;
            });

          } catch (e) {
            console.error(`Failed to migrate: ${mongoCol} → ${couchCol}`, e);

            // Replace last one with failed ❌
            setMigrationLogs(prev => {
              const updated = [...prev];
              updated[updated.length - 1] = `${mongoCol} → ${couchCol} FAILED ❌`;
              return updated;
            });
          }
        }
      }
    } finally {
      setIsMigrating(false);
      setMigrationCompleted(true);
    }
  };

  // Toggle function migration view
  const toggleFunctionMigration = () => {
    setShowFunctionMigration(!showFunctionMigration);
  };

  return (
    <div className="migration-container">
      <div className="migration-header">
        <div className="refresh-info">
        </div>
      </div>

      <div className="migration-content">
        <div className="database-panels">
          {/* MongoDB Source Panel */}
          <div className="database-panel mongo-panel">
            <div className="panel-header">
              <h2>Source: MongoDB</h2>
            </div>
           
            <div className="form-group">
              <label>Database</label>
              <select
                value={selectedDatabase}
                onChange={(e) => setSelectedDatabase(e.target.value)}
                disabled={isLoading || isMigrating}
              >
                {databases.map((db) => (
                  <option key={db} value={db}>{db}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Collections</label>
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search collections..."
                  value={mongoSearchTerm}
                  onChange={(e) => setMongoSearchTerm(e.target.value)}
                  disabled={isMigrating}
                />
              </div>
              <div className="collections-list">
                {filteredMongoCollections.map((col) => (
                  <div key={col} className="collection-item">
                    <label>
                      <input
                        type="checkbox"
                        checked={selectedMongoCollections.includes(col)}
                        onChange={() => toggleMongoCollection(col)}
                        disabled={isMigrating}
                      />
                      <span>{col}</span>
                    </label>
                  </div>
                ))}
              </div>
              <div className="selection-hint">
                {selectedMongoCollections.includes('All')
                  ? 'All collections selected'
                  : `${selectedMongoCollections.filter(c => c !== 'All').length} selected`}
              </div>
            </div>
          </div>

          {/* Couchbase Target Panel */}
          <div className="database-panel couchbase-panel">
            <div className="panel-header">
              <h2>Target: Couchbase</h2>
            </div>
           
            <div className="form-group">
              <label>Bucket</label>
              <select
                value={selectedBucket}
                onChange={(e) => setSelectedBucket(e.target.value)}
                disabled={isLoading || isMigrating}
              >
                {buckets.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Scope</label>
              <select
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                disabled={isLoading || isMigrating}
              >
                {scopes.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Collections</label>
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search collections..."
                  value={couchSearchTerm}
                  onChange={(e) => setCouchSearchTerm(e.target.value)}
                  disabled={isMigrating}
                />
              </div>
              <div className="collections-list">
                {filteredCouchCollections.map((col) => (
                  <div key={col} className="collection-item">
                    <label>
                      <input
                        type="checkbox"
                        checked={selectedCouchCollections.includes(col)}
                        onChange={() => toggleCouchCollection(col)}
                        disabled={isMigrating}
                      />
                      <span>{col}</span>
                    </label>
                  </div>
                ))}
              </div>
              <div className="selection-hint">
                {selectedCouchCollections.includes('All')
                  ? 'All collections selected'
                  : `${selectedCouchCollections.filter(c => c !== 'All').length} selected`}
              </div>
            </div>
          </div>
        </div>

        {/* Migration Controls */}
        <div className="migration-controls">
          {error && <div className="error-message">{error}</div>}
         
          <div className="button-row">
            {/* ✅ Start Migration Button - NOW WITH RESET LOGIC */}
            <button
              onClick={handleMigrate}
              disabled={isLoading || isMigrating}
              className="migrate-button"
            >
              {isMigrating ? (
                <>
                  <span className="spinner"></span>
                  Migrating...
                </>
              ) : 'Start Migration'}
            </button>

            {/* Migrate Functions Button - Always visible */}
            <button
              className="function-button"
              onClick={toggleFunctionMigration}
              disabled={isMigrating}
            >
              {showFunctionMigration ? 'Hide Functions' : 'Migrate Functions'}
            </button>
          </div>

          {/* ADD MIGRATION PROGRESS LOGS */}
          {migrationStarted && (
            <div className="migration-log">
              <h3>Migration Progress</h3>
              <ul>
                {migrationLogs.map((log, idx) => (
                  <li key={idx}>{log}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Migration Progress - Existing WebSocket component */}
          {migrationStarted && (
            <Migrationwebsocket
              key={migrationSessionId} // ✅ This forces Migrationwebsocket to reset when sessionId changes
              migrationBatch={effectiveMongoCollections.flatMap(mongoCol =>
                effectiveCouchCollections.map(couchCol => ({
                  source: { 
                    database: selectedDatabase, 
                    collection: mongoCol 
                  },
                  target: { 
                    bucket: selectedBucket, 
                    scope: selectedScope, 
                    collection: couchCol 
                  }
                }))
              )}
            />
          )}
        </div>

        {/* Function Migration Section */}
        {showFunctionMigration && (
          <div className="function-migration-section">
            <Function 
              selectedDatabase={selectedDatabase}
              selectedBucket={selectedBucket}
              selectedScope={selectedScope}
            />
          </div>
        )}
      </div>
    </div>
  );
}



