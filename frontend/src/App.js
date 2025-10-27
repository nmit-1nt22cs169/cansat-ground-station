import React, { useState, useEffect } from 'react';
import './App.css';
import { SocketProvider, useSocket } from './contexts/SocketContext';
import io from 'socket.io-client';
import Dashboard from './components/Dashboard_complete';
import FlightData from './components/FlightData_complete';
import Analysis from './components/Analysis';
import TopBar from './components/TopBar';
import ConnectionControl from './components/ConnectionControl';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [telemetryData, setTelemetryData] = useState({});  // Empty object, UI shows zeros
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState({
    port: 'COM8',
    baud: 9600,
    packetCount: 0,
    missionTime: '00:00:00'
  });

  // Helper function to format mission time
  const formatMissionTime = (seconds) => {
    if (!seconds) return '00:00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };
  
  // Process telemetry data helper function - use 0 as default
  const processTelemtryData = (data) => {
    return {
      timestamp: data.timestamp || new Date().toISOString(),
      altitude: data.altitude ?? 0,
      pressure: data.pressure ?? 0,
      temperature: data.temperature ?? 0,
      verticalSpeed: data.verticalSpeed ?? 0,
      gps: {
        latitude: data.gps?.latitude ?? data.coordinates?.lat ?? 0,
        longitude: data.gps?.longitude ?? data.coordinates?.lng ?? 0,
        altitude: data.gps?.altitude ?? data.altitude ?? 0,
        satellites: data.gps?.satellites ?? data.gpsSatellites ?? 0
      },
      orientation: {
        pitch: data.orientation?.pitch ?? 0,
        roll: data.orientation?.roll ?? 0,
        yaw: data.orientation?.yaw ?? 0
      },
      accelerometer: data.accelerometer || { x: 0, y: 0, z: 0 },
      gyroscope: data.gyroscope || { x: 0, y: 0, z: 0 },
      battery: data.battery ?? 0,
      voltage: data.voltage ?? 0,
      signalStrength: data.signalStrength ?? 75,
      flightState: data.flightState || 'PREFLIGHT',
      state: data.state || data.flightState || 'PREFLIGHT',
      missionState: data.missionState || data.state || data.flightState || 'PREFLIGHT',
      parachuteState: data.parachuteState || 'NOT_DEPLOYED',
      packetCount: data.packetCount ?? data.packetNumber ?? 0,
      missionTime: data.missionTime ?? 0,
      gyroSpinRate: data.gyroSpinRate ?? 0,
      timestampIST: data.timestampIST || null,
      teamId: data.teamId || '2024-ASI-CANSAT-067'
    };
  };
  
  // Helper function to update connection status
  const updateConnectionStatus = (data) => {
    setConnectionStatus({
      port: data.teamId?.split('-').pop() || 'COM3',
      baud: 115200,
      packetCount: data.packetCount || data.packetNumber || 0,
      missionTime: data.missionTime ? formatMissionTime(data.missionTime) : '00:00:00'
    });
  };

  // Use Socket.io for real data from backend
  useEffect(() => {
    // Configure socket with more options for better connection handling
    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
    
    socket.on('connect', () => {
      console.log('🟢 SOCKET: Connected to telemetry server');
      
      // Immediately request any available data
      console.log('📊 Requesting initial telemetry data');
      socket.emit('request_current_data');
    });
    
    socket.on('connect_error', (error) => {
      console.error('🔴 SOCKET: Connection error:', error);
    });
    
    socket.on('reconnect', (attemptNumber) => {
      console.log(`🔄 SOCKET: Reconnected after ${attemptNumber} attempts`);
      socket.emit('request_current_data');
    });
    
    socket.on('disconnect', () => {
      console.log('🔴 SOCKET: Disconnected from telemetry server');
    });
    
    // Add event listeners for TopBar events
    window.addEventListener('csvConnectionChange', (event) => {
      console.log('🔄 CSV connection status changed:', event.detail.isConnected);
      setIsConnected(event.detail.isConnected);
      
      // Request data immediately when connected
      if (event.detail.isConnected) {
        console.log('📊 Requesting data after connection change');
        socket.emit('request_current_data');
      }
    });
    
    // Listen for socket data request events from TopBar
    window.addEventListener('forceSocketDataRequest', () => {
      console.log('🔄 Forcing socket data request');
      socket.emit('request_current_data');
    });
    
    // Listen for telemetry history loaded events
    window.addEventListener('telemetryHistoryLoaded', (event) => {
      if (event.detail?.historyData) {
        console.log(`📊 Setting telemetry history from event: ${event.detail.historyData.length} records`);
        
        // Process the history data
        const processedHistory = event.detail.historyData.map(data => processTelemtryData(data));
        
        // Update state with processed history
        setTelemetryHistory(processedHistory);
      }
    });
    
    // Handle single telemetry updates
    socket.on('telemetry_update', (data) => {
      console.log('📡 RECEIVED telemetry_update:', data);
      
      try {
        // Handle new structure: {telemetry: {...}, analysis: {...}}
        const telemetryPacket = data.telemetry || data;
        const analysisData = data.analysis || null;
        
        // Process real telemetry data
        const processedData = processTelemtryData(telemetryPacket);
        
        // Add analysis data if available
        if (analysisData) {
          processedData._analysis = analysisData;
        }
        
        // Add client-side timestamps for better tracking
        processedData._clientTimestamp = Date.now();
        processedData._clientTime = new Date().toISOString();
        processedData._id = `pkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        
        // Log key values for debugging
        console.log(`✅ Processed telemetry: #${telemetryPacket.packet_index || '?'} alt=${processedData.altitude.toFixed(1)}m, temp=${processedData.temperature.toFixed(1)}°C`);
        
        // Update state with new data
        setTelemetryData(processedData);
        
        // Add to history for second-by-second updates (keeping up to 5 minutes of data)
        setTelemetryHistory(prev => {
          const updated = [...prev, processedData];
          // Log only occasionally to avoid console spam
          if (updated.length % 10 === 0) {
            console.log(`📊 Telemetry history: ${updated.length} items`);
          }
          return updated.slice(-300); // Keep 5 minutes (300 seconds) of data at 1Hz
        });
        
        // Update connection status
        updateConnectionStatus(data);
      } catch (error) {
        console.error('❌ Error processing telemetry data:', error);
      }
    });
    
    // Add debug ping listener
    socket.on('debug_ping', (data) => {
      console.log('🟢 DEBUG PING from server:', data);
    });
    
    // Handle batch telemetry updates for graph population
    socket.on('telemetry_batch', (batch) => {
      console.log(`🔵 RECEIVED telemetry_batch with ${batch.data?.length || 0} records`);
      
      try {
        // Verify batch data exists
        if (!batch.data || !Array.isArray(batch.data) || batch.data.length === 0) {
          console.warn('⚠️ Received empty or invalid batch data');
          return;
        }
        
        // Process each data point with timestamps for continuous graphing
        const processedBatch = batch.data.map((data, idx) => {
          const processed = processTelemtryData(data);
          // Add client-side timestamps for proper time-series graphing
          processed._clientTimestamp = Date.now() - (batch.data.length - idx) * 200; // Space them out in time
          processed._clientTime = new Date(processed._clientTimestamp).toISOString();
          processed._id = `batch-${data.packet_index || Date.now()}-${Math.floor(Math.random() * 1000)}`;
          processed._batchIndex = idx;
          return processed;
        });
        console.log(`✅ Processed ${processedBatch.length} batch items with continuous timestamps`);
        
        // Update current telemetry with the latest data point
        if (processedBatch.length > 0) {
          const latestData = processedBatch[processedBatch.length - 1];
          console.log(`📊 Setting latest telemetry data: alt=${latestData.altitude.toFixed(1)}m, time=${latestData._clientTime}`);
          setTelemetryData(latestData);
        }
        
        // Update history with all data points - carefully maintain time order
        setTelemetryHistory(prev => {
          // Combine previous and new data, ensuring no duplicates by unique ID
          const uniqueMap = new Map();
          
          // Add existing items to map
          prev.forEach(item => {
            const key = item._id || item.timestamp || item._clientTimestamp;
            if (key) uniqueMap.set(key.toString(), item);
          });
          
          // Add new batch items to map
          processedBatch.forEach(item => {
            const key = item._id || item.timestamp || item._clientTimestamp;
            if (key) uniqueMap.set(key.toString(), item);
          });
          
          // Convert back to array and sort by timestamp
          const combined = Array.from(uniqueMap.values())
            .sort((a, b) => (a._clientTimestamp || a.timestamp || 0) - (b._clientTimestamp || b.timestamp || 0));
            
          console.log(`📈 Updated history with batch data (${combined.length} total items)`);
          // Only keep the last 300 seconds (5 minutes) of data at 1Hz
          const limitedData = combined.slice(-300);
          return limitedData;
        });
        
        // Update connection status with the latest data
        if (batch.data.length > 0) {
          updateConnectionStatus(batch.data[batch.data.length - 1]);
          console.log('🔄 Updated connection status');
        }
      } catch (error) {
        console.error('❌ Error processing telemetry batch:', error);
      }
    });
    
    return () => {
      socket.disconnect();
    };
  }, []);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            telemetryData={telemetryData}
            telemetryHistory={telemetryHistory}
            isConnected={isConnected}
            connectionStatus={connectionStatus}
          />
        );
      case 'flight':
        return (
          <FlightData 
            telemetryHistory={telemetryHistory}
            telemetryData={telemetryData}
          />
        );
      case 'analysis':
        return (
          <Analysis 
            telemetryHistory={telemetryHistory}
            telemetryData={telemetryData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SocketProvider>
      <div className="app">
        <TopBar 
          isConnected={isConnected}
          setIsConnected={setIsConnected}
          connectionStatus={connectionStatus}
          setConnectionStatus={setConnectionStatus}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />
        
        <main className="main-content" style={{ width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
          {renderContent()}
        </main>
      </div>
    </SocketProvider>
  );
}

export default App;
