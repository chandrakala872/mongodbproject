




// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { useAuth0 } from "@auth0/auth0-react";

// const API_BASE = "http://localhost:8080/api";

// const HbaseCouchbasedetails = ({ onCouchConnected }) => {
//   const { getAccessTokenSilently } = useAuth0();

//   const [connectionString, setConnectionString] = useState("");
//   const [username, setUsername] = useState("");
//   const [password, setPassword] = useState("");
//   const [bucketName, setBucketName] = useState("");
//   const [connected, setConnected] = useState(false);
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   // Log user input changes to console
//   useEffect(() => {
//     console.log("User input - Connection String:", connectionString);
//   }, [connectionString]);

//   useEffect(() => {
//     console.log("User input - Username:", username);
//   }, [username]);

//   useEffect(() => {
//     console.log("User input - Password:", password);
//   }, [password]);

//   useEffect(() => {
//     console.log("User input - Bucket Name:", bucketName);
//   }, [bucketName]);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { 
//       Authorization: `Bearer ${token}`,
//       'Content-Type': 'application/json'
//     };
//   };

//   const connectCouchbase = async () => {
//     try {
//       const headers = await getAuthHeader();
      
//       // Log the data being sent to backend
//       console.log("Sending to backend:", {
//         connectionString,
//         username,
//         password: "***", // Mask password for security
//         bucketName
//       });

//       const response = await axios.post(
//         `${API_BASE}/couchbase/connect`,
//         {
//           connectionString,
//           username,
//           password,
//           bucketName
//         },
//         { headers }
//       );

//       // Check for successful response
//       if (response.status >= 200 && response.status < 300) {
//         setConnected(true);
//         if (onCouchConnected) onCouchConnected();
//         setError("");
        
//         console.log("✅ Backend connection successful");
//         return true;
//       } else {
//         throw new Error(`Server returned status: ${response.status}`);
//       }
//     } catch (err) {
//       const errorMessage = err.response?.data?.message || 
//                           err.response?.statusText || 
//                           err.message || 
//                           "Failed to connect to Couchbase. Please check your credentials and try again.";
//       setError(errorMessage);
//       setConnected(false);
//       console.error("❌ Backend connection failed:", errorMessage);
//       throw err;
//     }
//   };

//   const handleConnect = async () => {
//     if (!connectionString || !username || !password || !bucketName) {
//       setError("Please fill all required fields.");
//       console.log("❌ Validation failed: Missing required fields");
//       return;
//     }

//     try {
//       setError("");
//       setLoading(true);
//       console.log("🔄 Attempting to connect to Couchbase...");
//       await connectCouchbase();
//     } catch (err) {
//       console.error("Connection error:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Clear error on input change
//   useEffect(() => {
//     setError("");
//   }, [connectionString, username, password, bucketName]);

//   return (
//     <div>
//       <h3 style={{textAlign:'center'}}>Couchbase Connection</h3>

//       {/* Connection String */}
//       <div>
//         <label htmlFor="connectionString">Connection String:</label>
//         <input
//           id="connectionString"
//           type="text"
//           placeholder="Enter Couchbase Connection String"
//           value={connectionString}
//           onChange={(e) => setConnectionString(e.target.value)}
//           disabled={connected || loading}
//         />
//       </div>

//       {/* Username */}
//       <div>
//         <label htmlFor="username">Username:</label>
//         <input
//           id="username"
//           type="text"
//           placeholder="Enter Username"
//           value={username}
//           onChange={(e) => setUsername(e.target.value)}
//           disabled={connected || loading}
//         />
//       </div>

//       {/* Password */}
//       <div>
//         <label htmlFor="password">Password:</label>
//         <input
//           id="password"
//           type="password"
//           placeholder="Enter Password"
//           value={password}
//           onChange={(e) => setPassword(e.target.value)}
//           disabled={connected || loading}
//         />
//       </div>

//       {/* Bucket Name */}
//       <div>
//         <label htmlFor="bucketName">Bucket Name:</label>
//         <input
//           id="bucketName"
//           type="text"
//           placeholder="Enter Bucket Name"
//           value={bucketName}
//           onChange={(e) => setBucketName(e.target.value)}
//           disabled={connected || loading}
//         />
//       </div>

//       {/* Connect Button */}
//       {/* <div>
//         <button 
//           onClick={handleConnect} 
//           disabled={connected || loading}
//         >
//           {loading ? "Connecting..." : "Connect to Couchbase"}
//         </button>
//       </div> */}

//       <div style={{ display: 'flex', justifyContent: 'center' }}>
//   <button 
//     onClick={handleConnect} 
//     disabled={connected || loading}
//     style={{
//       padding: '12px 24px',
//       fontSize: '16px',
//       backgroundColor: '#007bff',
//       color: 'white',
//       border: 'none',
//       borderRadius: '6px',
//       cursor: connected || loading ? 'not-allowed' : 'pointer',
//       opacity: connected || loading ? 0.6 : 1,
//       transition: 'all 0.3s ease'
//     }}
//   >
//     {loading ? "Connecting..." : "Connect to Couchbase"}
//   </button>
// </div>

//       {/* Error Message */}
//       {error && (
//         <div style={{ color: 'red', marginTop: '10px' }}>
//           Error: {error}
//         </div>
//       )}

//       {/* Success Message */}
//       {connected && !error && (
//         <div style={{ color: 'green', marginTop: '10px' }}>
//           {/* ✅ Successfully connected to Couchbase */}
//         </div>
//       )}
//     </div>
//   );
// };

// export default HbaseCouchbasedetails;



import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth0 } from "@auth0/auth0-react";
 
const API_BASE = "http://localhost:8080/api";
 
const HbaseCouchbasedetails = ({ onCouchConnected }) => {
  const { getAccessTokenSilently } = useAuth0();
 
  const [connectionString, setConnectionString] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
 
  useEffect(() => {
    console.log("User input - Connection String:", connectionString);
  }, [connectionString]);
  useEffect(() => {
    console.log("User input - Username:", username);
  }, [username]);
  useEffect(() => {
    console.log("User input - Password:", password);
  }, [password]);
 
  const getAuthHeader = async () => {
    const token = await getAccessTokenSilently();
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };
 
  const connectCouchbase = async () => {
    try {
      const headers = await getAuthHeader();
      console.log("Sending to backend:", {
        connectionString,
        username,
        password: "***" // Mask password
      });
 
      const response = await axios.post(
        `${API_BASE}/couchbase/connect`,
        {
          connectionString,
          username,
          password,
        },
        { headers }
      );
 
      if (response.status >= 200 && response.status < 300) {
        setConnected(true);
        if (onCouchConnected) onCouchConnected();
        setError("");
        console.log("✅ Backend connection successful");
        return true;
      } else {
        throw new Error(`Server returned status: ${response.status}`);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message ||
                           err.response?.statusText ||
                           err.message ||
                           "Failed to connect to Couchbase. Please check your credentials and try again.";
      setError(errorMessage);
      setConnected(false);
      console.error("❌ Backend connection failed:", errorMessage);
      throw err;
    }
  };
 
  const handleConnect = async () => {
    if (!connectionString || !username || !password) {
      setError("Please fill all required fields.");
      console.log("❌ Validation failed: Missing required fields");
      return;
    }
 
    try {
      setError("");
      setLoading(true);
      console.log("🔄 Attempting to connect to Couchbase...");
      await connectCouchbase();
    } catch (err) {
      console.error("Connection error:", err);
    } finally {
      setLoading(false);
    }
  };
 
  useEffect(() => {
    setError("");
  }, [connectionString, username, password]);
 
  return (
    <div>
      {/* <h3 style={{textAlign:'center'}}>Couchbase Connection</h3> */}
      <div>
        <label htmlFor="connectionString">Connection String:</label>
        <input
          id="connectionString"
          type="text"
          placeholder="Enter Couchbase Connection String"
          value={connectionString}
          onChange={(e) => setConnectionString(e.target.value)}
          disabled={connected || loading}
        />
      </div>
      <div>
        <label htmlFor="username">Username:</label>
        <input
          id="username"
          type="text"
          placeholder="Enter Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={connected || loading}
        />
      </div>
      <div>
        <label htmlFor="password">Password:</label>
        <input
          id="password"
          type="password"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={connected || loading}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {/* <button
          onClick={handleConnect}
          disabled={connected || loading}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: connected || loading ? 'not-allowed' : 'pointer',
            opacity: connected || loading ? 0.6 : 1,
            transition: 'all 0.3s ease'
          }}
        >
          {loading ? "Connecting..." : "Connect to Couchbase"}
        </button> */}


        <button
  onClick={handleConnect}
  disabled={connected || loading}
  style={{
    padding: '12px 24px',
    fontSize: '16px',
    backgroundColor: connected ? '#28a745' : '#007bff', // Green when connected
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: connected || loading ? 'not-allowed' : 'pointer',
    opacity: connected || loading ? 0.6 : 1,
    transition: 'all 0.3s ease'
  }}
>
  {loading ? "Connecting..." : connected ? "Connected to Couchbase" : "Connect to Couchbase"}
</button>
      </div>
      {error && (
        <div style={{ color: 'red', marginTop: '10px' }}>
          Error: {error}
        </div>
      )}
      {connected && !error && (
        <div style={{ color: 'green', marginTop: '10px' }}>
          {/* ✅ Successfully connected to Couchbase */}
        </div>
      )}
    </div>
  );
};
 
export default HbaseCouchbasedetails;