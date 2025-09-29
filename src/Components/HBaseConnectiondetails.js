



// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './HBaseConnectiondetails.css';

// const API_BASE = 'http://localhost:8080/api/hbase';

// const HBaseConnectiondetails = ({ onHBaseConnected }) => {
//   const { getAccessTokenSilently } = useAuth0();

//   const [formData, setFormData] = useState({
//     zookeeperQuorum: '',
//     zookeeperPort: '',
//     namespace: ''
//   });
//   const [hbaseConnected, setHBaseConnected] = useState(false);
//   const [hbaseError, setHBaseError] = useState(null);
//   const [validationErrors, setValidationErrors] = useState({});
//   const [isConnecting, setIsConnecting] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { 
//       Authorization: `Bearer ${token}`,
//       'Content-Type': 'application/json'
//     };
//   };

//   // Handle input changes
//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };

//   // Validate Zookeeper Quorum (IP address or hostname)
//   const validateZookeeperQuorum = (quorum) => {
//     if (!quorum) return "Zookeeper Quorum is required";
    
//     // Basic validation for IP address or hostname
//     const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
//     const hostnamePattern = /^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/;
    
//     if (!ipPattern.test(quorum) && !hostnamePattern.test(quorum)) {
//       return "Invalid Zookeeper Quorum format. Please enter a valid IP address or hostname";
//     }
    
//     return "";
//   };

//   // Validate Zookeeper Port
//   const validateZookeeperPort = (port) => {
//     if (!port) return "Zookeeper Port is required";
    
//     const portNum = parseInt(port, 10);
//     if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
//       return "Invalid port number. Must be between 1 and 65535";
//     }
    
//     return "";
//   };

//   // Validate Namespace
//   const validateNamespace = (ns) => {
//     if (!ns) return "Namespace is required";
    
//     // HBase namespace validation (alphanumeric and underscores)
//     const namespacePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
//     if (!namespacePattern.test(ns)) {
//       return "Invalid namespace. Must start with a letter or underscore and contain only alphanumeric characters and underscores";
//     }
    
//     return "";
//   };

//   const validateForm = () => {
//     const errors = {};
    
//     // Validate Zookeeper Quorum
//     const quorumError = validateZookeeperQuorum(formData.zookeeperQuorum);
//     if (quorumError) errors.zookeeperQuorum = quorumError;
    
//     // Validate Zookeeper Port
//     const portError = validateZookeeperPort(formData.zookeeperPort);
//     if (portError) errors.zookeeperPort = portError;
    
//     // Validate Namespace
//     const namespaceError = validateNamespace(formData.namespace);
//     if (namespaceError) errors.namespace = namespaceError;
    
//     setValidationErrors(errors);
//     return Object.keys(errors).length === 0;
//   };

//   const connectHBase = async () => {
//     setIsConnecting(true);
//     try {
//       const headers = await getAuthHeader();
      
//       // Prepare the connection details in the exact format expected by backend
//       const connectionDetails = {
//         zookeeperQuorum: formData.zookeeperQuorum,
//         zookeeperPort: formData.zookeeperPort,
//         namespace: formData.namespace
//       };
      
//       console.log('Sending connection request:', connectionDetails);
      
//       // Make POST request to connect endpoint
//       const response = await axios.post(
//         `${API_BASE}/connect`, 
//         connectionDetails, 
//         { headers }
//       );
      
//       console.log('Connection response:', response.data);
      
//       setHBaseConnected(true);
//       if (onHBaseConnected) onHBaseConnected(); // notify parent
      
//       return response;
//     } catch (error) {
//       console.error('Connection error:', error);
      
//       // Handle different types of errors
//       if (error.response) {
//         // Server responded with error status
//         const errorMessage = error.response.data || 'Connection failed';
//         throw new Error(typeof errorMessage === 'object' 
//           ? JSON.stringify(errorMessage) 
//           : errorMessage
//         );
//       } else if (error.request) {
//         // No response received
//         throw new Error('No response received from server. Please check your connection and ensure the backend is running.');
//       } else {
//         // Request setup error
//         throw new Error(error.message || 'An unexpected error occurred');
//       }
//     } finally {
//       setIsConnecting(false);
//     }
//   };

//   const handleHBaseSetup = async () => {
//     // Validate form before proceeding
//     const isValid = validateForm();
//     if (!isValid) {
//       setHBaseError("Please fix the validation errors below");
//       return;
//     }

//     try {
//       setHBaseError(null);
//       await connectHBase();

//       // Save connection details in session storage
//       sessionStorage.setItem('hbaseZookeeperQuorum', formData.zookeeperQuorum);
//       sessionStorage.setItem('hbaseZookeeperPort', formData.zookeeperPort);
//       sessionStorage.setItem('hbaseNamespace', formData.namespace);

//       console.log('HBase Details Saved:', formData);
//     } catch (error) {
//       setHBaseError(error.message || 'Failed to connect. Please check your HBase connection details');
//       setHBaseConnected(false);
//     }
//   };

//   // Clear errors on input change
//   useEffect(() => {
//     setHBaseError(null);
//     setValidationErrors({});
//   }, [formData.zookeeperQuorum, formData.zookeeperPort, formData.namespace]);

//   // Load saved connection details on component mount
//   useEffect(() => {
//     const savedZookeeperQuorum = sessionStorage.getItem('hbaseZookeeperQuorum');
//     const savedZookeeperPort = sessionStorage.getItem('hbaseZookeeperPort');
//     const savedNamespace = sessionStorage.getItem('hbaseNamespace');
    
//     if (savedZookeeperQuorum || savedZookeeperPort || savedNamespace) {
//       setFormData({
//         zookeeperQuorum: savedZookeeperQuorum || '',
//         zookeeperPort: savedZookeeperPort || '',
//         namespace: savedNamespace || ''
//       });
//     }
//   }, []);

//   // Determine button class based on state
//   const getButtonClass = () => {
//     if (hbaseConnected) return 'connect-button connected';
//     if (isConnecting) return 'connect-button connecting';
//     return 'connect-button';
//   };

//   return (
//     <div className="hbase-connection-container">
//       <h3 className="hbase-connection-title">HBase Connection</h3>
      
//       {/* Zookeeper Quorum Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperQuorum" className="form-label">
//           Zookeeper Quorum:
//         </label>
//         <input
//           id="zookeeperQuorum"
//           name="zookeeperQuorum"
//           type="text"
//           placeholder="192.168.3.44"
//           value={formData.zookeeperQuorum}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperQuorum ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperQuorum && (
//           <div className="error-message">
//             {validationErrors.zookeeperQuorum}
//           </div>
//         )}
//       </div>

//       {/* Zookeeper Port Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperPort" className="form-label">
//           Zookeeper Port:
//         </label>
//         <input
//           id="zookeeperPort"
//           name="zookeeperPort"
//           type="text"
//           placeholder="2181"
//           value={formData.zookeeperPort}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperPort ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperPort && (
//           <div className="error-message">
//             {validationErrors.zookeeperPort}
//           </div>
//         )}
//       </div>

//       {/* Namespace Input */}
//       <div className="form-group">
//         <label htmlFor="namespace" className="form-label">
//           Namespace:
//         </label>
//         <input
//           id="namespace"
//           name="namespace"
//           type="text"
//           placeholder="Testing"
//           value={formData.namespace}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.namespace ? 'error' : ''}`}
//         />
//         {validationErrors.namespace && (
//           <div className="error-message">
//             {validationErrors.namespace}
//           </div>
//         )}
//       </div>

//       {/* Connect Button */}
//       <div className="button-container">
//         <button 
//           onClick={handleHBaseSetup} 
//           disabled={hbaseConnected || isConnecting}
//           className={getButtonClass()}
//         >
//           {isConnecting ? 'Connecting...' : hbaseConnected ? 'Connected to HBase' : 'Connect to HBase'}
//         </button>
//       </div>

//       {/* Error Message */}
//       {hbaseError && (
//         <div className="alert alert-error">
//           {hbaseError}
//         </div>
//       )}
      
//       {/* Success Message */}
//       {hbaseConnected && !hbaseError && (
//         <div className="alert alert-success">
//           Successfully connected to HBase namespace: {formData.namespace}
//         </div>
//       )}
//     </div>
//   );
// };

// export default HBaseConnectiondetails;


// before namesspace
// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './HBaseConnectiondetails.css';

// const API_BASE = 'http://localhost:8080/api/hbase';

// const HBaseConnectiondetails = ({ onHBaseConnected }) => {
//   const { getAccessTokenSilently } = useAuth0();

//   const [formData, setFormData] = useState({
//     zookeeperQuorum: '',
//     zookeeperPort: '',
//     namespace: ''
//   });
//   const [hbaseConnected, setHBaseConnected] = useState(false);
//   const [hbaseError, setHBaseError] = useState(null);
//   const [validationErrors, setValidationErrors] = useState({});
//   const [isConnecting, setIsConnecting] = useState(false);

//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return { 
//       Authorization: `Bearer ${token}`,
//       'Content-Type': 'application/json'
//     };
//   };

//   // Handle input changes
//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };

//   // Validate Zookeeper Quorum (IP address or hostname)
//   const validateZookeeperQuorum = (quorum) => {
//     if (!quorum) return "Zookeeper Quorum is required";
    
//     // Basic validation for IP address or hostname
//     const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
//     const hostnamePattern = /^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/;
    
//     if (!ipPattern.test(quorum) && !hostnamePattern.test(quorum)) {
//       return "Invalid Zookeeper Quorum format. Please enter a valid IP address or hostname";
//     }
    
//     return "";
//   };

//   // Validate Zookeeper Port
//   const validateZookeeperPort = (port) => {
//     if (!port) return "Zookeeper Port is required";
    
//     const portNum = parseInt(port, 10);
//     if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
//       return "Invalid port number. Must be between 1 and 65535";
//     }
    
//     return "";
//   };

//   // Validate Namespace
//   const validateNamespace = (ns) => {
//     if (!ns) return "Namespace is required";
    
//     // HBase namespace validation (alphanumeric and underscores)
//     const namespacePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
//     if (!namespacePattern.test(ns)) {
//       return "Invalid namespace. Must start with a letter or underscore and contain only alphanumeric characters and underscores";
//     }
    
//     return "";
//   };

//   const validateForm = () => {
//     const errors = {};
    
//     // Validate Zookeeper Quorum
//     const quorumError = validateZookeeperQuorum(formData.zookeeperQuorum);
//     if (quorumError) errors.zookeeperQuorum = quorumError;
    
//     // Validate Zookeeper Port
//     const portError = validateZookeeperPort(formData.zookeeperPort);
//     if (portError) errors.zookeeperPort = portError;
    
//     // Validate Namespace
//     const namespaceError = validateNamespace(formData.namespace);
//     if (namespaceError) errors.namespace = namespaceError;
    
//     setValidationErrors(errors);
//     return Object.keys(errors).length === 0;
//   };

//   const connectHBase = async () => {
//     setIsConnecting(true);
//     try {
//       const headers = await getAuthHeader();
      
//       // Prepare the connection details in the exact format expected by backend
//       const connectionDetails = {
//         zookeeperQuorum: formData.zookeeperQuorum,
//         zookeeperPort: formData.zookeeperPort,
//         namespace: formData.namespace
//       };
      
//       console.log('Sending connection request:', connectionDetails);
      
//       // Make POST request to connect endpoint
//       const response = await axios.post(
//         `${API_BASE}/connect`, 
//         connectionDetails, 
//         { headers }
//       );
      
//       console.log('Connection response:', response.data);
      
//       setHBaseConnected(true);
      
//       // ✅ CRITICAL FIX: Notify parent with complete connection data
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: true,
//           details: formData,
//           response: response.data
//         });
//       }
      
//       return response;
//     } catch (error) {
//       console.error('Connection error:', error);
      
//       // ✅ Notify parent about connection failure
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: false,
//           error: error.message
//         });
//       }
      
//       // Handle different types of errors
//       if (error.response) {
//         // Server responded with error status
//         const errorMessage = error.response.data || 'Connection failed';
//         throw new Error(typeof errorMessage === 'object' 
//           ? JSON.stringify(errorMessage) 
//           : errorMessage
//         );
//       } else if (error.request) {
//         // No response received
//         throw new Error('No response received from server. Please check your connection and ensure the backend is running.');
//       } else {
//         // Request setup error
//         throw new Error(error.message || 'An unexpected error occurred');
//       }
//     } finally {
//       setIsConnecting(false);
//     }
//   };

//   const handleHBaseSetup = async () => {
//     // Validate form before proceeding
//     const isValid = validateForm();
//     if (!isValid) {
//       setHBaseError("Please fix the validation errors below");
      
//       // ✅ Notify parent about validation failure
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: false,
//           error: "Validation failed"
//         });
//       }
//       return;
//     }

//     try {
//       setHBaseError(null);
//       const response = await connectHBase();

//       // Save connection details in session storage
//       sessionStorage.setItem('hbaseZookeeperQuorum', formData.zookeeperQuorum);
//       sessionStorage.setItem('hbaseZookeeperPort', formData.zookeeperPort);
//       sessionStorage.setItem('hbaseNamespace', formData.namespace);

//       console.log('HBase Details Saved:', formData);
      
//     } catch (error) {
//       setHBaseError(error.message || 'Failed to connect. Please check your HBase connection details');
//       setHBaseConnected(false);
//     }
//   };

//   // Clear errors on input change
//   useEffect(() => {
//     setHBaseError(null);
//     setValidationErrors({});
//   }, [formData.zookeeperQuorum, formData.zookeeperPort, formData.namespace]);

//   // Load saved connection details on component mount
//   useEffect(() => {
//     const savedZookeeperQuorum = sessionStorage.getItem('hbaseZookeeperQuorum');
//     const savedZookeeperPort = sessionStorage.getItem('hbaseZookeeperPort');
//     const savedNamespace = sessionStorage.getItem('hbaseNamespace');
    
//     if (savedZookeeperQuorum || savedZookeeperPort || savedNamespace) {
//       setFormData({
//         zookeeperQuorum: savedZookeeperQuorum || '',
//         zookeeperPort: savedZookeeperPort || '',
//         namespace: savedNamespace || ''
//       });
//     }
//   }, []);

//   // Determine button class based on state
//   const getButtonClass = () => {
//     if (hbaseConnected) return 'connect-button connected';
//     if (isConnecting) return 'connect-button connecting';
//     return 'connect-button';
//   };

//   return (
//     <div className="hbase-connection-container">
//       <h3 className="hbase-connection-title">HBase Connection</h3>
      
//       {/* Zookeeper Quorum Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperQuorum" className="form-label">
//           Zookeeper Quorum:
//         </label>
//         <input
//           id="zookeeperQuorum"
//           name="zookeeperQuorum"
//           type="text"
//           placeholder="Enter Zookeeper Quorum"
//           value={formData.zookeeperQuorum}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperQuorum ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperQuorum && (
//           <div className="error-message">
//             {validationErrors.zookeeperQuorum}
//           </div>
//         )}
//       </div>

//       {/* Zookeeper Port Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperPort" className="form-label">
//           Zookeeper Port:
//         </label>
//         <input
//           id="zookeeperPort"
//           name="zookeeperPort"
//           type="text"
//           placeholder="Enter Zookeeper Port"
//           value={formData.zookeeperPort}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperPort ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperPort && (
//           <div className="error-message">
//             {validationErrors.zookeeperPort}
//           </div>
//         )}
//       </div>

//       {/* Namespace Input */}
//       <div className="form-group">
//         <label htmlFor="namespace" className="form-label">
//           Namespace:
//         </label>
//         <input
//           id="namespace"
//           name="namespace"
//           type="text"
//           placeholder="Enter Hbase Namespace"
//           value={formData.namespace}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.namespace ? 'error' : ''}`}
//         />
//         {validationErrors.namespace && (
//           <div className="error-message">
//             {validationErrors.namespace}
//           </div>
//         )}
//       </div>

//       {/* Connect Button */}
//       <div className="button-container">
//         <button 
//           onClick={handleHBaseSetup} 
//           disabled={hbaseConnected || isConnecting}
//           className={getButtonClass()}
//         >
//           {isConnecting ? 'Connecting...' : hbaseConnected ? 'Connected to HBase' : 'Connect to HBase'}
//         </button>
//       </div>

//       {/* Error Message */}
//       {hbaseError && (
//         <div className="alert alert-error">
//           {hbaseError}
//         </div>
//       )}
      
//       {/* Success Message */}
//       {/* {hbaseConnected && !hbaseError && (
//         <div className="alert alert-success">
//           Successfully connected to HBase namespace: {formData.namespace}
//         </div>
//       )} */}
//     </div>
//   );
// };

// export default HBaseConnectiondetails;


// bagavan code 

// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { useAuth0 } from '@auth0/auth0-react';
// import './HBaseConnectiondetails.css';
 
// const API_BASE = 'http://localhost:8080/api/hbase';
 
// const HBaseConnectiondetails = ({ onHBaseConnected }) => {
//   const { getAccessTokenSilently } = useAuth0();
 
//   const [formData, setFormData] = useState({
//     zookeeperQuorum: '',
//     zookeeperPort: '',
//     namespace: ''
//   });
//   const [hbaseConnected, setHBaseConnected] = useState(false);
//   const [hbaseError, setHBaseError] = useState(null);
//   const [validationErrors, setValidationErrors] = useState({});
//   const [isConnecting, setIsConnecting] = useState(false);
 
//   const getAuthHeader = async () => {
//     const token = await getAccessTokenSilently();
//     return {
//       Authorization: `Bearer ${token}`,
//       'Content-Type': 'application/json'
//     };
//   };
 
//   // Handle input changes
//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({
//       ...prev,
//       [name]: value
//     }));
//   };
 
//   // Validate Zookeeper Quorum (IP address or hostname)
//   const validateZookeeperQuorum = (quorum) => {
//     if (!quorum) return "Zookeeper Quorum is required";
   
//     // Basic validation for IP address or hostname
//     const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
//     const hostnamePattern = /^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/;
   
//     if (!ipPattern.test(quorum) && !hostnamePattern.test(quorum)) {
//       return "Invalid Zookeeper Quorum format. Please enter a valid IP address or hostname";
//     }
   
//     return "";
//   };
 
//   // Validate Zookeeper Port
//   const validateZookeeperPort = (port) => {
//     if (!port) return "Zookeeper Port is required";
   
//     const portNum = parseInt(port, 10);
//     if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
//       return "Invalid port number. Must be between 1 and 65535";
//     }
   
//     return "";
//   };
 
//   // Validate Namespace
//   const validateNamespace = (ns) => {
//     if (!ns) return "Namespace is required";
   
//     // HBase namespace validation (alphanumeric and underscores)
//     const namespacePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
//     if (!namespacePattern.test(ns)) {
//       return "Invalid namespace. Must start with a letter or underscore and contain only alphanumeric characters and underscores";
//     }
   
//     return "";
//   };
 
//   const validateForm = () => {
//     const errors = {};
   
//     // Validate Zookeeper Quorum
//     const quorumError = validateZookeeperQuorum(formData.zookeeperQuorum);
//     if (quorumError) errors.zookeeperQuorum = quorumError;
   
//     // Validate Zookeeper Port
//     const portError = validateZookeeperPort(formData.zookeeperPort);
//     if (portError) errors.zookeeperPort = portError;
   
//     // Validate Namespace
//     const namespaceError = validateNamespace(formData.namespace);
//     if (namespaceError) errors.namespace = namespaceError;
   
//     setValidationErrors(errors);
//     return Object.keys(errors).length === 0;
//   };
 
//   const connectHBase = async () => {
//     setIsConnecting(true);
//     try {
//       const headers = await getAuthHeader();
     
//       // Prepare the connection details in the exact format expected by backend
//       const connectionDetails = {
//         zookeeperQuorum: formData.zookeeperQuorum,
//         zookeeperPort: formData.zookeeperPort,
//         namespace: formData.namespace
//       };
     
//       console.log('Sending connection request:', connectionDetails);
     
//       // Make POST request to connect endpoint
//       const response = await axios.post(
//         `${API_BASE}/connect`,
//         connectionDetails,
//         { headers }
//       );
     
//       console.log('Connection response:', response.data);
     
//       setHBaseConnected(true);
     
//       // ✅ CRITICAL FIX: Notify parent with complete connection data
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: true,
//           details: formData,
//           response: response.data
//         });
//       }
     
//       return response;
//     } catch (error) {
//       console.error('Connection error:', error);
     
//       // ✅ Notify parent about connection failure
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: false,
//           error: error.message
//         });
//       }
     
//       // Handle different types of errors
//       if (error.response) {
//         // Server responded with error status
//         const errorMessage = error.response.data || 'Connection failed';
//         throw new Error(typeof errorMessage === 'object'
//           ? JSON.stringify(errorMessage)
//           : errorMessage
//         );
//       } else if (error.request) {
//         // No response received
//         throw new Error('No response received from server. Please check your connection and ensure the backend is running.');
//       } else {
//         // Request setup error
//         throw new Error(error.message || 'An unexpected error occurred');
//       }
//     } finally {
//       setIsConnecting(false);
//     }
//   };
 
//   const handleHBaseSetup = async () => {
//     // Validate form before proceeding
//     const isValid = validateForm();
//     if (!isValid) {
//       setHBaseError("Please fix the validation errors below");
     
//       // ✅ Notify parent about validation failure
//       if (onHBaseConnected) {
//         onHBaseConnected({
//           connected: false,
//           error: "Validation failed"
//         });
//       }
//       return;
//     }
 
//     try {
//       setHBaseError(null);
//       const response = await connectHBase();
 
//       // Save connection details in session storage
//       sessionStorage.setItem('hbaseZookeeperQuorum', formData.zookeeperQuorum);
//       sessionStorage.setItem('hbaseZookeeperPort', formData.zookeeperPort);
//       sessionStorage.setItem('hbaseNamespace', formData.namespace);
 
//       console.log('HBase Details Saved:', formData);
     
//     } catch (error) {
//       setHBaseError(error.message || 'Failed to connect. Please check your HBase connection details');
//       setHBaseConnected(false);
//     }
//   };
 
//   // Clear errors on input change
//   useEffect(() => {
//     setHBaseError(null);
//     setValidationErrors({});
//   }, [formData.zookeeperQuorum, formData.zookeeperPort, formData.namespace]);
 
//   // Load saved connection details on component mount
//   useEffect(() => {
//     const savedZookeeperQuorum = sessionStorage.getItem('hbaseZookeeperQuorum');
//     const savedZookeeperPort = sessionStorage.getItem('hbaseZookeeperPort');
//     const savedNamespace = sessionStorage.getItem('hbaseNamespace');
   
//     if (savedZookeeperQuorum || savedZookeeperPort || savedNamespace) {
//       setFormData({
//         zookeeperQuorum: savedZookeeperQuorum || '',
//         zookeeperPort: savedZookeeperPort || '',
//         namespace: savedNamespace || ''
//       });
//     }
//   }, []);
 
//   // Determine button class based on state
//   const getButtonClass = () => {
//     if (hbaseConnected) return 'connect-button connected';
//     if (isConnecting) return 'connect-button connecting';
//     return 'connect-button';
//   };
 
//   return (
//     <div className="hbase-connection-container">
//       <h3 className="hbase-connection-title">HBase Connection</h3>
     
//       {/* Zookeeper Quorum Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperQuorum" className="form-label">
//           Zookeeper Quorum:
//         </label>
//         <input
//           id="zookeeperQuorum"
//           name="zookeeperQuorum"
//           type="text"
//           placeholder="Enter Zookeeper Quorum"
//           value={formData.zookeeperQuorum}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperQuorum ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperQuorum && (
//           <div className="error-message">
//             {validationErrors.zookeeperQuorum}
//           </div>
//         )}
//       </div>
 
//       {/* Zookeeper Port Input */}
//       <div className="form-group">
//         <label htmlFor="zookeeperPort" className="form-label">
//           Zookeeper Port:
//         </label>
//         <input
//           id="zookeeperPort"
//           name="zookeeperPort"
//           type="text"
//           placeholder="Enter Zookeeper Port"
//           value={formData.zookeeperPort}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.zookeeperPort ? 'error' : ''}`}
//         />
//         {validationErrors.zookeeperPort && (
//           <div className="error-message">
//             {validationErrors.zookeeperPort}
//           </div>
//         )}
//       </div>
 
//       {/* Namespace Input */}
//       {/* <div className="form-group">
//         <label htmlFor="namespace" className="form-label">
//           Namespace:
//         </label>
//         <input
//           id="namespace"
//           name="namespace"
//           type="text"
//           placeholder="Enter Hbase Namespace"
//           value={formData.namespace}
//           onChange={handleInputChange}
//           disabled={hbaseConnected || isConnecting}
//           className={`form-input ${validationErrors.namespace ? 'error' : ''}`}
//         />
//         {validationErrors.namespace && (
//           <div className="error-message">
//             {validationErrors.namespace}
//           </div>
//         )}
//       </div> */}
 
//       {/* Connect Button */}
//       <div className="button-container">
//         <button
//           onClick={handleHBaseSetup}
//           disabled={hbaseConnected || isConnecting}
//           className={getButtonClass()}
//         >
//           {isConnecting ? 'Connecting...' : hbaseConnected ? 'Connected to HBase' : 'Connect to HBase'}
//         </button>
//       </div>
 
//       {/* Error Message */}
//       {hbaseError && (
//         <div className="alert alert-error">
//           {hbaseError}
//         </div>
//       )}
     
//       {/* Success Message */}
//       {/* {hbaseConnected && !hbaseError && (
//         <div className="alert alert-success">
//           Successfully connected to HBase namespace: {formData.namespace}
//         </div>
//       )} */}
//     </div>
//   );
// };
 
// export default HBaseConnectiondetails;



import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth0 } from '@auth0/auth0-react';
import './HBaseConnectiondetails.css';
 
const API_BASE = 'http://localhost:8080/api/hbase';
 
const HBaseConnectiondetails = ({ onHBaseConnected }) => {
  const { getAccessTokenSilently } = useAuth0();
 
  const [formData, setFormData] = useState({
    zookeeperQuorum: '',
    zookeeperPort: ''
  });
  const [hbaseConnected, setHBaseConnected] = useState(false);
  const [hbaseError, setHBaseError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [isConnecting, setIsConnecting] = useState(false);
 
  const getAuthHeader = async () => {
    const token = await getAccessTokenSilently();
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };
 
  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
 
  // Validate Zookeeper Quorum (IP address or hostname)
  const validateZookeeperQuorum = (quorum) => {
    if (!quorum) return "Zookeeper Quorum is required";
 
    // Basic validation for IP address or hostname
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    const hostnamePattern = /^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/;
 
    if (!ipPattern.test(quorum) && !hostnamePattern.test(quorum)) {
      return "Invalid Zookeeper Quorum format. Please enter a valid IP address or hostname";
    }
 
    return "";
  };
 
  // Validate Zookeeper Port
  const validateZookeeperPort = (port) => {
    if (!port) return "Zookeeper Port is required";
 
    const portNum = parseInt(port, 10);
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      return "Invalid port number. Must be between 1 and 65535";
    }
 
    return "";
  };
 
  const validateForm = () => {
    const errors = {};
 
    // Validate Zookeeper Quorum
    const quorumError = validateZookeeperQuorum(formData.zookeeperQuorum);
    if (quorumError) errors.zookeeperQuorum = quorumError;
 
    // Validate Zookeeper Port
    const portError = validateZookeeperPort(formData.zookeeperPort);
    if (portError) errors.zookeeperPort = portError;
 
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };
 
  const connectHBase = async () => {
    setIsConnecting(true);
    try {
      const headers = await getAuthHeader();
 
      // Prepare the connection details without namespace
      const connectionDetails = {
        zookeeperQuorum: formData.zookeeperQuorum,
        zookeeperPort: formData.zookeeperPort
      };
 
      console.log('Sending connection request:', connectionDetails);
 
      // Make POST request to connect endpoint
      const response = await axios.post(
        `${API_BASE}/connect`,
        connectionDetails,
        { headers }
      );
 
      console.log('Connection response:', response.data);
 
      setHBaseConnected(true);
 
      // Notify parent with complete connection data
      if (onHBaseConnected) {
        onHBaseConnected({
          connected: true,
          details: formData,
          response: response.data
        });
      }
 
      return response;
    } catch (error) {
      console.error('Connection error:', error);
 
      // Notify parent about connection failure
      if (onHBaseConnected) {
        onHBaseConnected({
          connected: false,
          error: error.message
        });
      }
 
      // Handle different types of errors
      if (error.response) {
        const errorMessage = error.response.data || 'Connection failed';
        throw new Error(typeof errorMessage === 'object'
          ? JSON.stringify(errorMessage)
          : errorMessage
        );
      } else if (error.request) {
        throw new Error('No response received from server. Please check your connection and ensure the backend is running.');
      } else {
        throw new Error(error.message || 'An unexpected error occurred');
      }
    } finally {
      setIsConnecting(false);
    }
  };
 
  const handleHBaseSetup = async () => {
    const isValid = validateForm();
    if (!isValid) {
      setHBaseError("Please fix the validation errors below");
 
      if (onHBaseConnected) {
        onHBaseConnected({
          connected: false,
          error: "Validation failed"
        });
      }
      return;
    }
 
    try {
      setHBaseError(null);
      const response = await connectHBase();
 
      // Save connection details in session storage except namespace
      sessionStorage.setItem('hbaseZookeeperQuorum', formData.zookeeperQuorum);
      sessionStorage.setItem('hbaseZookeeperPort', formData.zookeeperPort);
 
      console.log('HBase Details Saved:', formData);
 
    } catch (error) {
      setHBaseError(error.message || 'Failed to connect. Please check your HBase connection details');
      setHBaseConnected(false);
    }
  };
 
  // Clear errors on input change
  useEffect(() => {
    setHBaseError(null);
    setValidationErrors({});
  }, [formData.zookeeperQuorum, formData.zookeeperPort]);
 
  // Load saved connection details on component mount
  useEffect(() => {
    const savedZookeeperQuorum = sessionStorage.getItem('hbaseZookeeperQuorum');
    const savedZookeeperPort = sessionStorage.getItem('hbaseZookeeperPort');
 
    if (savedZookeeperQuorum || savedZookeeperPort) {
      setFormData({
        zookeeperQuorum: savedZookeeperQuorum || '',
        zookeeperPort: savedZookeeperPort || ''
      });
    }
  }, []);
 
  const getButtonClass = () => {
    if (hbaseConnected) return 'connect-button connected';
    if (isConnecting) return 'connect-button connecting';
    return 'connect-button';
  };
 
  return (
    <div className="hbase-connection-container">
      {/* <h3 className="hbase-connection-title">HBase Connection</h3> */}
 
      {/* Zookeeper Quorum Input */}
      <div className="form-group">
        <label htmlFor="zookeeperQuorum" className="form-label">
          Zookeeper Quorum:
        </label>
        <input
          id="zookeeperQuorum"
          name="zookeeperQuorum"
          type="text"
          placeholder="Enter Zookeeper Quorum"
          value={formData.zookeeperQuorum}
          onChange={handleInputChange}
          disabled={hbaseConnected || isConnecting}
          className={`form-input ${validationErrors.zookeeperQuorum ? 'error' : ''}`}
        />
        {validationErrors.zookeeperQuorum && (
          <div className="error-message">
            {validationErrors.zookeeperQuorum}
          </div>
        )}
      </div>
 
      {/* Zookeeper Port Input */}
      <div className="form-group">
        <label htmlFor="zookeeperPort" className="form-label">
          Zookeeper Port:
        </label>
        <input
          id="zookeeperPort"
          name="zookeeperPort"
          type="text"
          placeholder="Enter Zookeeper Port"
          value={formData.zookeeperPort}
          onChange={handleInputChange}
          disabled={hbaseConnected || isConnecting}
          className={`form-input ${validationErrors.zookeeperPort ? 'error' : ''}`}
        />
        {validationErrors.zookeeperPort && (
          <div className="error-message">
            {validationErrors.zookeeperPort}
          </div>
        )}
      </div>
 
      {/* Connect Button */}
      <div className="button-container">
        <button
          onClick={handleHBaseSetup}
          disabled={hbaseConnected || isConnecting}
          className={getButtonClass()}
        >
          {isConnecting ? 'Connecting...' : hbaseConnected ? 'Connected to HBase' : 'Connect to HBase'}
        </button>
      </div>
 
      {/* Error Message */}
      {hbaseError && (
        <div className="alert alert-error">
          {hbaseError}
        </div>
      )}
 
    </div>
  );
};
 
export default HBaseConnectiondetails;
 



