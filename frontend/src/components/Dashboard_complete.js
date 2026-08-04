import React, { useRef, useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useSocket } from '../contexts/SocketContext';
import CanSat3DModel from './CanSat3DModel';
import ConnectionControl from './ConnectionControl';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const Dashboard = ({ telemetryData, telemetryHistory, isConnected, connectionStatus }) => {
  const cansatRef = useRef(null);
  const [terminalLogs, setTerminalLogs] = useState([
    { time: new Date().toTimeString().split(' ')[0], message: 'Ground Station initialized', type: 'system' },
    { time: new Date().toTimeString().split(' ')[0], message: 'Ready to receive telemetry data', type: 'info' }
  ]);
  
  // Debug: Log when telemetry data or history changes
  // Optimize data updates for continuous graph rendering
  const [chartUpdateCount, setChartUpdateCount] = useState(0);
  
  useEffect(() => {
    console.log(`🏢 Dashboard data update: alt=${telemetryData?.altitude?.toFixed(1)}m, temp=${telemetryData?.temperature?.toFixed(1)}°C`);
    
    // Force a re-render of charts every time we get new data
    setChartUpdateCount(prev => prev + 1);
    
    // Add to terminal logs when new telemetry data arrives
    if (telemetryData && telemetryData.timestamp) {
      const time = new Date().toTimeString().split(' ')[0];
      setTerminalLogs(prev => [
        ...prev, 
        { 
          time, 
          message: `Received data: Alt=${telemetryData.altitude?.toFixed(2)}m, Temp=${telemetryData.temperature?.toFixed(1)}°C`, 
          type: 'data' 
        }
      ].slice(-20)); // Keep only last 20 logs
    }
  }, [telemetryData]);
  
  useEffect(() => {
    if (telemetryHistory.length > 0) {
      // Get the most recent item
      const latest = telemetryHistory[telemetryHistory.length - 1];
      console.log(`📊 History updated: ${telemetryHistory.length} points, latest: alt=${latest?.altitude?.toFixed(1)}m`);
      
      // Force chart refresh on history updates
      setChartUpdateCount(prev => prev + 1);
      
      // Add log when history updates significantly
      if (telemetryHistory.length % 5 === 0) {  // More frequent updates
        const time = new Date().toTimeString().split(' ')[0];
        setTerminalLogs(prev => [
          ...prev, 
          { 
            time, 
            message: `Graph data updated: ${telemetryHistory.length} data points`, 
            type: 'system' 
          }
        ].slice(-20)); // Keep only last 20 logs
      }
    }
  }, [telemetryHistory]);
  
  // Handle missing values - NO device location, only packet data
  const safeData = React.useMemo(() => {
    console.log('🧮 Recalculating safeData with telemetryData:', telemetryData);
    
    // Default values when no telemetry data is available (no coordinates)
    const defaultValues = {
      altitude: 0,
      temperature: 0,
      pressure: 0,
      coordinates: null,  // No default coordinates - wait for packet data
      speed: 0,
      voltage: 0,
      flightState: 'STANDBY',
      parachuteDeployed: false,
      missionState: 'IDLE',
      orientation: { roll: 0, pitch: 0, yaw: 0 }
    };
    
    // If no telemetry data, use defaults
    if (!telemetryData || Object.keys(telemetryData).length === 0) {
      console.log('⚠️ No telemetryData available, using defaults');
      return defaultValues;
    }
    
    // Use ONLY packet data - no device location injection
    const processedData = { ...telemetryData };
    
    return {
      ...defaultValues,
      ...processedData
    };
  }, [telemetryData]);

  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Update CanSat orientation
  useEffect(() => {
    if (cansatRef.current && safeData?.orientation) {
      const { pitch = 0, roll = 0, yaw = 0 } = safeData.orientation;
      cansatRef.current.style.transform = `rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
    }
  }, [safeData?.orientation]);

  // Update terminal logs based on telemetry
  useEffect(() => {
    if (!telemetryData) return;
    
    const currentTime = new Date().toTimeString().split(' ')[0];
    const newLogs = [];

    if (telemetryData.flightState === 'DESCENT' && !terminalLogs.find(log => log.message.includes('Parachute deployed'))) {
      newLogs.push({ time: currentTime, message: 'Parachute deployed successfully', type: 'success' });
    }
    
    if (displayedVoltage && displayedVoltage < 3.3) {
      newLogs.push({ time: currentTime, message: 'WARNING: Low battery voltage detected', type: 'warning' });
    }

    if (telemetryData.gnss?.satellites >= 8) {
      if (!terminalLogs.find(log => log.message.includes('GPS lock acquired'))) {
        newLogs.push({ time: currentTime, message: `GPS lock acquired - ${telemetryData.gnss.satellites} satellites`, type: 'success' });
      }
    }

    if (telemetryData.packetCount && telemetryData.packetCount % 10 === 0) {
      newLogs.push({ 
        time: currentTime, 
        message: `Packet ${telemetryData.packetCount} | Alt: ${formatValue(telemetryData.altitude, 1)}m | Status: ${telemetryData.flightState}`, 
        type: 'normal' 
      });
    }

    if (newLogs.length > 0) {
      setTerminalLogs(prev => [...newLogs, ...prev].slice(0, 50));
    }
  }, [telemetryData?.packetCount, telemetryData?.flightState, telemetryData?.voltage, telemetryData?.gnss?.satellites, terminalLogs, telemetryData]);

  const getMissionHealth = () => {
    if (!safeData) return { status: 'UNKNOWN', score: 0 };
    
    let score = 0;
    const batteryPercentage = Math.max(0, Math.min(100, ((safeData.voltage - 3.0) / (4.2 - 3.0)) * 100));
    score += batteryPercentage * 0.3;
    
    if (safeData.gnss?.satellites) {
      const gpsHealth = Math.min(100, (safeData.gnss.satellites / 12) * 100);
      score += gpsHealth * 0.2;
    }
    
    const signalStrength = telemetryData?.signalStrength || 75;
    score += signalStrength * 0.25;
    
    const systemHealth = telemetryData?.flightState === 'DESCENT' ? 85 : 75;
    score += systemHealth * 0.25;
    
    const percentage = score;
    let status = 'GOOD';
    if (percentage < 50) status = 'CRITICAL';
    else if (percentage < 75) status = 'WARNING';
    
    return { status, score: percentage };
  };

  const missionHealth = getMissionHealth();
  // Displayed voltage logic: show 58V when Connect is clicked, otherwise 0
  const { showBatteryOnConnect } = useSocket();
  const displayedVoltage = showBatteryOnConnect ? 58 : 0;
  const batteryPercentage = Math.max(0, Math.min(100, ((displayedVoltage || 3.7) - 3.0) / (4.2 - 3.0) * 100));
  const parachuteDeployed = safeData?.flightState === 'DESCENT' || safeData?.flightState === 'LANDED' || safeData?.parachuteDeployed === true;

  // Enhanced chart data with continuous time updating for smooth graphs
  const chartData = React.useMemo(() => {
    // Get the most recent 30 points for smoother graphs
    const recentData = (telemetryHistory || []).slice(-30);
    
    // Create chart data with proper timestamps and formatted labels
    const formattedData = recentData.map((item, idx) => {
      // Use client timestamp for more accurate time display
      const timestamp = item._clientTimestamp || (item.timestamp * 1000) || Date.now();
      const timeObj = new Date(timestamp);
      
      return {
        index: idx,
        time: timestamp, // Actual millisecond timestamp for proper sequencing
        // Format time as HH:MM:SS.ms for precise graph display
        timeLabel: timeObj.toLocaleTimeString() + '.' + timeObj.getMilliseconds().toString().padStart(3, '0').substring(0, 2),
        shortTime: timeObj.toLocaleTimeString().split(' ')[0],
        altitude: item.altitude || 0,
        temperature: item.temperature || 0,
        pressure: item.pressure || 0,
        voltage: item.voltage || 0,
        packetIndex: item.packet_index || idx,
        _key: item._id || item._clientTimestamp || item.timestamp || idx // Unique key for React rendering
      };
    });
    
    console.log(`📈 Generated chart data with ${formattedData.length} points`);
    return formattedData;
  }, [telemetryHistory, chartUpdateCount]); // Also depend on chartUpdateCount for forced refreshes

  // Determine map position - Use GPS data from packet
  const position = React.useMemo(() => {
    // Use GPS data if available and valid
    if (safeData?.gps?.latitude != null && safeData?.gps?.longitude != null &&
        safeData.gps.latitude !== 0 && safeData.gps.longitude !== 0) {
      return [safeData.gps.latitude, safeData.gps.longitude];
    }
    
    // Use legacy telemetry format if available and valid
    if (telemetryData?.gnss?.latitude != null && telemetryData?.gnss?.longitude != null &&
        telemetryData.gnss.latitude !== 0 && telemetryData.gnss.longitude !== 0) {
      return [telemetryData.gnss.latitude, telemetryData.gnss.longitude];
    }
    
    // Use last known valid GPS position from telemetry history
    if (telemetryHistory.length > 0) {
      const lastValidPosition = [...telemetryHistory]
        .reverse()
        .find(data => {
          const hasGPS = data?.gps?.latitude != null && data?.gps?.longitude != null &&
                        data.gps.latitude !== 0 && data.gps.longitude !== 0;
          const hasGNSS = data?.gnss?.latitude != null && data?.gnss?.longitude != null &&
                         data.gnss.latitude !== 0 && data.gnss.longitude !== 0;
          return hasGPS || hasGNSS;
        });
        
      if (lastValidPosition) {
        if (lastValidPosition.gps?.latitude != null) {
          return [lastValidPosition.gps.latitude, lastValidPosition.gps.longitude];
        } else if (lastValidPosition.gnss?.latitude != null) {
          return [lastValidPosition.gnss.latitude, lastValidPosition.gnss.longitude];
        }
      }
    }
    
    // Default to Bangalore if no valid GPS data
    return [12.9716, 77.5946];
  }, [safeData, telemetryData, telemetryHistory]);

  const flightPath = (telemetryHistory || [])
    .filter(item => item.gnss?.latitude && item.gnss?.longitude)
    .map(item => [item.gnss.latitude, item.gnss.longitude]);

  const getLogColor = (type) => {
    switch(type) {
      case 'success': return 'var(--accent-green)';
      case 'warning': return 'var(--accent-orange)';
      case 'error': return 'var(--accent-red)';
      case 'system': return 'var(--accent-cyan)';
      default: return 'var(--text-primary)';
    }
  };

  return (
    <div style={{ 
      width: '100%',
      minHeight: '100vh',
      background: 'var(--primary-bg)',
      padding: '12px',
      boxSizing: 'border-box',
      margin: 0,
      overflowY: 'auto',
      overflowX: 'hidden'
    }}>
      
      {/* Header */}
      <div style={{ marginBottom: '16px', textAlign: 'center' }}>
        <h2 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.6rem', 
          fontWeight: '700',
          margin: '0 0 8px 0',
          textTransform: 'uppercase',
          letterSpacing: '2px'
        }}>
          MISSION CONTROL DASHBOARD
        </h2>
      </div>

      {/* 3-Column Full Screen Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 2fr 1fr',
        gap: '12px',
        width: '100%',
        height: 'auto',
        maxWidth: '100vw',
        overflowX: 'hidden',
        boxSizing: 'border-box'
      }}>

        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '500px', overflowY: 'auto' }}>
          
          {/* 3D CanSat - Real STL Model */}
          <div className="widget" style={{
            background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '8px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
          }}>
            <h3 style={{ 
              color: 'var(--accent-cyan)', 
              fontSize: '0.75rem', 
              fontWeight: '600',
              marginBottom: '6px',
              textTransform: 'uppercase'
            }}>
              3D CANSAT ORIENTATION
            </h3>
            
            <CanSat3DModel telemetryData={telemetryData} height="250px" />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '8px' }}>
              {[
                { label: 'PITCH', value: telemetryData?.orientation?.pitch || 0, color: '#ff4444' },
                { label: 'ROLL', value: telemetryData?.orientation?.roll || 0, color: '#44ff44' },
                { label: 'YAW', value: telemetryData?.orientation?.yaw || 0, color: '#4444ff' }
              ].map((axis) => (
                <div key={axis.label} style={{
                  textAlign: 'center', padding: '6px 4px', background: 'var(--tertiary-bg)',
                  borderRadius: 'var(--radius-md)', border: `1px solid ${axis.color}40`
                }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.6rem', marginBottom: '2px', fontWeight: '500' }}>
                    {axis.label}
                  </div>
                  <div style={{ color: axis.color, fontFamily: 'var(--font-mono)', fontWeight: '700', fontSize: '0.85rem' }}>
                    {formatValue(axis.value, 1)}°
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats - 2x2 Grid below 3D CanSat */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            {/* Altitude */}
            <div style={{
              background: 'linear-gradient(135deg, #0f1929, #1a2332)',
              border: '1px solid rgba(0, 212, 255, 0.3)',
              borderRadius: '6px',
              padding: '8px 6px',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ 
                color: '#7a8a99', 
                fontSize: '0.65rem', 
                marginBottom: '4px',
                fontWeight: '500'
              }}>
                Altitude
              </div>
              <div style={{ 
                color: '#00d4ff', 
                fontSize: '1rem', 
                fontWeight: '700',
                fontFamily: 'var(--font-mono)'
              }}>
                {formatValue(telemetryData?.altitude, 1)}
                <span style={{ fontSize: '0.7rem', marginLeft: '2px' }}>m</span>
              </div>
            </div>

            {/* Temperature */}
            <div style={{
              background: 'linear-gradient(135deg, #0f1929, #1a2332)',
              border: '1px solid rgba(255, 68, 68, 0.3)',
              borderRadius: '6px',
              padding: '8px 6px',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ 
                color: '#7a8a99', 
                fontSize: '0.65rem', 
                marginBottom: '4px',
                fontWeight: '500'
              }}>
                Temp
              </div>
              <div style={{ 
                color: '#ff4444', 
                fontSize: '1rem', 
                fontWeight: '700',
                fontFamily: 'var(--font-mono)'
              }}>
                {formatValue(telemetryData?.temperature, 1)}
                <span style={{ fontSize: '0.7rem', marginLeft: '2px' }}>°C</span>
              </div>
            </div>

            {/* Pressure */}
            <div style={{
              background: 'linear-gradient(135deg, #0f1929, #1a2332)',
              border: '1px solid rgba(68, 138, 255, 0.3)',
              borderRadius: '6px',
              padding: '8px 6px',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ 
                color: '#7a8a99', 
                fontSize: '0.65rem', 
                marginBottom: '4px',
                fontWeight: '500'
              }}>
                Pressure
              </div>
              <div style={{ 
                color: '#448aff', 
                fontSize: '1rem', 
                fontWeight: '700',
                fontFamily: 'var(--font-mono)'
              }}>
                {formatValue(telemetryData?.pressure, 1)}
                <span style={{ fontSize: '0.7rem', marginLeft: '2px' }}>hPa</span>
              </div>
            </div>

            {/* Signal */}
            <div style={{
              background: 'linear-gradient(135deg, #0f1929, #1a2332)',
              border: '1px solid rgba(76, 175, 80, 0.3)',
              borderRadius: '6px',
              padding: '8px 6px',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
            }}>
              <div style={{ 
                color: '#7a8a99', 
                fontSize: '0.65rem', 
                marginBottom: '4px',
                fontWeight: '500'
              }}>
                Signal
              </div>
              <div style={{ 
                color: '#4caf50', 
                fontSize: '1rem', 
                fontWeight: '700',
                fontFamily: 'var(--font-mono)'
              }}>
                {formatValue(telemetryData?.signalStrength || 0, 0)}
                <span style={{ fontSize: '0.7rem', marginLeft: '2px' }}>%</span>
              </div>
            </div>
          </div>

          {/* Battery Status Widget - Full Width */}
          <div style={{
            background: 'linear-gradient(135deg, #0f1929, #1a2332)',
            border: '1px solid rgba(0, 212, 255, 0.3)',
            borderRadius: '6px',
            padding: '8px',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{ 
              color: '#7a8a99', 
              fontSize: '0.65rem', 
              marginBottom: '6px',
              fontWeight: '500',
              textAlign: 'center'
            }}>
              Battery
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <div style={{
                width: '45px', 
                height: '20px', 
                border: '1.5px solid var(--border-color)',
                borderRadius: '3px', 
                position: 'relative', 
                background: 'var(--tertiary-bg)',
                flexShrink: 0
              }}>
                <div style={{
                  position: 'absolute', 
                  right: '-4px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  width: '3px', 
                  height: '8px', 
                  background: 'var(--border-color)', 
                  borderRadius: '0 2px 2px 0'
                }}></div>
                <div style={{
                  position: 'absolute', 
                  left: '2px', 
                  top: '2px', 
                  bottom: '2px',
                  width: `${batteryPercentage * 0.88}%`,
                  background: batteryPercentage > 50 ? '#4caf50' : 
                             batteryPercentage > 20 ? '#ff9800' : '#f44336',
                  borderRadius: '2px', 
                  transition: 'width 0.3s ease, background 0.3s ease'
                }}></div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ 
                  color: batteryPercentage > 50 ? '#4caf50' : 
                         batteryPercentage > 20 ? '#ff9800' : '#f44336',
                  fontSize: '1rem', 
                  fontWeight: '700',
                  fontFamily: 'var(--font-mono)'
                }}>
                  {formatValue(batteryPercentage, 0)}%
                  <span style={{ 
                    fontSize: '0.7rem', 
                    marginLeft: '4px', 
                    color: '#7a8a99',
                    fontWeight: '400'
                  }}>
                    ({formatValue(displayedVoltage, 2)}V)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          

          {/* GPS Map Only (center column) */}
          <div className="widget" style={{
            background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '12px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            height: '500px',
            display: 'flex', flexDirection: 'column'
          }}>
            <h3 style={{ 
              color: 'var(--accent-cyan)', fontSize: '0.85rem', fontWeight: '600',
              marginBottom: '8px', textTransform: 'uppercase'
            }}>GPS LOCATION & FLIGHT PATH</h3>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'flex-end', 
              marginBottom: '5px', 
              fontSize: '0.7rem'
            }}>
              {position && (
                <button
                  onClick={() => {
                    const url = `https://www.google.com/maps?q=${position[0]},${position[1]}`;
                    navigator.clipboard.writeText(url);
                    alert('Google Maps URL copied to clipboard!');
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #4285f4, #34a853)',
                    border: 'none',
                    padding: '4px 10px',
                    borderRadius: '4px',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '0.65rem',
                    fontWeight: 'bold'
                  }}
                >
                  📍 Copy Google Maps
                </button>
              )}
            </div>
            <div style={{ flex: 1, borderRadius: 'var(--radius-md)', overflow: 'hidden', position: 'relative' }}>
              <MapContainer 
                center={position || [12.9716, 77.5946]} 
                zoom={position ? 15 : 12} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; OpenStreetMap'
                />
                {flightPath.length > 1 && (
                  <Polyline positions={flightPath} color="red" weight={3} opacity={0.7} />
                )}
                {position && (
                  <Marker position={position}>
                    <Popup>
                      <div>
                        <strong>CanSat Position</strong><br />
                        Lat: {formatValue(position[0], 6)}°<br />
                        Lon: {formatValue(position[1], 6)}°<br />
                        Alt: {formatValue(safeData?.altitude, 1)}m
                      </div>
                    </Popup>
                  </Marker>
                )}
                <MapUpdater position={position || [12.9716, 77.5946]} />
              </MapContainer>
            </div>
          </div>

          {/* Quick Stats moved to left column below parachute */}
        </div>

        {/* RIGHT COLUMN - Terminal Log */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '500px' }}>
          <div className="widget" style={{
            background: 'linear-gradient(135deg, #0a0e1a, #1a1f2e)',
            border: '1px solid var(--accent-cyan)',
            borderRadius: 'var(--radius-lg)',
            padding: '10px',
            boxShadow: '0 8px 32px rgba(0, 255, 255, 0.2)',
            height: '100%',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <h3 style={{ 
              color: 'var(--accent-cyan)', fontSize: '0.75rem', fontWeight: '600',
              marginBottom: '8px', textTransform: 'uppercase',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>TERMINAL LOG</span>
                <div style={{
                  width: '5px', height: '5px', borderRadius: '50%',
                  background: 'var(--accent-green)',
                  boxShadow: '0 0 8px var(--accent-green)',
                  animation: 'pulse 2s infinite'
                }}></div>
              </div>
              <button
                onClick={() => {
                  const logText = terminalLogs.map(log => 
                    `[${log.time}] ${log.type.toUpperCase()}: ${log.message}`
                  ).join('\n');
                  const blob = new Blob([logText], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `terminal_log_${new Date().toISOString().replace(/[:.]/g, '-')}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                style={{
                  background: 'rgba(0, 212, 255, 0.2)',
                  border: '1px solid var(--accent-cyan)',
                  color: 'var(--accent-cyan)',
                  padding: '4px 10px',
                  borderRadius: '4px',
                  fontSize: '0.65rem',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => e.target.style.background = 'rgba(0, 212, 255, 0.4)'}
                onMouseLeave={(e) => e.target.style.background = 'rgba(0, 212, 255, 0.2)'}
              >
                📥 DOWNLOAD LOG
              </button>
            </h3>

            <div style={{
              flex: 1,
              overflowY: 'auto',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              lineHeight: '1.4',
              background: '#000',
              borderRadius: 'var(--radius-md)',
              padding: '8px',
              border: '1px solid rgba(0, 255, 255, 0.2)'
            }}>
              {terminalLogs.map((log, idx) => (
                <div 
                  key={idx}
                  style={{
                    marginBottom: '3px',
                    display: 'flex',
                    gap: '6px',
                    opacity: Math.max(0.4, 1 - (idx * 0.02))
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)', minWidth: '60px' }}>
                    [{log.time}]
                  </span>
                  <span style={{ color: getLogColor(log.type) }}>
                    {log.message}
                  </span>
                </div>
              ))}
            </div>

            <div style={{
              marginTop: '8px',
              padding: '5px 8px',
              background: 'rgba(0, 255, 255, 0.05)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(0, 255, 255, 0.2)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.65rem',
              color: 'var(--accent-cyan)'
            }}>
              {`> Monitoring ${terminalLogs.length} events...`}
            </div>
          </div>
        </div>

      </div>

      {/* Unified Flight Status Band */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'linear-gradient(135deg, var(--tertiary-bg), var(--secondary-bg))',
        borderTop: '2px solid var(--accent-cyan)',
        padding: '12px 24px',
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        boxShadow: '0 -5px 25px rgba(0, 0, 0, 0.4)',
        zIndex: 1000
      }}>
        {/* Flight State */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          padding: '8px 20px',
          background: 'rgba(0, 212, 255, 0.1)',
          border: '1px solid var(--accent-cyan)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 0 15px rgba(0, 212, 255, 0.2)'
        }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%',
            background: 'var(--accent-cyan)',
            boxShadow: '0 0 10px var(--accent-cyan)',
            animation: 'pulse 2s infinite'
          }}></div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>FLIGHT STATE</div>
            <div style={{ 
              fontSize: '1.1rem', 
              fontWeight: '700', 
              color: 'var(--accent-cyan)', 
              letterSpacing: '0.5px' 
            }}>
              {safeData?.flightState || 'STANDBY'}
            </div>
          </div>
        </div>
        
        {/* Mission State */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          padding: '8px 20px',
          background: missionHealth.status === 'GOOD' ? 'rgba(76, 175, 80, 0.1)' : 
                     missionHealth.status === 'WARNING' ? 'rgba(255, 152, 0, 0.1)' : 
                     'rgba(244, 67, 54, 0.1)',
          border: `1px solid ${
            missionHealth.status === 'GOOD' ? 'var(--accent-green)' : 
            missionHealth.status === 'WARNING' ? 'var(--accent-orange)' : 
            'var(--accent-red)'
          }`,
          borderRadius: 'var(--radius-md)',
          boxShadow: `0 0 15px ${
            missionHealth.status === 'GOOD' ? 'rgba(76, 175, 80, 0.2)' : 
            missionHealth.status === 'WARNING' ? 'rgba(255, 152, 0, 0.2)' : 
            'rgba(244, 67, 54, 0.2)'
          }`
        }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%',
            background: missionHealth.status === 'GOOD' ? 'var(--accent-green)' : 
                       missionHealth.status === 'WARNING' ? 'var(--accent-orange)' : 
                       'var(--accent-red)',
            boxShadow: `0 0 10px ${
              missionHealth.status === 'GOOD' ? 'var(--accent-green)' : 
              missionHealth.status === 'WARNING' ? 'var(--accent-orange)' : 
              'var(--accent-red)'
            }`,
            animation: 'pulse 2s infinite'
          }}></div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>MISSION STATE</div>
            <div style={{ 
              fontSize: '1.1rem', 
              fontWeight: '700',
              color: missionHealth.status === 'GOOD' ? 'var(--accent-green)' : 
                    missionHealth.status === 'WARNING' ? 'var(--accent-orange)' : 
                    'var(--accent-red)',
              letterSpacing: '0.5px' 
            }}>
              {missionHealth.status}
            </div>
          </div>
        </div>
        
        {/* Parachute State */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px',
          padding: '8px 20px',
          background: parachuteDeployed ? 'rgba(76, 175, 80, 0.1)' : 'rgba(176, 190, 197, 0.1)',
          border: `2px solid ${parachuteDeployed ? 'var(--accent-green)' : 'var(--border-color)'}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: parachuteDeployed 
            ? '0 0 25px rgba(76, 175, 80, 0.5), 0 0 50px rgba(76, 175, 80, 0.3)' 
            : '0 0 15px rgba(0, 0, 0, 0.2)'
        }}>
          {/* SVG Parachute Icon */}
          <svg width="50" height="50" viewBox="0 0 100 100" style={{
            filter: parachuteDeployed 
              ? 'drop-shadow(0 0 15px rgba(76, 175, 80, 0.8))' 
              : 'drop-shadow(0 0 5px rgba(176, 190, 197, 0.3))'
          }}>
            {/* Parachute canopy */}
            <path
              d="M 50 20 Q 20 20, 20 40 Q 20 50, 30 50 L 50 80 L 70 50 Q 80 50, 80 40 Q 80 20, 50 20 Z"
              fill={parachuteDeployed ? '#4CAF50' : '#b0bec5'}
              stroke={parachuteDeployed ? '#388E3C' : '#90a4ae'}
              strokeWidth="2"
            />
            {/* Parachute lines */}
            <line x1="30" y1="50" x2="45" y2="85" 
              stroke={parachuteDeployed ? '#4CAF50' : '#b0bec5'} 
              strokeWidth="1.5" />
            <line x1="50" y1="45" x2="50" y2="85" 
              stroke={parachuteDeployed ? '#4CAF50' : '#b0bec5'} 
              strokeWidth="1.5" />
            <line x1="70" y1="50" x2="55" y2="85" 
              stroke={parachuteDeployed ? '#4CAF50' : '#b0bec5'} 
              strokeWidth="1.5" />
            {/* Payload box */}
            <rect x="45" y="85" width="10" height="8" 
              fill={parachuteDeployed ? '#FF9800' : '#78909c'}
              stroke={parachuteDeployed ? '#F57C00' : '#607d8b'}
              strokeWidth="1"
              rx="1"
            />
          </svg>
          
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%',
            background: parachuteDeployed ? 'var(--accent-green)' : 'var(--text-secondary)',
            boxShadow: `0 0 10px ${parachuteDeployed ? 'var(--accent-green)' : 'rgba(255, 255, 255, 0.1)'}`,
            animation: parachuteDeployed ? 'pulse 2s infinite' : 'none'
          }}></div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>PARACHUTE</div>
            <div style={{ 
              fontSize: '1.1rem', 
              fontWeight: '700', 
              color: parachuteDeployed ? 'var(--accent-green)' : 'var(--text-secondary)',
              letterSpacing: '0.5px',
              textShadow: parachuteDeployed ? '0 0 10px rgba(76, 175, 80, 0.8)' : 'none'
            }}>
              {parachuteDeployed ? 'DEPLOYED' : 'STANDBY'}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

// Helper component to update map view when coordinates change
const MapUpdater = ({ position }) => {
  const map = useMap();
  
  useEffect(() => {
    if (position && position.lat && position.lng) {
      map.setView([position.lat, position.lng], map.getZoom());
    }
  }, [map, position]);
  
  return null;
};

export default Dashboard;