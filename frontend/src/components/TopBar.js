import React from 'react';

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
          <span>NMIT SAT-M1</span>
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

      <div className="connection-panel">
        <div className="connection-info">
          <div className="info-item">
            <span className="info-label">PORT</span>
            <span className="info-value">{connectionStatus.port}</span>
          </div>
          <div className="info-item">
            <span className="info-label">BAUD</span>
            <span className="info-value">{connectionStatus.baud}</span>
          </div>
          <div className="info-item">
            <span className="info-label">PACKETS</span>
            <span className="info-value">{connectionStatus.packetCount}</span>
          </div>
          <div className="info-item">
            <span className="info-label">MISSION TIME</span>
            <span className="info-value">{connectionStatus.missionTime}</span>
          </div>
        </div>
        
        <button 
          className={`connect-button ${isConnected ? 'connected' : ''}`}
          onClick={handleConnect}
        >
          <div className={`led-indicator ${isConnected ? '' : 'disconnected'}`}></div>
          {isConnected ? 'DISCONNECT' : 'CONNECT'}
        </button>
      </div>
    </header>
  );
};

export default TopBar;
