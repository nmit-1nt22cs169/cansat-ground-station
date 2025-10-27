import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './TestingPanel.css';

const TestingPanel = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState('Never');
  const [stats, setStats] = useState({
    telemetryCount: 0,
    packetCount: 0,
    altitude: 0,
    temperature: 0,
    dataRate: 0
  });

  // Independent socket connection for monitoring
  useEffect(() => {
    const socket = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
    
    socket.on('connect', () => {
      console.log('TestingPanel: Socket connected');
      setConnected(true);
    });
    
    socket.on('disconnect', () => {
      console.log('TestingPanel: Socket disconnected');
      setConnected(false);
    });
    
    // Listen for telemetry updates
    socket.on('telemetry_update', (data) => {
      setLastUpdate(new Date().toLocaleTimeString());
      setStats(prev => ({
        ...prev,
        telemetryCount: prev.telemetryCount + 1,
        packetCount: data.packet_index || prev.packetCount,
        altitude: data.altitude,
        temperature: data.temperature
      }));
    });
    
    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, []);
  
  // Fetch status from backend periodically
  useEffect(() => {
    const interval = setInterval(fetchStatus, 1000);
    return () => clearInterval(interval);
  }, []);
  
  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        
        setStats(prev => ({
          ...prev,
          dataRate: data.dataRate || prev.dataRate,
          packetCount: data.packetCount || prev.packetCount
        }));
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
    }
  };
  
  // Force a data refresh
  const forceRefresh = async () => {
    try {
      await fetch('/api/test-telemetry');
      console.log('Forced data refresh');
      
      // Also request via socket
      const tempSocket = io('http://localhost:5000', {
        transports: ['websocket'],
        forceNew: true
      });
      
      tempSocket.on('connect', () => {
        tempSocket.emit('request_current_data');
        setTimeout(() => tempSocket.disconnect(), 500);
      });
    } catch (error) {
      console.error('Failed to force refresh:', error);
    }
  };
  
  return (
    <div className={`testing-panel ${!isVisible ? 'collapsed' : ''}`}>
      <div className="testing-panel-header" onClick={() => setIsVisible(!isVisible)}>
        {isVisible ? '▼' : '▲'} Data Testing Panel
      </div>
      
      {isVisible && (
        <div className="testing-panel-content">
          <h3>Live Data Testing</h3>
          
          <div className="status-container">
            <div className="status-row">
              <span className="label">Socket:</span>
              <span className={`value ${connected ? 'connected' : 'disconnected'}`}>
                {connected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>
            
            <div className="status-row">
              <span className="label">Last update:</span>
              <span className="value">{lastUpdate}</span>
            </div>
            
            <div className="status-row">
              <span className="label">Updates received:</span>
              <span className="value">{stats.telemetryCount}</span>
            </div>
            
            <div className="status-row">
              <span className="label">Packet count:</span>
              <span className="value">{stats.packetCount}</span>
            </div>
            
            <div className="status-row">
              <span className="label">Current altitude:</span>
              <span className="value">{stats.altitude?.toFixed(1)}m</span>
            </div>
            
            <div className="status-row">
              <span className="label">Current temperature:</span>
              <span className="value">{stats.temperature?.toFixed(1)}°C</span>
            </div>
            
            <div className="status-row">
              <span className="label">Data rate:</span>
              <span className="value">{stats.dataRate?.toFixed(1)} pts/sec</span>
            </div>
          </div>
          
          <button className="refresh-button" onClick={forceRefresh}>
            Force Refresh
          </button>
        </div>
      )}
    </div>
  );
};

export default TestingPanel;