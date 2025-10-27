import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const Dashboard = ({ telemetryData, isConnected }) => {

  // Helper function to format values with fallback
  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Map backend data format to component format
  const data = telemetryData ? {
    teamId: telemetryData.TEAM_ID,
    packetCount: telemetryData.PACKET_COUNT,
    altitude: telemetryData.ALTITUDE,
    temperature: telemetryData.TEMPERATURE,
    voltage: telemetryData.VOLTAGE,
    pressure: telemetryData.PRESSURE,
    flightState: telemetryData.STATE,
    gps: {
      latitude: telemetryData.GPS_LATITUDE,
      longitude: telemetryData.GPS_LONGITUDE,
      altitude: telemetryData.GPS_ALTITUDE,
      satellites: telemetryData.GPS_SATS,
      time: telemetryData.GPS_TIME
    }
  } : telemetryData;

  // Calculate mission health status
  const getMissionHealth = () => {
    if (!data) return { status: 'UNKNOWN', score: 0 };
    
    let score = 0;
    let total = 0;
    
    // Battery health (30% weight)
    if (data.voltage) {
      const batteryPercentage = Math.max(0, Math.min(100, ((data.voltage - 3.0) / (4.2 - 3.0)) * 100));
      score += batteryPercentage * 0.3;
      total += 30;
    }
    
    // GPS health (20% weight)
    if (data.gps?.satellites) {
      const gpsHealth = Math.min(100, (data.gps.satellites / 12) * 100);
      score += gpsHealth * 0.2;
      total += 20;
    }
    
    // Signal strength (25% weight)
    if (data.optionalData?.signalStrength) {
      score += data.optionalData.signalStrength * 0.25;
      total += 25;
    }
    
    // Overall system health (25% weight)
    const systemHealth = data.flightState === 'DESCENT' ? 85 : 75;
    score += systemHealth * 0.25;
    total += 25;
    
    const percentage = total > 0 ? score : 75;
    let status = 'GOOD';
    if (percentage < 50) status = 'CRITICAL';
    else if (percentage < 75) status = 'WARNING';
    
    return { status, score: percentage };
  };

  const missionHealth = getMissionHealth();

  // Sample terminal logs
  const terminalLogs = [
    { time: '15:32:41', message: 'Telemetry data received - All systems nominal', type: 'normal' },
    { time: '15:32:40', message: `GPS lock acquired - ${data?.gps?.satellites || 0} satellites locked`, type: 'normal' },
    { time: '15:32:39', message: `Altitude: ${formatValue(data?.altitude)}m | State: ${data?.flightState || 'UNKNOWN'}`, type: 'normal' },
    { time: '15:32:38', message: `Battery voltage: ${formatValue(data?.voltage)}V | Status: ${data?.voltage > 3.3 ? 'GOOD' : 'LOW'}`, type: data?.voltage < 3.3 ? 'warning' : 'normal' },
    { time: '15:32:37', message: 'Parachute deployed successfully', type: 'normal' },
    { time: '15:32:36', message: 'Data transmission stable - Signal: 95%', type: 'normal' },
    { time: '15:32:35', message: `Flight state: ${data?.flightState || 'UNKNOWN'}`, type: 'warning' },
    { time: '15:32:34', message: 'Environmental sensors calibrated', type: 'normal' },
    { time: '15:32:33', message: 'CanSat mission proceeding nominally', type: 'normal' },
  ];

  return (
    <div style={{ 
      width: '100vw',
      height: 'calc(100vh - 80px)',
      overflowY: 'auto',
      overflowX: 'hidden',
      padding: 'var(--gap-md)',
      boxSizing: 'border-box'
    }}>
      {/* Header */}
      <div style={{ marginBottom: 'var(--gap-lg)', textAlign: 'center' }}>
        <h2 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.8rem', 
          fontWeight: '700',
          marginBottom: 'var(--gap-md)'
        }}>
          MISSION CONTROL DASHBOARD
        </h2>
      </div>

      {/* Full Width Dashboard Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        gap: 'var(--gap-md)',
        width: '100%',
        maxWidth: '1800px',
        margin: '0 auto'
      }}>

        {/* Mission Stats Widget */}
        <div className="widget dashboard-card mission-stats-widget">
          <div className="widget-header">
            <h3 className="widget-title">Mission Statistics</h3>
          </div>
          <div className="widget-content">
            <div className="stats-grid-compact">
              <div className="stat-item">
                <div className="stat-label">TEAM ID</div>
                <div className="stat-value">{data.teamId || '2024ASI-CANSAT-067'}</div>
                <div className="stat-status status-normal">NMIT SAT-M1</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">MISSION TIME</div>
                <div className="stat-value">{data.missionTime || '00:15:42'}</div>
                <div className="stat-status status-normal">T+</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">PACKET COUNT</div>
                <div className="stat-value">{data.packetCount || '1,247'}</div>
                <div className="stat-status status-normal">PACKETS</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">FLIGHT STATE</div>
                <div className="stat-value">{data.flightState || 'DESCENT'}</div>
                <div className="stat-status status-warning">ACTIVE</div>
              </div>
            </div>
          </div>
        </div>

        {/* Environmental Data Widget */}
        <div className="widget dashboard-card environmental-data-widget">
          <div className="widget-header">
            <h3 className="widget-title">Environmental Sensors</h3>
          </div>
          <div className="widget-content">
            <div className="stats-grid-compact">
              <div className="stat-item">
                <div className="stat-label">ALTITUDE</div>
                <div className="stat-value">{formatValue(data.altitude)} m</div>
                <div className="stat-status status-normal">MSL</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">PRESSURE</div>
                <div className="stat-value">{formatValue(data.pressure)} Pa</div>
                <div className="stat-status status-normal">BMP680</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">TEMPERATURE</div>
                <div className="stat-value">{formatValue(data.temperature)} °C</div>
                <div className="stat-status status-normal">AMBIENT</div>
              </div>
              <div className="stat-item">
                <div className="stat-label">VOLTAGE</div>
                <div className="stat-value">{formatValue(data.voltage)} V</div>
                <div className="stat-status status-normal">POWER</div>
              </div>
            </div>
          </div>
        </div>

        {/* GPS Map Widget */}
        <div className="widget dashboard-card gps-map-widget">
          <div className="widget-header">
            <h3 className="widget-title">GPS Tracking</h3>
          </div>
          <div className="widget-content">
            <div className="gps-info">
              <div className="gps-stats">
                <div className="gps-stat">
                  <span className="gps-label">LAT:</span>
                  <span className="gps-value">{formatValue(data.gps?.latitude, 6)}°</span>
                </div>
                <div className="gps-stat">
                  <span className="gps-label">LON:</span>
                  <span className="gps-value">{formatValue(data.gps?.longitude, 6)}°</span>
                </div>
                <div className="gps-stat">
                  <span className="gps-label">SATS:</span>
                  <span className="gps-value">{data.gps?.satellites || 0}</span>
                </div>
                <div className="gps-stat">
                  <span className="gps-label">TIME:</span>
                  <span className="gps-value">{data.gps?.time || '--:--:--'}</span>
                </div>
              </div>
              <div className="map-container">
                <MapContainer
                  center={telemetryData?.gps?.latitude && telemetryData?.gps?.longitude 
                    ? [data.gps.latitude, data.gps.longitude]
                    : [12.9716, 77.5946]} // Default to Bangalore coordinates
                  zoom={telemetryData?.gps?.latitude ? 15 : 11}
                  style={{ height: '200px', width: '100%', borderRadius: '8px' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  {telemetryData?.gps?.latitude && telemetryData?.gps?.longitude && (
                    <Marker 
                      position={[data.gps.latitude, data.gps.longitude]}
                    >
                      <Popup>
                        <div>
                          <strong>CanSat Position</strong><br />
                          Lat: {formatValue(data.gps.latitude, 6)}°<br />
                          Lon: {formatValue(data.gps.longitude, 6)}°<br />
                          Alt: {formatValue(data.gps.altitude)} m
                        </div>
                      </Popup>
                    </Marker>
                  )}
                </MapContainer>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Orientation Display Widget */}
        <div className="widget dashboard-card orientation-widget">
          <div className="widget-header">
            <h3 className="widget-title">3D Orientation</h3>
          </div>
          <div className="widget-content">
            <div className="orientation-display">
              <div className="orientation-3d">
                <div className="cansat-3d" style={{
                  transform: `rotateX(${(data.accelerometer?.pitch || 0) * 10}deg) rotateY(${(data.accelerometer?.roll || 0) * 10}deg) rotateZ(${(data.gyroSpinRate || 0) * 2}deg)`
                }}>
                  <div className="cansat-body">
                    <div className="cansat-top"></div>
                    <div className="cansat-side cansat-side-1"></div>
                    <div className="cansat-side cansat-side-2"></div>
                    <div className="cansat-side cansat-side-3"></div>
                    <div className="cansat-side cansat-side-4"></div>
                    <div className="cansat-bottom"></div>
                  </div>
                </div>
              </div>
              <div className="orientation-data">
                <div className="orientation-axis">
                  <div className="axis-label">PITCH</div>
                  <div className="axis-value">{formatValue(data.accelerometer?.pitch || (Math.atan2(parseFloat(data.accelerometerData?.split(',')[1]) || 0, parseFloat(data.accelerometerData?.split(',')[2]) || 0) * 180 / Math.PI))}°</div>
                </div>
                <div className="orientation-axis">
                  <div className="axis-label">ROLL</div>
                  <div className="axis-value">{formatValue(data.accelerometer?.roll || (Math.atan2(parseFloat(data.accelerometerData?.split(',')[0]) || 0, parseFloat(data.accelerometerData?.split(',')[2]) || 0) * 180 / Math.PI))}°</div>
                </div>
                <div className="orientation-axis">
                  <div className="axis-label">YAW RATE</div>
                  <div className="axis-value">{formatValue(data.gyroSpinRate)}°/s</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Air Quality Index (BMP680) Widget */}
        <div className="widget dashboard-card aqi-widget">
          <div className="widget-header">
            <h3 className="widget-title">Air Quality Index</h3>
          </div>
          <div className="widget-content">
            <div className="aqi-display">
              <div className="aqi-gauge">
                <div className="aqi-circle">
                  <div className="aqi-needle" style={{
                    transform: `rotate(${((data.aqi || 45) / 100) * 180 - 90}deg)`
                  }}></div>
                  <div className="aqi-value">{Math.round(data.aqi || 45)}</div>
                  <div className="aqi-label">AQI</div>
                </div>
              </div>
              <div className="aqi-breakdown">
                <div className="aqi-component">
                  <div className="component-label">PM2.5</div>
                  <div className="component-value">{formatValue(data.pm25 || 12.5)} μg/m³</div>
                  <div className="component-bar">
                    <div className="component-fill" style={{
                      width: `${Math.min(100, (data.pm25 || 12.5) / 50 * 100)}%`,
                      background: (data.pm25 || 12.5) < 15 ? 'var(--accent-green)' : (data.pm25 || 12.5) < 35 ? 'var(--accent-orange)' : 'var(--accent-red)'
                    }}></div>
                  </div>
                </div>
                <div className="aqi-component">
                  <div className="component-label">PM10</div>
                  <div className="component-value">{formatValue(data.pm10 || 18.2)} μg/m³</div>
                  <div className="component-bar">
                    <div className="component-fill" style={{
                      width: `${Math.min(100, (data.pm10 || 18.2) / 100 * 100)}%`,
                      background: (data.pm10 || 18.2) < 25 ? 'var(--accent-green)' : (data.pm10 || 18.2) < 50 ? 'var(--accent-orange)' : 'var(--accent-red)'
                    }}></div>
                  </div>
                </div>
                <div className="aqi-component">
                  <div className="component-label">VOC</div>
                  <div className="component-value">{formatValue(data.voc || 0.8)} ppm</div>
                  <div className="component-bar">
                    <div className="component-fill" style={{
                      width: `${Math.min(100, (data.voc || 0.8) / 2 * 100)}%`,
                      background: (data.voc || 0.8) < 0.5 ? 'var(--accent-green)' : (data.voc || 0.8) < 1.5 ? 'var(--accent-orange)' : 'var(--accent-red)'
                    }}></div>
                  </div>
                </div>
                <div className="aqi-status">
                  <div className="status-label">Air Quality</div>
                  <div className={`status-value ${(data.aqi || 45) < 50 ? 'good' : (data.aqi || 45) < 100 ? 'moderate' : 'poor'}`}>
                    {(data.aqi || 45) < 50 ? 'GOOD' : (data.aqi || 45) < 100 ? 'MODERATE' : 'POOR'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AQI Charts Widget - NEW */}
        <div className="widget dashboard-card aqi-charts-widget">
          <div className="widget-header">
            <h3 className="widget-title">AQI Trend Analysis</h3>
          </div>
          <div className="widget-content">
            <div className="aqi-charts">
              <div className="chart-container">
                <div className="chart-title">PM2.5 Trend</div>
                <div className="chart-mock pm25-chart">
                  <div className="chart-line pm25-line"></div>
                  <div className="chart-grid"></div>
                </div>
                <div className="chart-value">Current: {formatValue(data.pm25 || 12.5)} μg/m³</div>
              </div>
              <div className="chart-container">
                <div className="chart-title">PM10 Trend</div>
                <div className="chart-mock pm10-chart">
                  <div className="chart-line pm10-line"></div>
                  <div className="chart-grid"></div>
                </div>
                <div className="chart-value">Current: {formatValue(data.pm10 || 18.2)} μg/m³</div>
              </div>
              <div className="chart-container">
                <div className="chart-title">VOC Trend</div>
                <div className="chart-mock voc-chart">
                  <div className="chart-line voc-line"></div>
                  <div className="chart-grid"></div>
                </div>
                <div className="chart-value">Current: {formatValue(data.voc || 0.8)} ppm</div>
              </div>
            </div>
          </div>
        </div>

        {/* System Health Widget */}
        <div className="widget dashboard-card system-health-widget">
          <div className="widget-header">
            <h3 className="widget-title">System Health</h3>
          </div>
          <div className="widget-content">
            <div className="health-overview">
              <div className="health-score">
                <div className="health-circle">
                  <div className="health-percentage">{Math.round(missionHealth.score)}%</div>
                  <div className="health-label">{missionHealth.status}</div>
                </div>
              </div>
              <div className="health-details">
                <div className="health-item">
                  <div className="health-item-label">Battery Level</div>
                  <div className="health-bar">
                    <div className="health-bar-fill" style={{
                      width: `${Math.max(20, Math.min(100, ((data.voltage || 3.7) - 3.0) / (4.2 - 3.0) * 100))}%`,
                      background: ((data.voltage || 3.7) - 3.0) / (4.2 - 3.0) * 100 > 50 ? 'var(--accent-green)' : 'var(--accent-orange)'
                    }}></div>
                  </div>
                  <div className="health-item-value">{Math.round(Math.max(20, Math.min(100, ((data.voltage || 3.7) - 3.0) / (4.2 - 3.0) * 100)))}%</div>
                </div>
                <div className="health-item">
                  <div className="health-item-label">GPS Signal</div>
                  <div className="health-bar">
                    <div className="health-bar-fill" style={{
                      width: `${Math.min(100, ((data.gps?.satellites || 0) / 12) * 100)}%`,
                      background: (data.gps?.satellites || 0) > 6 ? 'var(--accent-green)' : 'var(--accent-orange)'
                    }}></div>
                  </div>
                  <div className="health-item-value">{data.gps?.satellites || 0}/12</div>
                </div>
                <div className="health-item">
                  <div className="health-item-label">Communication</div>
                  <div className="health-bar">
                    <div className="health-bar-fill" style={{
                      width: `${data.optionalData?.signalStrength || 75}%`,
                      background: (data.optionalData?.signalStrength || 75) > 50 ? 'var(--accent-green)' : 'var(--accent-orange)'
                    }}></div>
                  </div>
                  <div className="health-item-value">{data.optionalData?.signalStrength || 75}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mission Control Terminal Widget */}
        <div className="widget dashboard-card mission-terminal-widget">
          <div className="widget-header">
            <h3 className="widget-title">Mission Control</h3>
          </div>
          <div className="widget-content">
            <div className="terminal-container">
              <div className="terminal-header">
                <div className="terminal-title">NMITSAT-MK-1 Mission Log</div>
                <div className="terminal-status">ACTIVE</div>
              </div>
              <div className="terminal-body">
                {terminalLogs.map((log, index) => (
                  <div key={index} className={`terminal-line ${log.type}`}>
                    <span className="terminal-timestamp">[{log.time}]</span> {log.message}
                  </div>
                ))}
                <div className="terminal-line">
                  <span className="terminal-timestamp">[15:32:42]</span> 
                  <span className="terminal-cursor">_</span>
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
