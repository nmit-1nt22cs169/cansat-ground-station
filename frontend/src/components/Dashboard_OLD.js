import React, { useState } from 'react';

const Dashboard = ({ telemetryData, telemetryHistory, isConnected, connectionStatus }) => {

  con        {/* GPS Map & Tracking */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">GPS Map & Tracking</h3>
            <span className="widget-icon">🗺️</span>
          </div>
          <div className="widget-content">
            <div className="map-container">
              {/* Map placeholder - would integrate with actual mapping service */}
              <div className="map-display">
                <div className="map-overlay">
                  <div className="map-info">
                    <h4>Live Position Tracking</h4>
                    <p>Latitude: {formatValue(telemetryData.gps?.latitude, 6)}°</p>
                    <p>Longitude: {formatValue(telemetryData.gps?.longitude, 6)}°</p>
                    <p>GPS Satellites: {telemetryData.gps?.satellites || '12'}</p>
                    <p>GPS Accuracy: ±{formatValue(telemetryData.gps?.accuracy || 3)}m</p>
                  </div>
                  <div className="satellite-marker">
                    🛰️
                  </div>
                </div>
                <div className="map-grid">
                  {/* Simple grid representation of map */}
                  {Array.from({length: 64}).map((_, i) => (
                    <div key={i} className={`grid-cell ${i === 28 ? 'active-position' : ''}`}></div>
                  ))}
                </div>
              </div>
              <div className="map-controls">
                <div className="control-item">
                  <span className="control-label">Zoom Level:</span>
                  <span className="control-value">15</span>
                </div>
                <div className="control-item">
                  <span className="control-label">Map Type:</span>
                  <span className="control-value">Satellite</span>
                </div>
                <div className="control-item">
                  <span className="control-label">Track Length:</span>
                  <span className="control-value">500m</span>
                </div>
                <div className="control-item">
                  <span className="control-label">Landing Zone:</span>
                  <span className="control-value">2.1 km NE</span>
                </div>
              </div>
            </div>
          </div>
        </div>SensorStatus = (value, min, max) => {
    if (value < min || value > max) return 'status-critical';
    if (value < min * 1.1 || value > max * 0.9) return 'status-warning';
    return 'status-normal';
  };

  const formatValue = (value, decimals = 1) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Add system health calculations
  const getSystemHealth = () => {
    if (!telemetryData) return { status: 'UNKNOWN', score: 0 };
    
    let score = 0;
    let total = 0;
    
    // Check battery
    if (telemetryData.battery) {
      score += telemetryData.battery > 50 ? 25 : telemetryData.battery > 20 ? 15 : 5;
      total += 25;
    }
    
    // Check signal
    if (telemetryData.signalStrength) {
      score += telemetryData.signalStrength > 70 ? 25 : telemetryData.signalStrength > 30 ? 15 : 5;
      total += 25;
    }
    
    // Check GPS
    if (telemetryData.gps?.satellites) {
      score += telemetryData.gps.satellites >= 8 ? 25 : telemetryData.gps.satellites >= 4 ? 15 : 5;
      total += 25;
    }
    
    // Check sensors
    if (telemetryData.altitude && telemetryData.pressure && telemetryData.temperature) {
      score += 25;
      total += 25;
    }
    
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    let status = 'CRITICAL';
    if (percentage >= 80) status = 'EXCELLENT';
    else if (percentage >= 60) status = 'GOOD';
    else if (percentage >= 40) status = 'FAIR';
    
    return { status, score: percentage };
  };

  const systemHealth = getSystemHealth();

  const terminalLogs = [
    { time: '15:32:41', message: 'Telemetry data received - All systems nominal', type: 'normal' },
    { time: '15:32:40', message: 'GPS lock acquired - 12 satellites locked', type: 'normal' },
    { time: '15:32:39', message: `Altitude: ${formatValue(telemetryData.altitude)}m | Descent rate: ${formatValue(telemetryData.verticalSpeed)} m/s`, type: 'normal' },
    { time: '15:32:38', message: `Battery voltage: ${formatValue(telemetryData.battery)}% | Status: GOOD`, type: 'normal' },
    { time: '15:32:37', message: 'Parachute deployed successfully', type: 'normal' },
    { time: '15:32:36', message: 'Data transmission stable - Signal: 95%', type: 'normal' },
    { time: '15:32:35', message: `Flight state: ${telemetryData.flightState || 'DESCENT'}`, type: 'warning' },
    { time: '15:32:34', message: 'Environmental sensors calibrated', type: 'normal' },
    { time: '15:32:33', message: 'NMITSAT-MK-1 mission proceeding nominally', type: 'normal' },
  ];

  return (
    <div className="dashboard-container">
      {/* Main Dashboard Grid - 2x3 Responsive Layout */}
      <div className="dashboard-grid">
        {/* Row 1: Top Row */}
        
        {/* Mission Stats Card - Combined telemetry stats */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Mission Stats</h3>
            <span className="widget-icon">🚀</span>
          </div>
          <div className="widget-content">
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-label">ALTITUDE</div>
                <div className="stat-value">{formatValue(telemetryData.altitude)} m</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.altitude, 0, 30000)}`}>
                  NOMINAL
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">PRESSURE</div>
                <div className="stat-value">{formatValue(telemetryData.pressure)} hPa</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.pressure, 300, 1100)}`}>
                  NOMINAL
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">V-SPEED</div>
                <div className="stat-value">{formatValue(telemetryData.verticalSpeed)} m/s</div>
                <div className="stat-status status-warning">DESCENT</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">FLIGHT STATE</div>
                <div className="stat-value">{telemetryData.flightState || 'DESCENT'}</div>
                <div className="stat-status status-normal">ACTIVE</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">SYSTEM HEALTH</div>
                <div className="stat-value">{systemHealth.score}%</div>
                <div className={`stat-status ${systemHealth.score >= 80 ? 'status-normal' : systemHealth.score >= 60 ? 'status-warning' : 'status-critical'}`}>
                  {systemHealth.status}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Environmental Data Card */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Environmental Data</h3>
            <span className="widget-icon">🌡️</span>
          </div>
          <div className="widget-content">
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-label">TEMPERATURE</div>
                <div className="stat-value">{formatValue(telemetryData.temperature)}°C</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.temperature, -50, 50)}`}>
                  NOMINAL
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">HUMIDITY</div>
                <div className="stat-value">{formatValue(telemetryData.humidity)}%</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.humidity, 0, 100)}`}>
                  NOMINAL
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">AIR QUALITY</div>
                <div className="stat-value">{formatValue(telemetryData.airQuality)} AQI</div>
                <div className="stat-status status-warning">MODERATE</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">BATTERY</div>
                <div className="stat-value">{formatValue(telemetryData.battery)}%</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.battery, 20, 100)}`}>
                  {telemetryData.battery > 50 ? 'GOOD' : telemetryData.battery > 20 ? 'LOW' : 'CRITICAL'}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">SIGNAL</div>
                <div className="stat-value">{formatValue(telemetryData.signalStrength)}%</div>
                <div className={`stat-status ${getSensorStatus(telemetryData.signalStrength, 30, 100)}`}>
                  {telemetryData.signalStrength > 70 ? 'STRONG' : telemetryData.signalStrength > 30 ? 'WEAK' : 'POOR'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Satellite Orientation Visualization */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">3D Satellite Orientation</h3>
            <span className="widget-icon">🛰️</span>
          </div>
          <div className="widget-content">
            <div className="satellite-3d-container">
              {/* 3D Satellite Visualization */}
              <div className="satellite-3d-display">
                <div className="satellite-3d" style={{
                  transform: `rotateX(${telemetryData.orientation?.pitch || 0}deg) rotateY(${telemetryData.orientation?.yaw || 0}deg) rotateZ(${telemetryData.orientation?.roll || 0}deg)`
                }}>
                  <div className="satellite-body">
                    <div className="satellite-panel left-panel"></div>
                    <div className="satellite-core">
                      <div className="satellite-antenna"></div>
                    </div>
                    <div className="satellite-panel right-panel"></div>
                  </div>
                </div>
              </div>
              
              {/* Orientation Data Display */}
              <div className="orientation-data">
                <div className="orientation-item">
                  <div className="orientation-label">PITCH</div>
                  <div className="orientation-value">{formatValue(telemetryData.orientation?.pitch)}°</div>
                  <div className="orientation-bar-container">
                    <div className="orientation-bar" style={{
                      transform: `rotate(${(telemetryData.orientation?.pitch || 0) * 2}deg)`,
                      background: 'var(--accent-cyan)'
                    }}></div>
                  </div>
                </div>
                <div className="orientation-item">
                  <div className="orientation-label">ROLL</div>
                  <div className="orientation-value">{formatValue(telemetryData.orientation?.roll)}°</div>
                  <div className="orientation-bar-container">
                    <div className="orientation-bar" style={{
                      transform: `rotate(${(telemetryData.orientation?.roll || 0) * 2}deg)`,
                      background: 'var(--accent-orange)'
                    }}></div>
                  </div>
                </div>
                <div className="orientation-item">
                  <div className="orientation-label">YAW</div>
                  <div className="orientation-value">{formatValue(telemetryData.orientation?.yaw)}°</div>
                  <div className="orientation-bar-container">
                    <div className="orientation-bar" style={{
                      transform: `rotate(${(telemetryData.orientation?.yaw || 0) * 2}deg)`,
                      background: 'var(--accent-green)'
                    }}></div>
                  </div>
                </div>
              </div>
              
              {/* Stability Indicators */}
              <div className="stability-status">
                <div className="stability-item">
                  <span className="stability-label">Stability:</span>
                  <span className="stability-value">STABLE</span>
                </div>
                <div className="stability-item">
                  <span className="stability-label">Rotation Rate:</span>
                  <span className="stability-value">{formatValue(Math.abs(telemetryData.orientation?.roll || 0) + Math.abs(telemetryData.orientation?.pitch || 0))} °/s</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Bottom Row */}
        
        {/* Graphs Navigation / Plot Buttons */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Graphs & Analysis</h3>
            <span className="widget-icon">�</span>
          </div>
          <div className="widget-content">
            <div className="graph-controls">
              <button 
                className={`graph-btn ${activeGraph === 'altitude' ? 'active' : ''}`}
                onClick={() => setActiveGraph('altitude')}
              >
                📈 Altitude vs Time
              </button>
              <button 
                className={`graph-btn ${activeGraph === 'pressure' ? 'active' : ''}`}
                onClick={() => setActiveGraph('pressure')}
              >
                📊 Pressure vs Time
              </button>
              <button 
                className={`graph-btn ${activeGraph === 'temperature' ? 'active' : ''}`}
                onClick={() => setActiveGraph('temperature')}
              >
                🌡️ Temperature vs Altitude
              </button>
              <button 
                className={`graph-btn ${activeGraph === 'descent' ? 'active' : ''}`}
                onClick={() => setActiveGraph('descent')}
              >
                ⬇️ Descent Rate Analysis
              </button>
            </div>
            <div className="quick-stats">
              <div className="quick-stat">
                <span className="quick-stat-label">Max Altitude:</span>
                <span className="quick-stat-value">{Math.max(8847, telemetryData.altitude || 0).toFixed(0)}m</span>
              </div>
              <div className="quick-stat">
                <span className="quick-stat-label">Flight Time:</span>
                <span className="quick-stat-value">{connectionStatus?.missionTime || '15:32'}</span>
              </div>
              <div className="quick-stat">
                <span className="quick-stat-label">GPS Satellites:</span>
                <span className="quick-stat-value">{telemetryData.gps?.satellites || '12'}</span>
              </div>
              <div className="quick-stat">
                <span className="quick-stat-label">Data Rate:</span>
                <span className="quick-stat-value">10 Hz</span>
              </div>
              <div className="quick-stat">
                <span className="quick-stat-label">Signal Strength:</span>
                <span className="quick-stat-value">{formatValue(telemetryData.signalStrength)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Terminal Log */}
        <div className="widget dashboard-card terminal-widget">
          <div className="widget-header">
            <h3 className="widget-title">Terminal Log</h3>
            <div className="terminal-dots">
              <div className="terminal-dot dot-red"></div>
              <div className="terminal-dot dot-yellow"></div>
              <div className="terminal-dot dot-green"></div>
            </div>
          </div>
          <div className="widget-content">
            <div className="terminal-content">
              {terminalLogs.map((log, index) => (
                <div key={index} className={`terminal-line ${log.type}`}>
                  <span className="terminal-timestamp">[{log.time}]</span> {log.message}
                </div>
              ))}
              <div className="terminal-line">
                <span className="terminal-timestamp">[15:32:42]</span> 
                <span className="terminal-cursor">█</span>
              </div>
            </div>
          </div>
        </div>

        {/* Parachute & Trajectory Status */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Parachute & Trajectory</h3>
            <span className="widget-icon">🪂</span>
          </div>
          <div className="widget-content">
            <div className="trajectory-info">
              <div className="trajectory-status">
                <div className="status-item">
                  <span className="status-label">Parachute:</span>
                  <span className="status-indicator status-normal">DEPLOYED</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Landing Zone:</span>
                  <span className="status-value">Primary Zone A</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Recovery Team:</span>
                  <span className="status-value">STANDBY</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Mission Status:</span>
                  <span className="status-indicator status-normal">NOMINAL</span>
                </div>
              </div>
              <div className="gps-coords">
                <div className="coord-item">
                  <span className="coord-label">LAT:</span>
                  <span className="coord-value">{formatValue(telemetryData.gps?.latitude, 6)}°</span>
                </div>
                <div className="coord-item">
                  <span className="coord-label">LON:</span>
                  <span className="coord-value">{formatValue(telemetryData.gps?.longitude, 6)}°</span>
                </div>
                <div className="coord-item">
                  <span className="coord-label">EST. LANDING:</span>
                  <span className="coord-value">2.3 km NE</span>
                </div>
                <div className="coord-item">
                  <span className="coord-label">TIME TO LANDING:</span>
                  <span className="coord-value">~3:45 min</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
