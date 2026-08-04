import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSocket } from '../contexts/SocketContext';
import './ConnectionControl.css';

const API_BASE = 'http://localhost:5000';

const ConnectionControl = () => {
  const [availablePorts, setAvailablePorts] = useState([]);
  const [selectedPort, setSelectedPort] = useState('COM8');
  const [baudRate, setBaudRate] = useState(9600);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [missionTime, setMissionTime] = useState('00:00:00');
  const { socket, isConnected: socketConnected, setShowBatteryOnConnect } = useSocket();

  useEffect(() => {
    fetchAvailablePorts();
    const timer = setInterval(() => {
      if (isConnected) { fetchStatus(); }
    }, 1000);
    return () => clearInterval(timer);
  }, [isConnected]);

  useEffect(() => {
    if (socket) {
      socket.on('connection_status', (data) => {
        console.log('Connection status:', data);
        setIsConnected(data.connected);
      });
      socket.on('validation_log', (log) => {
        const statusSymbol = log.status === 'valid' ? '' : '';
        const color = log.status === 'valid' ? '#2ecc71' : '#e74c3c';
        console.log('%c' + statusSymbol + ' ' + log.message, 'color: ' + color + '; font-weight: bold;');
        if (log.status === 'invalid') {
          console.log('%c   Error: ' + log.error, 'color: ' + color + ';');
          console.log('%c   Raw: ' + log.raw, 'color: #95a5a6;');
        }
      });
    }
  }, [socket]);

  const fetchAvailablePorts = async () => {
    try {
      const response = await axios.get(API_BASE + '/api/ports');
      console.log('📡 Ports response:', response.data);
      if (response.data.success) {
        setAvailablePorts(response.data.ports);
        // Auto-detect: Always select the first available port, or keep current selection
        if (response.data.ports.length > 0) {
          // Check if current selectedPort exists in the list
          const portExists = response.data.ports.find(p => p.port === selectedPort);
          if (!portExists && !isConnected) {
            const autoSelectedPort = response.data.ports[0].port;
            setSelectedPort(autoSelectedPort);
            console.log('%c🔍 Auto-detected COM port: ' + autoSelectedPort, 'color: #00d4ff; font-weight: bold;');
          }
        }
      }
    } catch (error) { 
      console.error('Error fetching ports:', error); 
    }
  };

  const fetchStatus = async () => {
    try {
      const response = await axios.get(API_BASE + '/api/status');
      setMissionTime(response.data.mission_time);
      setIsConnected(response.data.connected);
    } catch (error) { console.error('Error fetching status:', error); }
  };

  const handleConnect = async () => {
    if (!selectedPort) { alert('Please select a port'); return; }
    setLoading(true);
    try {
      const response = await axios.post(API_BASE + '/api/connect', { port: selectedPort, baudrate: baudRate });
      if (response.data.success) {
        setIsConnected(true);
        // Set battery flag when Connect is clicked
        if (typeof setShowBatteryOnConnect === 'function') setShowBatteryOnConnect(true);
        console.log('%c Connected - Mission timer started', 'color: #2ecc71; font-weight: bold; font-size: 14px;');
      }
    } catch (error) {
      console.error('Connection failed:', error);
      alert('Connection failed: ' + (error.response?.data?.error || error.message));
    }
    setLoading(false);
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      await axios.post(API_BASE + '/api/disconnect');
      setIsConnected(false);
      // Remove the UI placeholder battery when disconnecting
      if (typeof setShowBatteryOnConnect === 'function') setShowBatteryOnConnect(false);
      setMissionTime('00:00:00');
      console.log('%c Disconnected', 'color: #e74c3c; font-weight: bold; font-size: 14px;');
    } catch (error) { console.error('Disconnection failed:', error); }
    setLoading(false);
  };

  const handleRefreshPorts = () => { fetchAvailablePorts(); };

  return (
    <div className='connection-control'>
      {/* First Row */}
      <div className='connection-row'>
        <div className='control-group'>
          <label>Port:</label>
          <select value={selectedPort} onChange={(e) => setSelectedPort(e.target.value)} disabled={isConnected || loading}>
            {availablePorts.length === 0 && <option value='COM8'>COM8</option>}
            {availablePorts.length === 0 && <option value='COM3'>COM3</option>}
            {availablePorts.map((port) => (<option key={port.port} value={port.port}>{port.port}</option>))}
          </select>
          <button className='btn-refresh' onClick={handleRefreshPorts} disabled={isConnected || loading} title='Refresh available ports'></button>
        </div>
        <div className='control-group'>
          <label>Baud Rate:</label>
          <select value={baudRate} onChange={(e) => setBaudRate(Number(e.target.value))} disabled={isConnected || loading}>
            <option value={9600}>9600</option>
            <option value={19200}>19200</option>
            <option value={38400}>38400</option>
            <option value={57600}>57600</option>
            <option value={115200}>115200</option>
          </select>
        </div>
      </div>
      
      {/* Second Row */}
      <div className='connection-row'>
        <div className='control-group'>
          {!isConnected ? (
            <button className='btn-connect' onClick={handleConnect} disabled={loading || !selectedPort}>{loading ? 'Connecting...' : 'CONNECT'}</button>
          ) : (
            <button className='btn-disconnect' onClick={handleDisconnect} disabled={loading}>{loading ? 'Disconnecting...' : 'DISCONNECT'}</button>
          )}
        </div>
        <div className='mission-time'><label>Mission Time:</label><span className='time-display'>{missionTime}</span></div>
        <div className='websocket-status'>
          <span className={'ws-indicator ' + (socketConnected ? 'ws-connected' : 'ws-disconnected')}></span>
          <span>{socketConnected ? 'WS Active' : 'WS Inactive'}</span>
        </div>
      </div>
    </div>
  );
};

export default ConnectionControl;
