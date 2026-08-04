import React from 'react';
import ConnectionControl from './ConnectionControl';

const TopBar = ({ 
  isConnected, 
  setIsConnected, 
  connectionStatus, 
  setConnectionStatus,
  activeTab,
  onTabChange 
}) => {
  const handleConnect = async () => {
    try {
      if (!isConnected) {
        // Connect to serial port (XBee)
        console.log('🔌 Connecting to serial port COM8 at 9600 baud...');
        
        // Call the backend API to connect to serial port
        const response = await fetch('http://localhost:5000/api/connect', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            port: connectionStatus.port || 'COM8',
            baudrate: connectionStatus.baud || 9600
          })
        });
        
        const data = await response.json();
        
        if (data.success) {
          console.log('✅ Serial connection established - XBee receiving data');
          setIsConnected(true);
          
          // Update connection status
          setConnectionStatus({
            ...connectionStatus,
            port: connectionStatus.port || 'COM8',
            baud: connectionStatus.baud || 9600
          });
          
          // Dispatch custom event to notify App.js
          window.dispatchEvent(new CustomEvent('serialConnectionChange', { 
            detail: { isConnected: true } 
          }));
          
          // Load any existing history data
          try {
            const historyResponse = await fetch('http://localhost:5000/api/telemetry/history?limit=50');
            const historyData = await historyResponse.json();
            if (historyData && historyData.length > 0) {
              console.log(`📊 Loaded ${historyData.length} history points for graphs`);
              
              // Dispatch a custom event with the history data
              window.dispatchEvent(new CustomEvent('telemetryHistoryLoaded', { 
                detail: { historyData } 
              }));
            }
          } catch (histErr) {
            console.warn('Failed to load history data:', histErr);
          }
        } else {
          console.error('❌ Failed to connect to serial port:', data.message);
          alert('Failed to connect to serial port: ' + data.message);
        }
      } else {
        // Disconnect from serial port
        console.log('🔌 Disconnecting from serial port...');
        
        const response = await fetch('http://localhost:5000/api/disconnect', {
          method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
          console.log('✅ Serial port disconnected');
          setIsConnected(false);
          
          // Dispatch custom event to notify App.js
          window.dispatchEvent(new CustomEvent('serialConnectionChange', { 
            detail: { isConnected: false } 
          }));
        }
      }
    } catch (error) {
      console.error('Error handling connection:', error);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'flight', label: 'Flight Data' },
    { id: 'analysis', label: 'Analysis' }
  ];

  return (
    <header className="top-bar">
      <div className="mission-info">
        <h1 className="mission-title">CanSat 2025 Ground Station</h1>
        <div className="mission-status">
          <div className="status-indicator"></div>
          <span>NMITSAT-MK II</span>
        </div>
        <div className="team-details">
          <span className="team-id">2024-ASI-CANSAT-067</span>
        </div>
      </div>

      <nav className="nav-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Connection Control Panel - Dropdowns for COM port and Baud rate */}
      <div style={{ position: 'relative', zIndex: 1000 }}>
        <ConnectionControl />
      </div>
    </header>
  );
};

export default TopBar;
