



// this is working fine for new backend code 

// import React, { useState, useEffect, useCallback } from 'react';
// import HBaseProgressbar from './HBaseProgressbar';
// import './HBaseMigration.css';

// const HBaseMigration = ({ onSettingsChange, onTableSelect }) => {
//   // HBase state
//   const [namespaces, setNamespaces] = useState([]);
//   const [tables, setTables] = useState([]);
//   const [selectedNamespace, setSelectedNamespace] = useState('');
//   const [selectedTables, setSelectedTables] = useState([]);

//   // Couchbase state
//   const [buckets, setBuckets] = useState([]);
//   const [scopes, setScopes] = useState([]);
//   const [collections, setCollections] = useState([]);
//   const [selectedBucket, setSelectedBucket] = useState('');
//   const [selectedScope, setSelectedScope] = useState('');
//   const [selectedCollection, setSelectedCollection] = useState('');

//   // Migration state
//   const [isLoading, setIsLoading] = useState(false);
//   const [isMigrating, setIsMigrating] = useState(false);
//   const [error, setError] = useState('');

//   const [showProgressBar, setShowProgressBar] = useState(false);
//   const [migrationId, setMigrationId] = useState(null);
//   const [currentMigratingTable, setCurrentMigratingTable] = useState('');
//   const [completedTables, setCompletedTables] = useState([]);
//   const [pendingTables, setPendingTables] = useState([]);
//   const [migrationMode, setMigrationMode] = useState('batch'); // 'batch' or 'sequential'

//   const API_BASE_URL = 'http://localhost:8080';

//   const fetchNamespaces = useCallback(async () => {
//     try {
//       const response = await fetch(`${API_BASE_URL}/api/migration/hbase/namespaces`);
//       if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
//       const data = await response.json();
//       setNamespaces(data);
//     } catch (err) {
//       console.error('Failed to fetch namespaces:', err);
//     }
//   }, [API_BASE_URL]);

//   const fetchTables = useCallback(async () => {
//     if (!selectedNamespace) return;
//     try {
//       const response = await fetch(
//         `${API_BASE_URL}/api/migration/hbase/tables/${encodeURIComponent(selectedNamespace)}`
//       );
//       if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
//       const data = await response.json();
//       setTables(data);
//     } catch (err) {
//       console.error('Failed to fetch tables:', err);
//     }
//   }, [API_BASE_URL, selectedNamespace]);

//   const fetchBuckets = useCallback(async () => {
//     try {
//       const response = await fetch(`${API_BASE_URL}/api/couchbase/buckets`);
//       if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
//       const data = await response.json();
//       setBuckets(data);
//     } catch (err) {
//       console.error('Failed to fetch buckets:', err);
//     }
//   }, [API_BASE_URL]);

//   const fetchScopes = useCallback(async () => {
//     if (!selectedBucket) return;
//     try {
//       const response = await fetch(
//         `${API_BASE_URL}/api/couchbase/scopes?bucket=${encodeURIComponent(selectedBucket)}`
//       );
//       if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
//       const data = await response.json();
//       setScopes(data);
//     } catch (err) {
//       console.error('Failed to fetch scopes:', err);
//     }
//   }, [API_BASE_URL, selectedBucket]);

//   const fetchCollections = useCallback(async () => {
//     if (!selectedBucket || !selectedScope) return;
//     try {
//       const response = await fetch(
//         `${API_BASE_URL}/api/couchbase/collections?bucket=${encodeURIComponent(selectedBucket)}&scope=${encodeURIComponent(selectedScope)}`
//       );
//       if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
//       const data = await response.json();
//       setCollections(data);
//     } catch (err) {
//       console.error('Failed to fetch collections:', err);
//     }
//   }, [API_BASE_URL, selectedBucket, selectedScope]);

//   const handleTableCheckboxChange = (table, isChecked) => {
//     if (table === 'All') {
//       if (isChecked) {
//         setSelectedTables(['All', ...tables]);
//       } else {
//         setSelectedTables([]);
//       }
//     } else {
//       if (isChecked) {
//         setSelectedTables((prev) => [...prev, table]);
//       } else {
//         setSelectedTables((prev) => prev.filter((t) => t !== table && t !== 'All'));
//       }
//     }
//   };

//   const isTableSelected = (table) => {
//     if (table === 'All') {
//       return selectedTables.includes('All');
//     }
//     return selectedTables.includes('All') || selectedTables.includes(table);
//   };

//   const getTablesToDisplay = () => {
//     return ['All', ...tables];
//   };

//   const migrateTablesBatch = async (tablesToMigrate, migrationId) => {
//     const tableNames = tablesToMigrate.map((table) =>
//       table.includes(':') ? table.split(':')[1] : table
//     );

//     const migrationData = {
//       hbaseNamespace: selectedNamespace,
//       hbaseTables: tableNames,
//       couchbaseBucket: selectedBucket,
//       couchbaseScope: selectedScope,
//       couchbaseCollection: selectedCollection,
//       migrationId: migrationId,
//     };

//     console.log('Sending batch migration request:', migrationData);

//     const response = await fetch(`${API_BASE_URL}/api/migration/migrate`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(migrationData),
//     });

//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`Batch migration failed: ${errorText}`);
//     }

//     setCompletedTables(tableNames);
//     setPendingTables([]);
//     setCurrentMigratingTable('');

//     return response;
//   };

//   const migrateTablesSequentially = async (tablesToMigrate, migrationId) => {
//     for (const selectedTable of tablesToMigrate) {
//       const tableName = selectedTable.includes(':') ? selectedTable.split(':')[1] : selectedTable;

//       setCurrentMigratingTable(tableName);
//       setPendingTables((prev) => prev.filter((t) => t !== selectedTable));

//       const migrationData = {
//         hbaseNamespace: selectedNamespace,
//         hbaseTable: tableName,
//         couchbaseBucket: selectedBucket,
//         couchbaseScope: selectedScope,
//         couchbaseCollection: selectedCollection,
//         migrationId: migrationId,
//       };

//       console.log('Sending sequential migration request:', migrationData);

//       const response = await fetch(`${API_BASE_URL}/api/migration/migrate`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(migrationData),
//       });

//       if (!response.ok) {
//         const errorText = await response.text();
//         throw new Error(`Migration failed for table ${tableName}: ${errorText}`);
//       }

//       setCompletedTables((prev) => [...prev, tableName]);
//     }

//     setCurrentMigratingTable('');
//   };

//   const startMigration = async () => {
//     const tablesToMigrate = selectedTables.includes('All')
//       ? tables
//       : selectedTables.filter((t) => t !== 'All');

//     if (
//       !selectedNamespace ||
//       tablesToMigrate.length === 0 ||
//       !selectedBucket ||
//       !selectedScope ||
//       !selectedCollection
//     ) {
//       setError('Please select all required fields before starting migration');
//       return;
//     }

//     setIsMigrating(true);
//     setError('');
//     setShowProgressBar(true);
//     setCompletedTables([]);
//     setPendingTables([...tablesToMigrate]);

//     const thisMigrationId = Date.now();
//     setMigrationId(thisMigrationId);

//     try {
//       // Change migrationMode here to 'sequential' if desired
//       const migrationMode = 'batch';

//       if (migrationMode === 'batch') {
//         await migrateTablesBatch(tablesToMigrate, thisMigrationId);
//       } else {
//         await migrateTablesSequentially(tablesToMigrate, thisMigrationId);
//       }

//       if (onSettingsChange) {
//         onSettingsChange({
//           hbaseNamespace: selectedNamespace,
//           hbaseTables: tablesToMigrate,
//           couchbaseBucket: selectedBucket,
//           couchbaseScope: selectedScope,
//           couchbaseCollection: selectedCollection,
//           migrationStatus: 'completed',
//           migrationMode: migrationMode,
//         });
//       }
//     } catch (err) {
//       setError(err.message);
//       setCurrentMigratingTable('');

//       if (onSettingsChange) {
//         onSettingsChange({
//           hbaseNamespace: selectedNamespace,
//           hbaseTables: tablesToMigrate,
//           couchbaseBucket: selectedBucket,
//           couchbaseScope: selectedScope,
//           couchbaseCollection: selectedCollection,
//           migrationStatus: 'failed',
//           error: err.message,
//           migrationMode: migrationMode,
//         });
//       }
//     } finally {
//       setIsMigrating(false);
//     }
//   };

//   const handleMigrationEnd = (status) => {
//     if (status === 'ERROR') {
//       setError('Migration ended with error status.');
//     }
//   };

//   useEffect(() => {
//     fetchNamespaces();
//     fetchBuckets();
//   }, [fetchNamespaces, fetchBuckets]);

//   useEffect(() => {
//     if (selectedNamespace) {
//       fetchTables();
//     } else {
//       setTables([]);
//       setSelectedTables([]);
//     }
//   }, [selectedNamespace, fetchTables]);

//   useEffect(() => {
//     if (selectedBucket) {
//       fetchScopes();
//     } else {
//       setScopes([]);
//       setSelectedScope('');
//     }
//   }, [selectedBucket, fetchScopes]);

//   useEffect(() => {
//     if (selectedScope) {
//       fetchCollections();
//     } else {
//       setCollections([]);
//       setSelectedCollection('');
//     }
//   }, [selectedScope, fetchCollections]);

//   const handleNamespaceChange = (e) => {
//     setSelectedNamespace(e.target.value);
//     setSelectedTables([]);
//   };

//   const clearError = () => {
//     setError('');
//   };

//   const tablesToDisplay = getTablesToDisplay();
//   const tablesToMigrate = selectedTables.includes('All')
//     ? tables
//     : selectedTables.filter((t) => t !== 'All');

//   return (
//     <div className="migration-container">
//       {error && (
//         <div className="error-message">
//           {error}
//           <button onClick={clearError} className="clear-error-btn">
//             Dismiss
//           </button>
//         </div>
//       )}

//       <div className="migration-panels">
//         {/* Source: HBase */}
//         <div className="panel source-panel">
//           <h3>Source: HBase</h3>

//           <div className="form-group">
//             <label>Namespace:</label>
//             <select
//               value={selectedNamespace}
//               onChange={handleNamespaceChange}
//               disabled={isLoading}
//             >
//               <option value="">Select Namespace</option>
//               {namespaces.map((ns) => (
//                 <option key={ns} value={ns}>
//                   {ns}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div className="form-group">
//             <label>Select Tables:</label>
//             <div className="tables-checkbox-container">
//               {tablesToDisplay.map((table) => (
//                 <div key={table} className="checkbox-item">
//                   <label className="checkbox-label">
//                     <input
//                       type="checkbox"
//                       checked={isTableSelected(table)}
//                       onChange={(e) => handleTableCheckboxChange(table, e.target.checked)}
//                       disabled={isLoading || !selectedNamespace}
//                     />
//                     <span className="checkmark"></span>
//                     {table === 'All' ? 'All Tables' : table}
//                   </label>
//                 </div>
//               ))}
//             </div>
//             {tablesToMigrate.length > 0 && (
//               <div className="selection-info">
//                 {selectedTables.includes('All')
//                   ? `All ${tables.length} tables selected`
//                   : `${tablesToMigrate.length} table(s) selected`}
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Target: Couchbase */}
//         <div className="panel target-panel">
//           <h3>Target: Couchbase</h3>

//           <div className="form-group">
//             <label>Bucket:</label>
//             <select
//               value={selectedBucket}
//               onChange={(e) => setSelectedBucket(e.target.value)}
//               disabled={isLoading}
//             >
//               <option value="">Select Bucket</option>
//               {buckets.map((bucket) => (
//                 <option key={bucket} value={bucket}>
//                   {bucket}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div className="form-group">
//             <label>Scope:</label>
//             <select
//               value={selectedScope}
//               onChange={(e) => setSelectedScope(e.target.value)}
//               disabled={isLoading || !selectedBucket}
//             >
//               <option value="">Select Scope</option>
//               {scopes.map((scope) => (
//                 <option key={scope} value={scope}>
//                   {scope}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div className="form-group">
//             <label>Collection:</label>
//             <select
//               value={selectedCollection}
//               onChange={(e) => setSelectedCollection(e.target.value)}
//               disabled={isLoading || !selectedScope}
//             >
//               <option value="">Select Collection</option>
//               {collections.map((collection) => (
//                 <option key={collection} value={collection}>
//                   {collection}
//                 </option>
//               ))}
//             </select>
//           </div>
//         </div>
//       </div>

//       <div className="migration-controls">
//         <button
//           onClick={startMigration}
//           disabled={
//             isMigrating ||
//             !selectedNamespace ||
//             tablesToMigrate.length === 0 ||
//             !selectedBucket ||
//             !selectedScope ||
//             !selectedCollection
//           }
//           className="migration-button"
//         >
//           {isMigrating
//             ? `Migrating ${tablesToMigrate.length} Table(s)...`
//             : `Start Migration (${tablesToMigrate.length} Table(s))`}
//         </button>
//       </div>

//       {showProgressBar && (
//         <HBaseProgressbar
//           showProgress={showProgressBar}
//           migrationStarted={isMigrating}
//           migrationId={migrationId}
//           namespace={selectedNamespace}
//           bucket={selectedBucket}
//           scope={selectedScope}
//           collection={selectedCollection}
//           onMigrationEnd={handleMigrationEnd}
//           completedTables={completedTables}
//           pendingTables={pendingTables}
//           currentTable={currentMigratingTable}
//           migrationMode={migrationMode}
//         />
//       )}
//     </div>
//   );
// };

// export default HBaseMigration;




// this is working fine for new backend code for refresh option
import React, { useState, useEffect, useCallback } from 'react';
import HBaseProgressbar from './HBaseProgressbar';
import './HBaseMigration.css';

const HBaseMigration = ({ onSettingsChange, onTableSelect }) => {
  // HBase state
  const [namespaces, setNamespaces] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedNamespace, setSelectedNamespace] = useState('');
  const [selectedTables, setSelectedTables] = useState([]);

  // Couchbase state
  const [buckets, setBuckets] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [selectedScope, setSelectedScope] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');

  // Migration state
  const [isLoading, setIsLoading] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [error, setError] = useState('');

  const [showProgressBar, setShowProgressBar] = useState(false);
  const [migrationId, setMigrationId] = useState(null);
  const [currentMigratingTable, setCurrentMigratingTable] = useState('');
  const [completedTables, setCompletedTables] = useState([]);
  const [pendingTables, setPendingTables] = useState([]);
  const [migrationMode, setMigrationMode] = useState('batch'); // 'batch' or 'sequential'

  // Refresh states
  const [refreshingNamespaces, setRefreshingNamespaces] = useState(false);
  const [refreshingTables, setRefreshingTables] = useState(false);
  const [refreshingBuckets, setRefreshingBuckets] = useState(false);
  const [refreshingScopes, setRefreshingScopes] = useState(false);
  const [refreshingCollections, setRefreshingCollections] = useState(false);

  const API_BASE_URL = 'http://localhost:8080';

  const fetchNamespaces = useCallback(async (showLoading = true) => {
    if (showLoading) setRefreshingNamespaces(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/migration/hbase/namespaces`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setNamespaces(data);
    } catch (err) {
      console.error('Failed to fetch namespaces:', err);
    } finally {
      if (showLoading) setRefreshingNamespaces(false);
    }
  }, [API_BASE_URL]);

  const fetchTables = useCallback(async (showLoading = true) => {
    if (!selectedNamespace) return;
    if (showLoading) setRefreshingTables(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/migration/hbase/tables/${encodeURIComponent(selectedNamespace)}`
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setTables(data);
    } catch (err) {
      console.error('Failed to fetch tables:', err);
    } finally {
      if (showLoading) setRefreshingTables(false);
    }
  }, [API_BASE_URL, selectedNamespace]);

  const fetchBuckets = useCallback(async (showLoading = true) => {
    if (showLoading) setRefreshingBuckets(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/couchbase/buckets`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setBuckets(data);
    } catch (err) {
      console.error('Failed to fetch buckets:', err);
    } finally {
      if (showLoading) setRefreshingBuckets(false);
    }
  }, [API_BASE_URL]);

  const fetchScopes = useCallback(async (showLoading = true) => {
    if (!selectedBucket) return;
    if (showLoading) setRefreshingScopes(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/couchbase/scopes?bucket=${encodeURIComponent(selectedBucket)}`
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setScopes(data);
    } catch (err) {
      console.error('Failed to fetch scopes:', err);
    } finally {
      if (showLoading) setRefreshingScopes(false);
    }
  }, [API_BASE_URL, selectedBucket]);

  const fetchCollections = useCallback(async (showLoading = true) => {
    if (!selectedBucket || !selectedScope) return;
    if (showLoading) setRefreshingCollections(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/couchbase/collections?bucket=${encodeURIComponent(selectedBucket)}&scope=${encodeURIComponent(selectedScope)}`
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      setCollections(data);
    } catch (err) {
      console.error('Failed to fetch collections:', err);
    } finally {
      if (showLoading) setRefreshingCollections(false);
    }
  }, [API_BASE_URL, selectedBucket, selectedScope]);

  // Auto-refresh functions
  const refreshNamespaces = () => {
    fetchNamespaces(true);
  };

  const refreshTables = () => {
    if (selectedNamespace) {
      fetchTables(true);
    }
  };

  const refreshBuckets = () => {
    fetchBuckets(true);
  };

  const refreshScopes = () => {
    if (selectedBucket) {
      fetchScopes(true);
    }
  };

  const refreshCollections = () => {
    if (selectedBucket && selectedScope) {
      fetchCollections(true);
    }
  };

  const handleTableCheckboxChange = (table, isChecked) => {
    if (table === 'All') {
      if (isChecked) {
        setSelectedTables(['All', ...tables]);
      } else {
        setSelectedTables([]);
      }
    } else {
      if (isChecked) {
        setSelectedTables((prev) => [...prev, table]);
      } else {
        setSelectedTables((prev) => prev.filter((t) => t !== table && t !== 'All'));
      }
    }
  };

  const isTableSelected = (table) => {
    if (table === 'All') {
      return selectedTables.includes('All');
    }
    return selectedTables.includes('All') || selectedTables.includes(table);
  };

  const getTablesToDisplay = () => {
    return ['All', ...tables];
  };

  const migrateTablesBatch = async (tablesToMigrate, migrationId) => {
    const tableNames = tablesToMigrate.map((table) =>
      table.includes(':') ? table.split(':')[1] : table
    );

    const migrationData = {
      hbaseNamespace: selectedNamespace,
      hbaseTables: tableNames,
      couchbaseBucket: selectedBucket,
      couchbaseScope: selectedScope,
      couchbaseCollection: selectedCollection,
      migrationId: migrationId,
    };

    console.log('Sending batch migration request:', migrationData);

    const response = await fetch(`${API_BASE_URL}/api/migration/migrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(migrationData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Batch migration failed: ${errorText}`);
    }

    setCompletedTables(tableNames);
    setPendingTables([]);
    setCurrentMigratingTable('');

    return response;
  };

  const migrateTablesSequentially = async (tablesToMigrate, migrationId) => {
    for (const selectedTable of tablesToMigrate) {
      const tableName = selectedTable.includes(':') ? selectedTable.split(':')[1] : selectedTable;

      setCurrentMigratingTable(tableName);
      setPendingTables((prev) => prev.filter((t) => t !== selectedTable));

      const migrationData = {
        hbaseNamespace: selectedNamespace,
        hbaseTable: tableName,
        couchbaseBucket: selectedBucket,
        couchbaseScope: selectedScope,
        couchbaseCollection: selectedCollection,
        migrationId: migrationId,
      };

      console.log('Sending sequential migration request:', migrationData);

      const response = await fetch(`${API_BASE_URL}/api/migration/migrate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(migrationData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Migration failed for table ${tableName}: ${errorText}`);
      }

      setCompletedTables((prev) => [...prev, tableName]);
    }

    setCurrentMigratingTable('');
  };

  const startMigration = async () => {
    const tablesToMigrate = selectedTables.includes('All')
      ? tables
      : selectedTables.filter((t) => t !== 'All');

    if (
      !selectedNamespace ||
      tablesToMigrate.length === 0 ||
      !selectedBucket ||
      !selectedScope ||
      !selectedCollection
    ) {
      setError('Please select all required fields before starting migration');
      return;
    }

    setIsMigrating(true);
    setError('');
    setShowProgressBar(true);
    setCompletedTables([]);
    setPendingTables([...tablesToMigrate]);

    const thisMigrationId = Date.now();
    setMigrationId(thisMigrationId);

    try {
      // Change migrationMode here to 'sequential' if desired
      const migrationMode = 'batch';

      if (migrationMode === 'batch') {
        await migrateTablesBatch(tablesToMigrate, thisMigrationId);
      } else {
        await migrateTablesSequentially(tablesToMigrate, thisMigrationId);
      }

      if (onSettingsChange) {
        onSettingsChange({
          hbaseNamespace: selectedNamespace,
          hbaseTables: tablesToMigrate,
          couchbaseBucket: selectedBucket,
          couchbaseScope: selectedScope,
          couchbaseCollection: selectedCollection,
          migrationStatus: 'completed',
          migrationMode: migrationMode,
        });
      }
    } catch (err) {
      setError(err.message);
      setCurrentMigratingTable('');

      if (onSettingsChange) {
        onSettingsChange({
          hbaseNamespace: selectedNamespace,
          hbaseTables: tablesToMigrate,
          couchbaseBucket: selectedBucket,
          couchbaseScope: selectedScope,
          couchbaseCollection: selectedCollection,
          migrationStatus: 'failed',
          error: err.message,
          migrationMode: migrationMode,
        });
      }
    } finally {
      setIsMigrating(false);
    }
  };

  const handleMigrationEnd = (status) => {
    if (status === 'ERROR') {
      setError('Migration ended with error status.');
    }
  };

  // Auto-refresh effect
  useEffect(() => {
    // Initial load
    fetchNamespaces(false);
    fetchBuckets(false);

    // Set up auto-refresh interval (every 30 seconds)
    const interval = setInterval(() => {
      fetchNamespaces(false);
      if (selectedNamespace) fetchTables(false);
      fetchBuckets(false);
      if (selectedBucket) fetchScopes(false);
      if (selectedBucket && selectedScope) fetchCollections(false);
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [fetchNamespaces, fetchBuckets, fetchTables, fetchScopes, fetchCollections, selectedNamespace, selectedBucket, selectedScope]);

  useEffect(() => {
    if (selectedNamespace) {
      fetchTables(false);
    } else {
      setTables([]);
      setSelectedTables([]);
    }
  }, [selectedNamespace, fetchTables]);

  useEffect(() => {
    if (selectedBucket) {
      fetchScopes(false);
    } else {
      setScopes([]);
      setSelectedScope('');
    }
  }, [selectedBucket, fetchScopes]);

  useEffect(() => {
    if (selectedScope) {
      fetchCollections(false);
    } else {
      setCollections([]);
      setSelectedCollection('');
    }
  }, [selectedScope, fetchCollections]);

  const handleNamespaceChange = (e) => {
    setSelectedNamespace(e.target.value);
    setSelectedTables([]);
  };

  const clearError = () => {
    setError('');
  };

  const tablesToDisplay = getTablesToDisplay();
  const tablesToMigrate = selectedTables.includes('All')
    ? tables
    : selectedTables.filter((t) => t !== 'All');

  return (
    <div className="migration-container">
      {error && (
        <div className="error-message">
          {error}
          <button onClick={clearError} className="clear-error-btn">
            Dismiss
          </button>
        </div>
      )}

      <div className="migration-panels">
        {/* Source: HBase */}
        <div className="panel source-panel">
          <div className="panel-header">
            <h3>Source: HBase</h3>
            {/* <button 
              onClick={refreshNamespaces} 
              disabled={refreshingNamespaces}
              className="refresh-btn"
              title="Refresh namespaces"
            >
              {refreshingNamespaces ? '🔄' : '↻'}
            </button> */}
          </div>

          <div className="form-group">
            <label>Namespace:</label>
            <div className="select-with-refresh">
              <select
                value={selectedNamespace}
                onChange={handleNamespaceChange}
                disabled={isLoading}
              >
                <option value="">Select Namespace</option>
                {namespaces.map((ns) => (
                  <option key={ns} value={ns}>
                    {ns}
                  </option>
                ))}
              </select>
              {/* {selectedNamespace && (
                <button 
                  onClick={refreshTables} 
                  disabled={refreshingTables}
                  className="refresh-btn small"
                  title="Refresh tables"
                >
                  {refreshingTables ? '🔄' : '↻'}
                </button>
              )} */}
            </div>
          </div>

          <div className="form-group">
            <label>Select Tables:</label>
            <div className="tables-checkbox-container">
              {tablesToDisplay.map((table) => (
                <div key={table} className="checkbox-item">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={isTableSelected(table)}
                      onChange={(e) => handleTableCheckboxChange(table, e.target.checked)}
                      disabled={isLoading || !selectedNamespace}
                    />
                    <span className="checkmark"></span>
                    {table === 'All' ? 'All Tables' : table}
                  </label>
                </div>
              ))}
            </div>
            {tablesToMigrate.length > 0 && (
              <div className="selection-info">
                {selectedTables.includes('All')
                  ? `All ${tables.length} tables selected`
                  : `${tablesToMigrate.length} table(s) selected`}
              </div>
            )}
          </div>
        </div>

        {/* Target: Couchbase */}
        <div className="panel target-panel">
          <div className="panel-header">
            <h3>Target: Couchbase</h3>
            {/* <button 
              onClick={refreshBuckets} 
              disabled={refreshingBuckets}
              className="refresh-btn"
              title="Refresh buckets"
            >
              {refreshingBuckets ? '🔄' : '↻'}
            </button> */}
          </div>

          <div className="form-group">
            <label>Bucket:</label>
            <div className="select-with-refresh">
              <select
                value={selectedBucket}
                onChange={(e) => setSelectedBucket(e.target.value)}
                disabled={isLoading}
              >
                <option value="">Select Bucket</option>
                {buckets.map((bucket) => (
                  <option key={bucket} value={bucket}>
                    {bucket}
                  </option>
                ))}
              </select>
              {/* {selectedBucket && (
                <button 
                  onClick={refreshScopes} 
                  disabled={refreshingScopes}
                  className="refresh-btn small"
                  title="Refresh scopes"
                >
                  {refreshingScopes ? '🔄' : '↻'}
                </button>
              )} */}
            </div>
          </div>

          <div className="form-group">
            <label>Scope:</label>
            <div className="select-with-refresh">
              <select
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                disabled={isLoading || !selectedBucket}
              >
                <option value="">Select Scope</option>
                {scopes.map((scope) => (
                  <option key={scope} value={scope}>
                    {scope}
                  </option>
                ))}
              </select>
              {/* {selectedScope && (
                <button 
                  onClick={refreshCollections} 
                  disabled={refreshingCollections}
                  className="refresh-btn small"
                  title="Refresh collections"
                >
                  {refreshingCollections ? '🔄' : '↻'}
                </button>
              )} */}
            </div>
          </div>

          <div className="form-group">
            <label>Collection:</label>
            <select
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              disabled={isLoading || !selectedScope}
            >
              <option value="">Select Collection</option>
              {collections.map((collection) => (
                <option key={collection} value={collection}>
                  {collection}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="migration-controls">
        <button
          onClick={startMigration}
          disabled={
            isMigrating ||
            !selectedNamespace ||
            tablesToMigrate.length === 0 ||
            !selectedBucket ||
            !selectedScope ||
            !selectedCollection
          }
          className="migration-button"
        >
          {isMigrating
            ? `Migrating ${tablesToMigrate.length} Table(s)...`
            : `Start Migration (${tablesToMigrate.length} Table(s))`}
        </button>
      </div>

      {showProgressBar && (
        <HBaseProgressbar
          showProgress={showProgressBar}
          migrationStarted={isMigrating}
          migrationId={migrationId}
          namespace={selectedNamespace}
          bucket={selectedBucket}
          scope={selectedScope}
          collection={selectedCollection}
          onMigrationEnd={handleMigrationEnd}
          completedTables={completedTables}
          pendingTables={pendingTables}
          currentTable={currentMigratingTable}
          migrationMode={migrationMode}
        />
      )}
    </div>
  );
};

export default HBaseMigration;

