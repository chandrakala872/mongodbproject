import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import "./Collection1.css";
 
const HIVE_API_BASE = "http://localhost:8080/api/hive";
const COUCHBASE_API_BASE = "http://localhost:8080/api/couchbase";
const MIGRATION_API_BASE = "http://localhost:8080/api/migrate";
 
const HiveMigrationAnalysis = ({ onConnected = () => {}, setMigrationData, setCdcStatus }) => {
  const [migrationParams, setMigrationParams] = useState(null);
  const [databases, setDatabases] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedDb, setSelectedDb] = useState("");
  const [selectedTables, setSelectedTables] = useState([]);
  const [tableSearch, setTableSearch] = useState("");
  const [buckets, setBuckets] = useState([]);
  const [selectedBucket, setSelectedBucket] = useState("");
  const [scopes, setScopes] = useState([]);
  const [selectedScope, setSelectedScope] = useState("");
  const [collections, setCollections] = useState([]);
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [collectionSearch, setCollectionSearch] = useState("");
  const [migrationResults, setMigrationResults] = useState([]);
  const [isMigrating, setIsMigrating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [docsTransferred, setDocsTransferred] = useState(0);
  const [timeTakenMs, setTimeTakenMs] = useState(0);
  const migrationStartTimeRef = useRef(null);
  const [progressMsg, setProgressMsg] = useState(null);
  const stompClientRef = useRef(null);
  const selectAll = selectedTables.length === tables.length && tables.length > 0;
 
  // Filtering logic
  const filteredTables = tables.filter((t) =>
    t.toLowerCase().includes(tableSearch.toLowerCase())
  );
 
  const filteredCollections = collections.filter((c) => {
    const name = typeof c === "string" ? c : (c?.name ?? "").toString();
    return name.toLowerCase().includes(collectionSearch.toLowerCase());
  });
 
  useEffect(() => {
    const actualBucket = selectedBucket === "sameAsSource" ? selectedDb : selectedBucket;
    const actualScope = selectedBucket === "sameAsSource" ? selectedDb : selectedScope;
   
    if (
      selectedDb &&
      selectedTables.length > 0 &&
      actualBucket &&
      actualScope &&
      selectedCollections.length > 0
    ) {
      const params = {
        database: selectedDb,
        table: selectedTables[0],
        bucket: actualBucket,
        scope: actualScope,
        collection: selectedCollections[0],
      };
      setMigrationParams(params);
      setMigrationData(params);
    } else {
      setMigrationParams(null);
    }
  }, [selectedDb, selectedTables, selectedBucket, selectedScope, selectedCollections, setMigrationData]);
 
  // Fetch data functions
  useEffect(() => {
    axios.get(`${HIVE_API_BASE}/databases`)
      .then((res) => setDatabases(res.data || []))
      .catch((err) => console.error("Failed to fetch Hive databases:", err));
  }, []);
 
  useEffect(() => {
    if (!selectedDb) {
      setTables([]);
      setSelectedTables([]);
      return;
    }
    axios.get(`${HIVE_API_BASE}/databases/${selectedDb}/tables`)
      .then((res) => {
        setTables(res.data || []);
        setSelectedTables([]);
      })
      .catch((err) => console.error("Failed to fetch Hive tables:", err));
  }, [selectedDb]);
 
  useEffect(() => {
    axios.get(`${COUCHBASE_API_BASE}/buckets`)
      .then((res) => setBuckets(res.data || []))
      .catch((err) => console.error("Failed to fetch Couchbase buckets:", err));
  }, []);
 
  useEffect(() => {
    if (!selectedBucket) {
      setScopes([]);
      setSelectedScope("");
      setCollections([]);
      setSelectedCollections([]);
      return;
    }
   
    if (selectedBucket === "sameAsSource") {
      if (selectedDb) {
        setScopes([selectedDb]);
        setSelectedScope(selectedDb);
        const mappedCollections = selectedTables.map((t) => ({ name: t }));
        setCollections(mappedCollections);
        if (selectedTables.length > 0) {
          setSelectedCollections([selectedTables[0]]);
        }
      }
    } else {
      axios.get(`${COUCHBASE_API_BASE}/buckets/${selectedBucket}/scopes`)
        .then((res) => {
          const scopeNames = Array.isArray(res.data) ? res.data : Object.keys(res.data || {});
          setScopes(scopeNames);
          setSelectedScope("");
          setCollections([]);
          setSelectedCollections([]);
        })
        .catch((err) => {
          console.error("Failed to fetch scopes:", err);
          setScopes([]);
          setSelectedScope("");
          setCollections([]);
          setSelectedCollections([]);
        });
    }
  }, [selectedBucket, selectedDb, selectedTables]);
 
  const fetchCollections = (bucket, scope) => {
    axios.get(`${COUCHBASE_API_BASE}/buckets/${bucket}/scopes/${scope}/collections`)
      .then((res) => {
        const normalized = Array.isArray(res.data)
          ? res.data.map((c) => (typeof c === "string" ? { name: c } : c))
          : [];
        setCollections(normalized);
        setSelectedCollections([]);
      })
      .catch((err) => {
        console.error(`Failed to fetch collections for scope ${scope}:`, err);
        setCollections([]);
        setSelectedCollections([]);
      });
  };
 
  const handleScopeChange = (scopeName) => {
    setSelectedScope(scopeName);
    setSelectedCollections([]);
    if (scopeName && selectedBucket !== "sameAsSource") {
      fetchCollections(selectedBucket, scopeName);
    }
  };
 
  const handleCollectionToggle = (name) => {
    setSelectedCollections((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };
 
  const handleSelectAllTables = () => {
    if (selectAll) {
      setSelectedTables([]);
    } else {
      setSelectedTables([...tables]);
    }
  };
 
  const handleTableToggle = (table) => {
    setSelectedTables((prev) =>
      prev.includes(table) ? prev.filter((t) => t !== table) : [...prev, table]
    );
  };
 
  const handleBucketChange = (value) => {
    setSelectedBucket(value);
  };
 
  // WebSocket setup with CDC handling
  useEffect(() => {
    const socket = new SockJS("http://localhost:8080/ws");
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe("/topic/migration-progress", (msg) => {
          try {
            const message = JSON.parse(msg.body);
           
            // Handle CDC messages
            if (message.status === "CDC_STARTED") {
              // Fetch CDC status when CDC starts
              fetchCdcStatus();
            }
           
            if (message.status === "COMPLETED") {
              setProgressMsg(message);
            }
           
            if (message.status !== "CDC_STARTED" &&
                message.status !== "CDC_UPDATE" &&
                message.status !== "CDC_COMPLETED") {
              setProgressMsg(message);
            }
          } catch (e) {
            console.error("Invalid WebSocket message:", msg.body);
          }
        });
      },
      onStompError: (frame) => {
        console.error("STOMP error:", frame.headers["message"]);
      },
    });
    client.activate();
    stompClientRef.current = client;
 
    return () => client.deactivate();
  }, []);
 
  // Fetch CDC status
  const fetchCdcStatus = async () => {
    try {
      const response = await axios.get(`${MIGRATION_API_BASE}/cdc/status`);
      setCdcStatus(response.data);
    } catch (error) {
      console.error("Failed to fetch CDC status:", error);
    }
  };
 
  const handleMigration = async () => {
    if (selectedTables.length === 0 || selectedCollections.length === 0) {
      setMigrationResults([{ success: false, message: "Please select at least one table and one collection." }]);
      return;
    }
 
    setIsMigrating(true);
    setMigrationResults([]);
    setProgress(0);
    setDocsTransferred(0);
    setTimeTakenMs(0);
    migrationStartTimeRef.current = Date.now();
 
    const results = [];
    const targetCollection = selectedCollections[0];
    const actualBucket = selectedBucket === "sameAsSource" ? selectedDb : selectedBucket;
    const actualScope = selectedBucket === "sameAsSource" ? selectedDb : selectedScope;
 
    // If using "sameAsSource", first create the target structure
    if (selectedBucket === "sameAsSource") {
      try {
        // Call the createSameAsSource API for each table
        for (const table of selectedTables) {
          await axios.post(`${MIGRATION_API_BASE}/createSameAsSource`, {
            sourceDbName: selectedDb,
            tableName: table
          });
        }
      } catch (error) {
        console.error("Failed to create same as source structure:", error);
        setMigrationResults([{
          success: false,
          message: `Failed to create target structure: ${error.response?.data?.message || error.message}`
        }]);
        setIsMigrating(false);
        return;
      }
    }
 
    // Now perform the migration
    for (let i = 0; i < selectedTables.length; i++) {
      const table = selectedTables[i];
 
      try {
        const res = await axios.post(
          `${MIGRATION_API_BASE}`,
          {},
          {
            params: {
              database: selectedDb,
              table,
              bucket: actualBucket,
              scope: actualScope,
              collection: targetCollection,
            },
          }
        );
 
        results.push({
          success: true,
          table,
          collection: targetCollection,
          data: res.data,
        });
      } catch (error) {
        results.push({
          success: false,
          table,
          collection: targetCollection,
          error: error.response?.data?.message || error.message || "Migration failed.",
        });
      }
 
      const elapsed = Date.now() - migrationStartTimeRef.current;
      setDocsTransferred(i + 1);
      setTimeTakenMs(elapsed);
      setProgress(Math.round(((i + 1) / selectedTables.length) * 100));
    }
 
    setMigrationResults(results);
    setIsMigrating(false);
    onConnected(true);
   
    // After migration, check if CDC was automatically started
    setTimeout(fetchCdcStatus, 2000);
  };
 
  const speed = timeTakenMs > 0
    ? (docsTransferred / (timeTakenMs / 1000)).toFixed(2)
    : 0;
 
  const wsProgress = Number(progressMsg?.progress ?? 0);
 
  return (
    <div className="migration-container">
      <div className="database-panels">
        {/* Hive Source Panel */}
        <div className="database-panel mongo-panel">
          <div className="panel-header">
            <h2>Source: Hive</h2>
          </div>
 
          <div className="form-group">
            <label>Database</label>
            <select value={selectedDb} onChange={(e) => setSelectedDb(e.target.value)}>
              <option value="" disabled>Select a database</option>
              {databases.map((db) => (
                <option key={db} value={db}>{db}</option>
              ))}
            </select>
          </div>
 
          <div className="form-group">
            <label>Tables</label>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search tables..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
              />
            </div>
            <div className="collections-list">
              {tables.length > 0 && (
                <div className="collection-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={handleSelectAllTables}
                    />
                    Select All
                  </label>
                </div>
              )}
              {filteredTables.map((table) => (
                <div key={table} className="collection-item">
                  <label>
                    <input
                      type="checkbox"
                      checked={selectedTables.includes(table)}
                      onChange={() => handleTableToggle(table)}
                    />
                    {table}
                  </label>
                </div>
              ))}
            </div>
          </div>
 
          <p className="selection-hint">
            {selectAll ? "All tables selected" : `${selectedTables.length} of ${tables.length} tables selected`}
          </p>
        </div>
 
        {/* Couchbase Target Panel */}
        <div className="database-panel couchbase-panel">
          <div className="panel-header">
            <h2>Target: Couchbase NoSQL</h2>
          </div>
 
          <div className="form-group">
            <label>Bucket</label>
            <select value={selectedBucket} onChange={(e) => handleBucketChange(e.target.value)}>
              <option value="" disabled>Select a bucket</option>
              <option value="sameAsSource">Same as Source {selectedDb ? `(${selectedDb})` : ""}</option>
              {buckets.map((bucket) => (
                <option key={bucket} value={bucket}>{bucket}</option>
              ))}
            </select>
          </div>
 
          <div className="form-group">
            <label>Scope</label>
            <select
              value={selectedScope}
              onChange={(e) => handleScopeChange(e.target.value)}
              disabled={!selectedBucket || selectedBucket === "" || selectedBucket === "sameAsSource"}
            >
              <option value="" disabled>Select a scope</option>
              {scopes.map((scope) => (
                <option key={scope} value={scope}>{scope}</option>
              ))}
            </select>
          </div>
 
          <div className="form-group">
            <label>Collections</label>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search collections..."
                value={collectionSearch}
                onChange={(e) => setCollectionSearch(e.target.value)}
                disabled={!selectedScope}
              />
            </div>
            <div className="collections-list">
              {collections.length === 0 ? (
                <p>No collections available</p>
              ) : (
                filteredCollections.map((coll, idx) => {
                  const name = typeof coll === "string" ? coll : coll?.name || `Collection ${idx}`;
                  return (
                    <div key={name + idx} className="collection-item">
                      <label>
                        <input
                          type="checkbox"
                          checked={selectedCollections.includes(name)}
                          onChange={() => handleCollectionToggle(name)}
                          disabled={!selectedScope}
                        />
                        {name}
                      </label>
                    </div>
                  );
                })
              )}
            </div>
          </div>
 
          <p className="selection-hint">
            {selectedCollections.length === collections.length && collections.length > 0
              ? "All collections selected"
              : `${selectedCollections.length} of ${collections.length} collections selected`}
          </p>
        </div>
      </div>
 
      {/* Migration Controls */}
      <div className="migration-controls">
        <button
          className="migrate-button"
          onClick={handleMigration}
          disabled={
            isMigrating ||
            !selectedDb ||
            !selectedBucket ||
            !selectedScope ||
            selectedTables.length === 0 ||
            selectedCollections.length === 0
          }
        >
          {isMigrating ? "Migrating..." : "Start Migration"}
        </button>
 
        {progressMsg && (
          <div className="websocket-progress">
            <h3 style={{ textAlign: "center", marginBottom: "10px" }}>Migration Progress</h3>
 
            {!isMigrating && migrationResults.length > 0 && (
              <div className="migration-results">
                <ul>
                  {migrationResults.map((res, idx) => (
                    <li key={idx} style={{ color: res.success ? "green" : "red" }}>
                      {res.success
                        ? `Migrated table "${res.table}" to collection "${res.collection}"`
                        : `Failed to migrate table "${res.table}" to collection "${res.collection}": ${res.error || res.message}`}
                    </li>
                  ))}
                </ul>
              </div>
            )}
 
            <div className="progress-bar-bg">
              <div
                className="progress-bar-fg"
                style={{ width: `${Math.min(Number(progressMsg.progress ?? 0), 100).toFixed(2)}%` }}
              />
            </div>
            <p style={{ textAlign: "center", fontWeight: "600" }}>
              {progressMsg.recordsProcessed ?? 0} / {progressMsg.totalRecords ?? 0} (
              {Math.min(Number(progressMsg.progress ?? 0), 100).toFixed(2)}%)
            </p>
 
            <div className="progress-stats">
              <div className="stat-card">
                <h4>Documents Transferred</h4>
                <p>{(progressMsg.documentsTransferred || progressMsg.recordsProcessed || 0).toLocaleString()}</p>
              </div>
              <div className="stat-card">
                <h4>Time Taken</h4>
                <p>
                  {progressMsg.timeTaken != null
                    ? (Number(progressMsg.timeTaken) / 1000).toFixed(2) + " sec"
                    : "0.00 sec"}
                </p>
              </div>
              <div className="stat-card">
                <h4>Speed</h4>
                <p>
                  {progressMsg.speed != null
                    ? Number(progressMsg.speed).toFixed(2) + " docs/sec"
                    : "0.00 docs/sec"}
                </p>
              </div>
            </div>
          </div>
        )}
 
        {isMigrating && !progressMsg && (
          <div className="progress-container">
            <div className="progress-bar-background">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>
            <p>{progress}% completed</p>
            <p>Documents Transferred: {docsTransferred}</p>
            <p>Time Taken: {timeTakenMs} ms</p>
            <p>Speed: {speed} docs/sec</p>
          </div>
        )}
      </div>
    </div>
  );
};
 
export default HiveMigrationAnalysis;