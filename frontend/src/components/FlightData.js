import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';

const FlightData = ({ telemetryHistory, telemetryData }) => {
  const formatValue = (value, decimals = 1) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Prepare data for charts
  const chartData = telemetryHistory.map((data, index) => ({
    time: index,
    altitude: data.altitude,
    pressure: data.pressure,
    temperature: data.temperature,
    humidity: data.humidity,
    verticalSpeed: data.verticalSpeed
  }));

  const pressureAltitudeData = telemetryHistory.map(data => ({
    altitude: data.altitude,
    pressure: data.pressure
  }));

  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'var(--secondary-bg)',
          border: '1px solid var(--accent-blue)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--gap-md)',
          color: 'var(--text-primary)'
        }}>
          <p style={{ color: 'var(--accent-cyan)' }}>{`Time: ${label}s`}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }}>
              {`${entry.name}: ${formatValue(entry.value, 2)}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flight-data-page" style={{ padding: 'var(--gap-lg)', width: '100vw', minHeight: 'calc(100vh - 120px)', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: 'var(--gap-xl)' }}>
        <h2 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.8rem', 
          fontWeight: '700',
          textAlign: 'center',
          marginBottom: 'var(--gap-lg)'
        }}>
          FLIGHT DATA & ANALYSIS
        </h2>
        
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: 'var(--gap-lg)',
          marginBottom: 'var(--gap-xl)'
        }}>
          <button style={{
            padding: 'var(--gap-sm) var(--gap-md)',
            background: 'var(--accent-blue)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
            fontWeight: '600'
          }}>
            EXPORT DATA
          </button>
          <button style={{
            padding: 'var(--gap-sm) var(--gap-md)',
            background: 'var(--accent-green)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
            fontWeight: '600'
          }}>
          ZOOM RESET
          </button>
          <button style={{
            padding: 'var(--gap-sm) var(--gap-md)',
            background: 'var(--accent-orange)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
            fontWeight: '600'
          }}>
            REAL-TIME VIEW
          </button>
        </div>
      </div>

      <div className="flight-data-grid">
        {/* Left Column - Telemetry Charts */}
        <div className="flight-data-column">
          {/* Altitude vs Time */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Altitude vs Time</h3>
              <span className="widget-icon">📈</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip content={customTooltip} />
                  <Line 
                    type="monotone" 
                    dataKey="altitude" 
                    stroke="var(--accent-cyan)" 
                    strokeWidth={2}
                    dot={false}
                    name="Altitude (m)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pressure vs Time */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Pressure vs Time</h3>
              <span className="widget-icon">📊</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip content={customTooltip} />
                  <Line 
                    type="monotone" 
                    dataKey="pressure" 
                    stroke="var(--accent-green)" 
                    strokeWidth={2}
                    dot={false}
                    name="Pressure (hPa)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Vertical Speed vs Time */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Vertical Speed vs Time</h3>
              <span className="widget-icon">⬇️</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="time" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip content={customTooltip} />
                  <Line 
                    type="monotone" 
                    dataKey="verticalSpeed" 
                    stroke="var(--accent-red)" 
                    strokeWidth={2}
                    dot={false}
                    name="Vertical Speed (m/s)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Middle Column - Environmental Data */}
        <div className="flight-data-column">
          {/* Temperature vs Altitude */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Temperature vs Altitude</h3>
              <span className="widget-icon">🌡️</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <ScatterChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="altitude" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Altitude (m)"
                  />
                  <YAxis 
                    dataKey="temperature"
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Temperature (°C)"
                  />
                  <Tooltip content={customTooltip} />
                  <Scatter 
                    dataKey="temperature" 
                    fill="var(--accent-orange)"
                    name="Temperature (°C)"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Humidity vs Altitude */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Humidity vs Altitude</h3>
              <span className="widget-icon">💧</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <ScatterChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="altitude" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Altitude (m)"
                  />
                  <YAxis 
                    dataKey="humidity"
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Humidity (%)"
                  />
                  <Tooltip content={customTooltip} />
                  <Scatter 
                    dataKey="humidity" 
                    fill="var(--accent-blue)"
                    name="Humidity (%)"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pressure vs Altitude Correlation */}
          <div className="widget chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Pressure vs Altitude</h3>
              <span className="widget-icon">📉</span>
            </div>
            <div className="widget-content">
              <ResponsiveContainer width="100%" height={250}>
                <ScatterChart data={pressureAltitudeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis 
                    dataKey="altitude" 
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Altitude (m)"
                  />
                  <YAxis 
                    dataKey="pressure"
                    stroke="var(--text-secondary)"
                    style={{ fontSize: '12px' }}
                    name="Pressure (hPa)"
                  />
                  <Tooltip content={customTooltip} />
                  <Scatter 
                    dataKey="pressure" 
                    fill="var(--accent-cyan)"
                    name="Pressure (hPa)"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column - Data Analysis */}
        <div className="flight-data-column">
          {/* Data Summary Stats */}
          <div className="widget">
            <div className="widget-header">
              <h3 className="widget-title">Mission Statistics</h3>
              <span className="widget-icon">📋</span>
            </div>
            <div className="widget-content">
              <div className="stats-grid">
                <div className="stat-item">
                  <div className="stat-label">DATA POINTS</div>
                  <div className="stat-value">{telemetryHistory.length}</div>
                  <div className="stat-status">COLLECTED</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">MAX ALTITUDE</div>
                  <div className="stat-value">{formatValue(Math.max(...telemetryHistory.map(d => d.altitude || 0)))}</div>
                  <div className="stat-status">METERS</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">MIN PRESSURE</div>
                  <div className="stat-value">{formatValue(Math.min(...telemetryHistory.map(d => d.pressure || 1013)))}</div>
                  <div className="stat-status">hPa</div>
                </div>
                <div className="stat-item">
                  <div className="stat-label">AVG TEMP</div>
                  <div className="stat-value">{formatValue(telemetryHistory.reduce((sum, d) => sum + (d.temperature || 0), 0) / Math.max(telemetryHistory.length, 1))}</div>
                  <div className="stat-status">°C</div>
                </div>
              </div>
            </div>
          </div>

          {/* Flight Phase Analysis */}
          <div className="widget">
            <div className="widget-header">
              <h3 className="widget-title">Flight Phase Analysis</h3>
              <span className="widget-icon">🚀</span>
            </div>
            <div className="widget-content">
              <div className="trajectory-status">
                <div className="status-item">
                  <span className="status-label">Current Phase:</span>
                  <span className="status-value">{telemetryData?.flightState || 'DESCENT'}</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Descent Rate:</span>
                  <span className="status-value">{formatValue(telemetryData?.verticalSpeed)} m/s</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Flight Duration:</span>
                  <span className="status-value">{Math.floor(telemetryHistory.length / 10)} min</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Data Rate:</span>
                  <span className="status-value">10 Hz</span>
                </div>
              </div>
            </div>
          </div>

          {/* Environmental Conditions */}
          <div className="widget">
            <div className="widget-header">
              <h3 className="widget-title">Environmental Analysis</h3>
              <span className="widget-icon">🌍</span>
            </div>
            <div className="widget-content">
              <div className="trajectory-status">
                <div className="status-item">
                  <span className="status-label">Surface Temp:</span>
                  <span className="status-value">{formatValue(telemetryHistory[0]?.temperature || 20)}°C</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Current Temp:</span>
                  <span className="status-value">{formatValue(telemetryData?.temperature)}°C</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Temp Drop:</span>
                  <span className="status-value">{formatValue((telemetryHistory[0]?.temperature || 20) - (telemetryData?.temperature || 0))}°C</span>
                </div>
                <div className="status-item">
                  <span className="status-label">Humidity Level:</span>
                  <span className="status-value">{formatValue(telemetryData?.humidity)}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlightData;
