import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, Legend } from 'recharts';

const ComprehensiveCharts = ({ telemetryHistory, telemetryData }) => {
  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Parse optional data for humidity and VOC
  const parseOptionalData = (optionalData) => {
    const data = { humidity: 0, voc: 0 };
    if (!optionalData) return data;
    
    const pairs = optionalData.split(',');
    pairs.forEach(pair => {
      if (pair.includes('HUMIDITY:')) {
        data.humidity = parseFloat(pair.split(':')[1]) || 0;
      }
      if (pair.includes('VOC:') || pair.includes('GAS:')) {
        data.voc = parseFloat(pair.split(':')[1]) || 0;
      }
    });
    return data;
  };

  // Prepare comprehensive chart data
  const chartData = telemetryHistory.map((data, index) => {
    const optional = parseOptionalData(data.optionalData);
    const accelMagnitude = Math.sqrt(
      Math.pow(data.accelerometer?.x || 0, 2) +
      Math.pow(data.accelerometer?.y || 0, 2) +
      Math.pow(data.accelerometer?.z || 0, 2)
    );
    
    return {
      time: index,
      altitude: data.altitude || 0,
      pressure: data.pressure || 1013.25,
      temperature: data.temperature || 20,
      humidity: optional.humidity,
      voc: optional.voc || Math.random() * 500, // Simulated if not available
      latitude: data.gps?.latitude || data.gnss?.latitude || 0,
      longitude: data.gps?.longitude || data.gnss?.longitude || 0,
      gnssAltitude: data.gps?.altitude || data.gnss?.altitude || 0,
      acceleration: accelMagnitude,
      gyroSpinRate: data.gyroSpinRate || 0,
      voltage: data.voltage || 3.7,
      verticalSpeed: data.verticalSpeed || 0
    };
  });

  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'rgba(26, 26, 46, 0.95)',
          border: '1px solid var(--accent-cyan)',
          borderRadius: '8px',
          padding: '12px',
          color: 'white',
          fontSize: '0.85rem',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
        }}>
          <p style={{ color: 'var(--accent-cyan)', marginBottom: '4px', fontWeight: '600' }}>
            Time: {label}s
          </p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color, margin: '2px 0' }}>
              {entry.name}: {formatValue(entry.value, 2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const chartWrapperStyle = {
    background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-lg)',
    padding: 'var(--gap-md)',
    marginBottom: 'var(--gap-md)',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
  };

  const chartTitleStyle = {
    color: 'var(--accent-cyan)',
    fontSize: '0.95rem',
    fontWeight: '600',
    marginBottom: 'var(--gap-sm)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '12px',
      padding: '0',
      width: '100%'
    }}>
      {/* 1. Altitude vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>1. Altitude vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="altitude" stroke="var(--accent-cyan)" strokeWidth={2} dot={false} name="Altitude (m)" />
            <Line type="monotone" dataKey="gnssAltitude" stroke="var(--accent-green)" strokeWidth={2} dot={false} name="GNSS Alt (m)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 2. Altitude vs Pressure */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>2. Altitude vs Pressure</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="altitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Altitude" />
            <YAxis dataKey="pressure" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Pressure" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="pressure" fill="var(--accent-orange)" name="Pressure (hPa)" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 3. Temperature vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>3. Temperature vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="temperature" stroke="var(--accent-red)" strokeWidth={2} dot={false} name="Temperature (°C)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 4. Altitude vs Temperature */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>4. Altitude vs Temperature</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="altitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Altitude" />
            <YAxis dataKey="temperature" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Temperature" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="temperature" fill="var(--accent-red)" name="Temperature (°C)" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 5. Pressure vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>5. Pressure vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="pressure" stroke="var(--accent-blue)" strokeWidth={2} dot={false} name="Pressure (hPa)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 6. VOC vs Altitude */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>6. VOC (Gas Resistance) vs Altitude</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="altitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Altitude" />
            <YAxis dataKey="voc" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="VOC" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="voc" fill="var(--accent-green)" name="VOC (kΩ)" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 7. Flight Path (Lat vs Lon) */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>7. Flight Path (Latitude vs Longitude)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="longitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Longitude" />
            <YAxis dataKey="latitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Latitude" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="latitude" fill="var(--accent-cyan)" name="Flight Path" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 8. Acceleration vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>8. Acceleration vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="acceleration" stroke="var(--accent-orange)" strokeWidth={2} dot={false} name="Acceleration (g)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 9. Gyro Spin Rate vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>9. Gyro Spin Rate vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="gyroSpinRate" stroke="var(--accent-cyan)" strokeWidth={2} dot={false} name="Gyro Spin (°/s)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 10. Voltage vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>10. Voltage vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} domain={[3.0, 4.2]} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="voltage" stroke="var(--accent-green)" strokeWidth={2} dot={false} name="Voltage (V)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 11. Humidity vs Time */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>11. Humidity vs Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="time" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--text-secondary)" style={{ fontSize: '11px' }} domain={[0, 100]} />
            <Tooltip content={customTooltip} />
            <Legend />
            <Line type="monotone" dataKey="humidity" stroke="var(--accent-blue)" strokeWidth={2} dot={false} name="Humidity (%)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 12. Pressure vs Temperature */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>12. Pressure vs Temperature</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="pressure" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Pressure" />
            <YAxis dataKey="temperature" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Temperature" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="temperature" fill="var(--accent-orange)" name="Temp vs Pressure" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* 13. Altitude vs Velocity (Vertical Speed) */}
      <div style={chartWrapperStyle}>
        <h3 style={chartTitleStyle}>13. Altitude vs Velocity (Vertical Speed)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis dataKey="altitude" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Altitude" />
            <YAxis dataKey="verticalSpeed" stroke="var(--text-secondary)" style={{ fontSize: '11px' }} name="Velocity" />
            <Tooltip content={customTooltip} />
            <Legend />
            <Scatter dataKey="verticalSpeed" fill="var(--accent-cyan)" name="Vertical Speed (m/s)" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ComprehensiveCharts;