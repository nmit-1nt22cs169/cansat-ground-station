import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const Dashboard = ({ telemetryData, telemetryHistory, isConnected }) => {

  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  const parseOptionalData = (optionalData) => {
    if (!optionalData || typeof optionalData !== 'string') return {};
    const data = {};
    const pairs = optionalData.split(',');
    pairs.forEach(pair => {
      const [key, value] = pair.split(':');
      if (key && value) {
        data[key.trim()] = parseFloat(value.trim()) || value.trim();
      }
    });
    return data;
  };

  const getMissionHealth = () => {
    if (!telemetryData) return { status: 'UNKNOWN', score: 0 };
    
    let score = 0;
    let total = 0;
    
    if (telemetryData.voltage) {
      const batteryPercentage = Math.max(0, Math.min(100, ((telemetryData.voltage - 3.0) / (4.2 - 3.0)) * 100));
      score += batteryPercentage * 0.3;
      total += 30;
    }
    
    if (telemetryData.gnss?.satellites) {
      const gpsHealth = Math.min(100, (telemetryData.gnss.satellites / 12) * 100);
      score += gpsHealth * 0.2;
      total += 20;
    }
    
    const signalStrength = telemetryData.signalStrength || 75;
    score += signalStrength * 0.25;
    total += 25;
    
    const systemHealth = telemetryData.flightState === 'DESCENT' ? 85 : 75;
    score += systemHealth * 0.25;
    total += 25;
    
    const percentage = total > 0 ? score : 75;
    let status = 'GOOD';
    if (percentage < 50) status = 'CRITICAL';
    else if (percentage < 75) status = 'WARNING';
    
    return { status, score: percentage };
  };

  const missionHealth = getMissionHealth();
  const optionalData = parseOptionalData(telemetryData?.optionalData);

  // Prepare chart data from history
  const chartData = (telemetryHistory || []).slice(-20).map((item, idx) => ({
    time: idx,
    altitude: item.altitude || 0,
    temperature: item.temperature || 0,
    pressure: item.pressure || 0,
    voltage: item.voltage || 0
  }));

  // Prepare AQI data
  const aqiData = (telemetryHistory || []).slice(-15).map((item, idx) => {
    const optional = parseOptionalData(item.optionalData);
    return {
      time: idx,
      voc: optional.VOC || optional.GAS_RESISTANCE || 0,
      humidity: optional.HUMIDITY || 0,
      aqi: Math.min(500, (optional.VOC || 0) / 10) // Simplified AQI calculation
    };
  });

  // GPS coordinates for map
  const position = [
    telemetryData?.gnss?.latitude || 28.6139,
    telemetryData?.gnss?.longitude || 77.2090
  ];

  const flightPath = (telemetryHistory || [])
    .filter(item => item.gnss?.latitude && item.gnss?.longitude)
    .map(item => [item.gnss.latitude, item.gnss.longitude]);

  return (
    <div style={{ 
      width: '100%',
      height: 'calc(100vh - 80px)',
      overflowY: 'auto',
      overflowX: 'hidden',
      background: 'var(--primary-bg)',
      padding: 'var(--gap-md)'
    }}>
      
      {/* Header */}
      <div style={{ marginBottom: 'var(--gap-lg)', textAlign: 'center' }}>
        <h2 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.8rem', 
          fontWeight: '700',
          marginBottom: 'var(--gap-md)',
          textTransform: 'uppercase',
          letterSpacing: '2px'
        }}>
          MISSION CONTROL DASHBOARD
        </h2>
      </div>

      {/* Main Dashboard Multi-Column Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '350px 1fr 300px',
        gap: 'var(--gap-lg)',
        marginBottom: 'var(--gap-xl)',
        height: 'calc(100vh - 180px)'
      }}>

        {/* Mission Status Widget */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1.1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            MISSION STATUS
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-md)' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Flight State</span>
              <span style={{ 
                color: 'var(--accent-green)', 
                fontWeight: '700',
                padding: '4px 12px',
                background: 'rgba(76, 175, 80, 0.2)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.9rem'
              }}>
                {telemetryData?.flightState || 'STANDBY'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Mission Health</span>
              <span style={{ 
                color: missionHealth.status === 'GOOD' ? 'var(--accent-green)' : 
                      missionHealth.status === 'WARNING' ? 'var(--accent-orange)' : 
                      'var(--accent-red)',
                fontWeight: '700'
              }}>
                {missionHealth.status} ({formatValue(missionHealth.score, 0)}%)
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Connection Status</span>
              <span style={{ 
                color: isConnected ? 'var(--accent-green)' : 'var(--accent-red)',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: isConnected ? 'var(--accent-green)' : 'var(--accent-red)',
                  boxShadow: `0 0 8px ${isConnected ? 'var(--accent-green)' : 'var(--accent-red)'}`
                }}></div>
                {isConnected ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Packet Count</span>
              <span style={{ color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)', fontWeight: '600' }}>
                {telemetryData?.packetCount || 0}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Mission Time</span>
              <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontWeight: '600' }}>
                {formatValue(telemetryData?.missionTime || 0, 1)}s
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats Widget */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1.1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            TELEMETRY QUICK VIEW
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 'var(--gap-md)'
          }}>
            {[
              { label: 'Altitude', value: formatValue(telemetryData?.altitude, 1), unit: 'm', color: 'var(--accent-cyan)' },
              { label: 'Temperature', value: formatValue(telemetryData?.temperature, 1), unit: '°C', color: 'var(--accent-red)' },
              { label: 'Pressure', value: formatValue(telemetryData?.pressure, 1), unit: 'hPa', color: 'var(--accent-blue)' },
              { label: 'Voltage', value: formatValue(telemetryData?.voltage, 2), unit: 'V', color: 'var(--accent-green)' }
            ].map(stat => (
              <div key={stat.label} style={{
                background: 'var(--tertiary-bg)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--gap-md)',
                textAlign: 'center',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '4px' }}>
                  {stat.label}
                </div>
                <div style={{ 
                  color: stat.color, 
                  fontSize: '1.5rem', 
                  fontWeight: '700',
                  fontFamily: 'var(--font-mono)'
                }}>
                  {stat.value} <span style={{ fontSize: '0.8rem' }}>{stat.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* GPS Map Widget */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
          minHeight: '300px'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1.1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            GPS LOCATION
          </h3>
          <div style={{ height: '250px', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <MapContainer 
              center={position} 
              zoom={13} 
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap contributors'
              />
              {flightPath.length > 1 && (
                <Polyline positions={flightPath} color="red" weight={3} opacity={0.7} />
              )}
              <Marker position={position}>
                <Popup>
                  <div>
                    <strong>CanSat Position</strong><br />
                    Lat: {formatValue(position[0], 6)}°<br />
                    Lon: {formatValue(position[1], 6)}°<br />
                    Alt: {formatValue(telemetryData?.altitude, 1)}m
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>

      </div>

      {/* Charts Row - Full Width */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 'var(--gap-lg)',
        marginBottom: 'var(--gap-xl)'
      }}>

        {/* Altitude Chart */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            ALTITUDE TREND
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="time" stroke="var(--text-secondary)" />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--tertiary-bg)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              />
              <Area type="monotone" dataKey="altitude" stroke="var(--accent-cyan)" fill="var(--accent-cyan)" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Temperature & Pressure Chart */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            ENVIRONMENTAL CONDITIONS
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="time" stroke="var(--text-secondary)" />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--tertiary-bg)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="temperature" stroke="var(--accent-red)" strokeWidth={2} name="Temp (°C)" />
              <Line type="monotone" dataKey="pressure" stroke="var(--accent-blue)" strokeWidth={2} name="Press (hPa)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* AQI Charts Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 'var(--gap-lg)',
        marginBottom: 'var(--gap-xl)'
      }}>

        {/* VOC & Humidity Chart */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            AIR QUALITY SENSORS
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={aqiData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="time" stroke="var(--text-secondary)" />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--tertiary-bg)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="voc" stroke="var(--accent-orange)" strokeWidth={2} name="VOC" />
              <Line type="monotone" dataKey="humidity" stroke="var(--accent-green)" strokeWidth={2} name="Humidity (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* AQI Index Chart */}
        <div className="widget" style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--gap-lg)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <h3 style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1rem', 
            fontWeight: '600',
            marginBottom: 'var(--gap-md)',
            textTransform: 'uppercase'
          }}>
            AIR QUALITY INDEX
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={aqiData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="time" stroke="var(--text-secondary)" />
              <YAxis stroke="var(--text-secondary)" />
              <Tooltip 
                contentStyle={{ 
                  background: 'var(--tertiary-bg)', 
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              />
              <Legend />
              <Bar dataKey="aqi" fill="var(--accent-orange)" name="AQI" />
            </BarChart>
          </ResponsiveContainer>
        </div>

      </div>

      {/* System Analysis Widget - Full Width */}
      <div className="widget" style={{
        background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--gap-lg)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        width: '100%'
      }}>
        <h3 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.1rem', 
          fontWeight: '600',
          marginBottom: 'var(--gap-md)',
          textTransform: 'uppercase'
        }}>
          SYSTEM ANALYSIS
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 'var(--gap-md)'
        }}>
          {[
            { label: 'GPS Satellites', value: telemetryData?.gnss?.satellites || 0, max: 12, color: 'var(--accent-blue)' },
            { label: 'Battery Level', value: Math.max(0, Math.min(100, ((telemetryData?.voltage || 3.7 - 3.0) / (4.2 - 3.0)) * 100)), max: 100, color: 'var(--accent-green)' },
            { label: 'Signal Strength', value: telemetryData?.signalStrength || 75, max: 100, color: 'var(--accent-cyan)' },
            { label: 'Data Rate', value: 95, max: 100, color: 'var(--accent-orange)' }
          ].map(stat => (
            <div key={stat.label} style={{
              background: 'var(--tertiary-bg)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--gap-md)',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                marginBottom: 'var(--gap-sm)'
              }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{stat.label}</span>
                <span style={{ color: stat.color, fontWeight: '600' }}>
                  {formatValue(stat.value, 0)}{stat.max === 100 ? '%' : ''}
                </span>
              </div>
              <div style={{
                width: '100%',
                height: '8px',
                background: 'var(--primary-bg)',
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${(stat.value / stat.max) * 100}%`,
                  height: '100%',
                  background: stat.color,
                  transition: 'width 0.3s ease'
                }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;