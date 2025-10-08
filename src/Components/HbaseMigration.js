// these code is working for all functionalities 


import React, { useState, useEffect, useCallback } from 'react';
import HBaseProgressbar from './HBaseProgressbar';
import './HBaseMigration.css';

const HBaseMigration = ({ onSettingsChange, onTableSelect }) => {
  // HBase state
  const [namespaces, setNamespaces] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedNamespace, setSelectedNamespace] = useState('');
  const [selectedTables, setSelectedTables] = useState([]);
  const [hbaseSearchTerm, setHbaseSearchTerm] = useState('');

  // Couchbase state
  const [buckets, setBuckets] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [collections, setCollections] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [selectedScope, setSelectedScope] = useState('');
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [couchbaseSearchTerm, setCouchbaseSearchTerm] = useState('');

  // Migration state
  const [isLoading, setIsLoading] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [error, setError] = useState('');

  const [showProgressBar, setShowProgressBar] = useState(false);
  const [migrationId, setMigrationId] = useState(null);
  const [completedTables, setCompletedTables] = useState([]);
  const [pendingTables, setPendingTables] = useState([]);
  const [migrationMode, setMigrationMode] = useState('batch');

  const API_BASE_URL = 'http://localhost:8080';

  // Enhanced JWT token management
  const getAuthHeader = () => {
    const token = localStorage.getItem('jwtToken') || sessionStorage.getItem('jwtToken');
    if (!token) {
      throw new Error('No JWT token found. Please login first.');
    }
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  // Enhanced fetch with JWT and error handling
  const fetchWithAuth = async (url, options = {}) => {
    try {
      const headers = getAuthHeader();
      const response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Authentication failed. Please login again.');
        }
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  };

  const fetchNamespaces = useCallback(async () => {
    try {
      const data = await fetchWithAuth(`${API_BASE_URL}/api/migration/hbase/namespaces`);
      setNamespaces(data);
    } catch (err) {
      console.error('Failed to fetch namespaces:', err);
      if (err.message.includes('JWT') || err.message.includes('token') || err.message.includes('auth')) {
        setError('Authentication required: ' + err.message);
      }
    }
  }, [API_BASE_URL]);

  const fetchTables = useCallback(async () => {
    if (!selectedNamespace) return;
    try {
      const data = await fetchWithAuth(
        `${API_BASE_URL}/api/migration/hbase/tables/${encodeURIComponent(selectedNamespace)}`
      );
      setTables(data);
    } catch (err) {
      console.error('Failed to fetch tables:', err);
      if (err.message.includes('JWT') || err.message.includes('token') || err.message.includes('auth')) {
        setError('Authentication required: ' + err.message);
      }
    }
  }, [API_BASE_URL, selectedNamespace]);

  const fetchBuckets = useCallback(async () => {
    try {
      const data = await fetchWithAuth(`${API_BASE_URL}/api/couchbase/buckets`);
      setBuckets(data);
    } catch (err) {
      console.error('Failed to fetch buckets:', err);
      if (err.message.includes('JWT') || err.message.includes('token') || err.message.includes('auth')) {
        setError('Authentication required: ' + err.message);
      }
    }
  }, [API_BASE_URL]);

  const fetchScopes = useCallback(async () => {
    if (!selectedBucket) return;
    try {
      const data = await fetchWithAuth(
        `${API_BASE_URL}/api/couchbase/scopes?bucket=${encodeURIComponent(selectedBucket)}`
      );
      setScopes(data);
    } catch (err) {
      console.error('Failed to fetch scopes:', err);
      if (err.message.includes('JWT') || err.message.includes('token') || err.message.includes('auth')) {
        setError('Authentication required: ' + err.message);
      }
    }
  }, [API_BASE_URL, selectedBucket]);

  const fetchCollections = useCallback(async () => {
    if (!selectedBucket || !selectedScope) return;
    try {
      const data = await fetchWithAuth(
        `${API_BASE_URL}/api/couchbase/collections?bucket=${encodeURIComponent(selectedBucket)}&scope=${encodeURIComponent(selectedScope)}`
      );
      setCollections(data);
    } catch (err) {
      console.error('Failed to fetch collections:', err);
      if (err.message.includes('JWT') || err.message.includes('token') || err.message.includes('auth')) {
        setError('Authentication required: ' + err.message);
      }
    }
  }, [API_BASE_URL, selectedBucket, selectedScope]);

  // Handle table checkbox selection
  const handleTableCheckboxChange = (table, isChecked) => {
    if (table === 'All') {
      if (isChecked) {
        setSelectedTables(['All', ...tables]);
      } else {
        setSelectedTables([]);
      }
    } else {
      setSelectedTables((prev) => {
        const withoutAll = prev.filter((t) => t !== 'All');
        if (isChecked) {
          const newSelection = [...withoutAll, table];
          if (newSelection.length === tables.length) {
            return ['All'];
          }
          return newSelection;
        } else {
          const newSelection = withoutAll.filter((t) => t !== table);
          if (newSelection.length === 0) {
            return ['All'];
          }
          return newSelection;
        }
      });
    }
  };

  // Handle collection checkbox selection
  const handleCollectionCheckboxChange = (collection, isChecked) => {
    if (collection === 'All') {
      if (isChecked) {
        setSelectedCollections(['All', ...collections]);
      } else {
        setSelectedCollections([]);
      }
    } else {
      setSelectedCollections((prev) => {
        const withoutAll = prev.filter((c) => c !== 'All');
        if (isChecked) {
          const newSelection = [...withoutAll, collection];
          if (newSelection.length === collections.length) {
            return ['All'];
          }
          return newSelection;
        } else {
          const newSelection = withoutAll.filter((c) => c !== collection);
          if (newSelection.length === 0) {
            return ['All'];
          }
          return newSelection;
        }
      });
    }
  };

  const isTableSelected = (table) => {
    if (table === 'All') {
      return selectedTables.includes('All');
    }
    return selectedTables.includes('All') || selectedTables.includes(table);
  };

  const isCollectionSelected = (collection) => {
    if (collection === 'All') {
      return selectedCollections.includes('All');
    }
    return selectedCollections.includes('All') || selectedCollections.includes(collection);
  };

  const getTablesToDisplay = () => {
    return ['All', ...tables];
  };

  const getCollectionsToDisplay = () => {
    return ['All', ...collections];
  };

  // Filter tables and collections based on search terms
  const filteredTables = getTablesToDisplay().filter(table =>
    table.toLowerCase().includes(hbaseSearchTerm.toLowerCase())
  );

  const filteredCollections = getCollectionsToDisplay().filter(collection =>
    collection.toLowerCase().includes(couchbaseSearchTerm.toLowerCase())
  );

  const migrateTablesBatch = async (tablesToMigrate, collectionsToMigrate, migrationId) => {
    console.log('🔄 [BATCH] Starting batch migration for tables:', tablesToMigrate);

    const tableNames = tablesToMigrate.map((table) =>
      table.includes(':') ? table.split(':')[1] : table
    );

    const collectionNames = collectionsToMigrate.map((collection) =>
      collection.includes(':') ? collection.split(':')[1] : collection
    );

    // Use the first collection for all tables
    const targetCollection = collectionNames[0];

    if (!targetCollection) {
      throw new Error('No valid collection selected');
    }

    const migrationData = {
      hbaseNamespace: selectedNamespace,
      hbaseTables: tableNames, // Send ALL tables
      couchbaseBucket: selectedBucket,
      couchbaseScope: selectedScope,
      couchbaseCollection: targetCollection,
      migrationId: migrationId,
    };

    console.log('📤 [BATCH] Sending batch migration request:', migrationData);

    const response = await fetchWithAuth(`${API_BASE_URL}/api/migration/migrate`, {
      method: 'POST',
      body: JSON.stringify(migrationData),
    });

    console.log('✅ [BATCH] Migration started successfully');
    return response;
  };

  const startMigration = async () => {
    console.log('🚀 [START] Starting migration for multiple tables');
    
    const token = localStorage.getItem('jwtToken') || sessionStorage.getItem('jwtToken');
    if (!token) {
      setError('Please login first to start migration.');
      return;
    }

    const tablesToMigrate = selectedTables.includes('All')
      ? tables
      : selectedTables.filter((t) => t !== 'All');

    const collectionsToMigrate = selectedCollections.includes('All')
      ? collections
      : selectedCollections.filter((c) => c !== 'All');

    if (tablesToMigrate.length === 0 || collectionsToMigrate.length === 0) {
      setError('Please select tables and collections before starting migration');
      return;
    }

    console.log('🔄 [STATE] Setting up migration for tables:', tablesToMigrate);

    setIsMigrating(true);
    setError('');
    setShowProgressBar(true);
    setCompletedTables([]);
    setPendingTables([...tablesToMigrate]);

    const thisMigrationId = `migration-${Date.now()}`;
    setMigrationId(thisMigrationId);

    console.log('📝 [MIGRATION INFO]', {
      migrationId: thisMigrationId,
      tablesToMigrate,
      collectionsToMigrate,
      selectedNamespace,
      selectedBucket,
      selectedScope
    });

    try {
      console.log('🔄 [BATCH] Calling migrateTablesBatch...');
      
      await migrateTablesBatch(tablesToMigrate, collectionsToMigrate, thisMigrationId);

      console.log('✅ [BATCH] migrateTablesBatch completed successfully');

      if (onSettingsChange) {
        onSettingsChange({
          hbaseNamespace: selectedNamespace,
          hbaseTables: tablesToMigrate,
          couchbaseBucket: selectedBucket,
          couchbaseScope: selectedScope,
          couchbaseCollections: collectionsToMigrate,
          migrationStatus: 'started',
          migrationMode: 'batch',
          migrationId: thisMigrationId,
        });
      }

    } catch (err) {
      console.error('❌ [ERROR] Migration failed:', err);
      setError(err.message);
      setShowProgressBar(false);
      setIsMigrating(false);
    }
  };

  // ✅ FIXED: Enhanced migration end handler for multiple tables
  const handleMigrationEnd = useCallback((status, finalStats) => {
    console.log('🏁 [COMPLETION] handleMigrationEnd called with:', { status, finalStats });
    
    if (finalStats?.table) {
      // Add completed table to completedTables
      setCompletedTables(prev => {
        const newCompleted = [...prev, finalStats.table];
        console.log('✅ [COMPLETED TABLES] Updated:', newCompleted);
        return newCompleted;
      });
      
      // Remove from pending tables
      setPendingTables(prev => {
        const newPending = prev.filter(table => table !== finalStats.table);
        console.log('📋 [PENDING TABLES] Updated:', newPending);
        return newPending;
      });
    }

    // Check if all migrations are complete
    const allCompleted = pendingTables.length === 1 && finalStats?.table; // After current table completes
    
    if (allCompleted) {
      console.log('🎉 [ALL COMPLETE] All tables migrated successfully!');
      setIsMigrating(false);
      
      if (onSettingsChange) {
        onSettingsChange({
          migrationStatus: 'completed',
          completedAt: new Date().toISOString(),
          finalStats: finalStats
        });
      }
    } else if (status === 'ERROR') {
      console.error('❌ [ERROR] Migration failed');
      setError('Migration failed. Check backend logs for details.');
      setIsMigrating(false);
    } else if (status === 'COMPLETED_WITH_ERRORS') {
      console.warn('⚠️ [COMPLETION] Migration completed with errors');
      setError('Migration completed with errors. Check backend logs for details.');
      // Don't set isMigrating to false here - let the next table continue
    }
    
    console.log('🔍 [MIGRATION STATE] After completion:', {
      isMigrating,
      pendingTables: pendingTables.length,
      completedTables: completedTables.length
    });
  }, [pendingTables, onSettingsChange, isMigrating]);

  // Auto-refresh effect
  useEffect(() => {
    // Initial load
    fetchNamespaces();
    fetchBuckets();

    // Set up auto-refresh interval (every 30 seconds)
    const interval = setInterval(() => {
      fetchNamespaces();
      if (selectedNamespace) fetchTables();
      fetchBuckets();
      if (selectedBucket) fetchScopes();
      if (selectedBucket && selectedScope) fetchCollections();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchNamespaces, fetchBuckets, selectedNamespace, selectedBucket, selectedScope]);

  useEffect(() => {
    if (selectedNamespace) {
      fetchTables();
    } else {
      setTables([]);
      setSelectedTables([]);
    }
  }, [selectedNamespace, fetchTables]);

  useEffect(() => {
    if (selectedBucket) {
      fetchScopes();
    } else {
      setScopes([]);
      setSelectedScope('');
    }
  }, [selectedBucket, fetchScopes]);

  useEffect(() => {
    if (selectedScope) {
      fetchCollections();
    } else {
      setCollections([]);
      setSelectedCollections([]);
    }
  }, [selectedScope, fetchCollections]);

  const handleNamespaceChange = (e) => {
    setSelectedNamespace(e.target.value);
    setSelectedTables([]);
  };

  const handleScopeChange = (e) => {
    setSelectedScope(e.target.value);
    setSelectedCollections([]);
  };

  const clearError = () => {
    setError('');
  };

  // Calculate tables and collections to migrate
  const tablesToMigrate = selectedTables.includes('All')
    ? tables
    : selectedTables.filter((t) => t !== 'All');

  const collectionsToMigrate = selectedCollections.includes('All')
    ? collections
    : selectedCollections.filter((c) => c !== 'All');

  // Add authentication check on component mount
  useEffect(() => {
    const token = localStorage.getItem('jwtToken') || sessionStorage.getItem('jwtToken');
    if (!token) {
      setError('Please login to access migration features.');
    } else {
      fetchNamespaces();
      fetchBuckets();
    }
  }, []);

  // Debug effect to track state changes
  useEffect(() => {
    console.log('🔍 [STATE TRACKER] Migration state:', {
      isMigrating,
      showProgressBar,
      pendingTables,
      completedTables,
      migrationId
    });
  }, [isMigrating, showProgressBar, pendingTables, completedTables, migrationId]);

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
          </div>

          <div className="form-group">
            <label>Namespace:</label>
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
          </div>

          <div className="form-group">
            <label>Select Tables:</label>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search tables..."
                value={hbaseSearchTerm}
                onChange={(e) => setHbaseSearchTerm(e.target.value)}
                disabled={isMigrating}
              />
            </div>
            <div className="collections-list">
              {filteredTables.map((table) => (
                <div key={table} className="collection-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={isTableSelected(table)}
                      onChange={(e) => handleTableCheckboxChange(table, e.target.checked)}
                      disabled={isLoading || !selectedNamespace}
                    />
                    <span>{table === 'All' ? 'All Tables' : table}</span>
                  </label>
                </div>
              ))}
            </div>
            <div className="selection-hint">
              {selectedTables.includes('All')
                ? 'All tables selected'
                : `${selectedTables.filter(t => t !== 'All').length} selected`}
            </div>
          </div>
        </div>

        {/* Target: Couchbase */}
        <div className="panel target-panel">
          <div className="panel-header">
            <h3>Target: Couchbase</h3>
          </div>

          <div className="form-group">
            <label>Bucket:</label>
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
          </div>

          <div className="form-group">
            <label>Scope:</label>
            <select
              value={selectedScope}
              onChange={handleScopeChange}
              disabled={isLoading || !selectedBucket}
            >
              <option value="">Select Scope</option>
              {scopes.map((scope) => (
                <option key={scope} value={scope}>
                  {scope}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Select Collections:</label>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search collections..."
                value={couchbaseSearchTerm}
                onChange={(e) => setCouchbaseSearchTerm(e.target.value)}
                disabled={isMigrating}
              />
            </div>
            <div className="collections-list">
              {filteredCollections.map((collection) => (
                <div key={collection} className="collection-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={isCollectionSelected(collection)}
                      onChange={(e) => handleCollectionCheckboxChange(collection, e.target.checked)}
                      disabled={isLoading || !selectedScope}
                    />
                    <span>{collection === 'All' ? 'All Collections' : collection}</span>
                  </label>
                </div>
              ))}
            </div>
            <div className="selection-hint">
              {selectedCollections.includes('All')
                ? 'All collections selected'
                : `${selectedCollections.filter(c => c !== 'All').length} selected`}
            </div>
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
            collectionsToMigrate.length === 0 ||
            !(localStorage.getItem('jwtToken') || sessionStorage.getItem('jwtToken'))
          }
          className="migration-button"
        >
          {isMigrating
            ? `Migrating ${tablesToMigrate.length} Table(s)...`
            : `Start Migration (${tablesToMigrate.length} Table(s) → ${collectionsToMigrate.length} Collection(s))`}
        </button>
      </div>

      {showProgressBar && (
        <HBaseProgressbar
          showProgress={showProgressBar}
          migrationStarted={isMigrating}
          migrationId={migrationId}
          namespace={selectedNamespace}
          table={pendingTables[0] || ''}  // Show current table being migrated
          bucket={selectedBucket}
          scope={selectedScope}
          collection={selectedCollections[0] || ''}
          onMigrationEnd={handleMigrationEnd}
          completedTables={completedTables}
          pendingTables={pendingTables}
          isMultiTable={tablesToMigrate.length > 1} // Enable multi-table mode
        />
      )}
    </div>
  );
};

export default HBaseMigration;