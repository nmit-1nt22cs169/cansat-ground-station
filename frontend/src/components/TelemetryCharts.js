import React, { useMemo, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Area,
  AreaChart,
  BarChart,
  Bar,
  Cell,
  ComposedChart
} from 'recharts';

const TelemetryCharts = ({ telemetryHistory }) => {
  const chartsRef = useRef(null);

  const chartData = useMemo(() => {
    if (!telemetryHistory || telemetryHistory.length === 0) return [];

    return telemetryHistory.map((data, index) => {
      const prevData = index > 0 ? telemetryHistory[index - 1] : data;
      const deltaTime = data.timestamp - (prevData.timestamp || data.timestamp);
      const altitude = data.GPS_ALTITUDE ?? data.gps?.altitude ?? data.altitude ?? 0;
      const prevAltitude = prevData.GPS_ALTITUDE ?? prevData.gps?.altitude ?? prevData.altitude ?? 0;
      const deltaAltitude = altitude - prevAltitude;
      const verticalSpeed = deltaTime > 0 ? deltaAltitude / deltaTime : 0;

      return {
        time: index * 0.5, // Assuming 0.5s intervals
        timeSeconds: index * 0.5,
        altitude: altitude,
        pressure: data.PRESSURE ?? data.pressure ?? 1013.25,
        temperature: data.TEMPERATURE ?? data.temperature ?? 15,
        humidity: data.gas_sensors?.sensor1 ?? 45, // Using gas sensor as humidity proxy
        airQuality: data.gas_sensors?.sensor2 ?? 350, // Air quality index
        verticalSpeed: Math.abs(verticalSpeed) > 50 ? 0 : verticalSpeed, // Filter outliers
        accelerationMag: data.acceleration?.magnitude ?? 9.81,
        voltage: data.VOLTAGE ?? data.voltage ?? 3.7,
        // Physics calculations
        densityAltitude: 44330 * (1 - Math.pow((data.PRESSURE ?? data.pressure ?? 1013.25) / 1013.25, 0.1903)),
        temperatureLapse: 15 - altitude * 0.0065, // Standard lapse rate
      };
    });
  }, [telemetryHistory]);

  // Export all charts as CSV
  const exportAllData = () => {
    if (chartData.length === 0) {
      alert('No data to export');
      return;
    }

    // Export in CanSat competition format:
    // TEAM_ID,MISSION_TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,
    // GPS_LATITUDE,GPS_LONGITUDE,GPS_TIME,GPS_ALTITUDE,GPS_SATS,
    // ACCEL_X,ACCEL_Y,ACCEL_Z,GYRO_X,GYRO_Y,GYRO_Z,FLIGHT_STATE,OPTIONAL
    
    const headers = 'TEAM_ID,MISSION_TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMPERATURE,VOLTAGE,GPS_LATITUDE,GPS_LONGITUDE,GPS_TIME,GPS_ALTITUDE,GPS_SATS,ACCEL_X,ACCEL_Y,ACCEL_Z,GYRO_X,GYRO_Y,GYRO_Z,FLIGHT_STATE,OPTIONAL';
    
    const rows = chartData.map(row => {
      return [
        row.teamId || 'UNKNOWN',
        row.missionTime || row.time || '00:00:00',
        row.packetCount || row.index || 0,
        row.altitude || 0,
        row.pressure || 0,
        row.temperature || 0,
        row.voltage || 0,
        row.gpsLatitude || row.latitude || 0,
        row.gpsLongitude || row.longitude || 0,
        row.gpsTime || row.time || '00:00:00',
        row.gpsAltitude || row.altitude || 0,
        row.gpsSatellites || row.satellites || 0,
        row.accelX || 0,
        row.accelY || 0,
        row.accelZ || 0,
        row.gyroX || row.pitch || 0,
        row.gyroY || row.roll || 0,
        row.gyroZ || row.yaw || 0,
        row.flightState || row.state || 'UNKNOWN',
        row.optional || 'OK'
      ].join(',');
    }).join('\n');
    
    const csv = `${headers}\n${rows}`;
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cansat_telemetry_${new Date().toISOString().replace(/[:.]/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // Export charts as image
  const exportChartsAsImage = () => {
    if (!chartsRef.current) return;
    
    // Using html2canvas would be ideal here, but for now just notify user
    alert('To export charts as images, use your browser\'s screenshot functionality or install a browser extension.');
  };

  // Helper function for correlation calculation
  const calculateCorrelation = (x, y) => {
    const n = x.length;
    if (n === 0) return 0;
    
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const correlation = (n * sumXY - sumX * sumY) / 
      Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return isNaN(correlation) ? 0 : correlation;
  };

  // Correlation calculation
  const correlationMatrix = useMemo(() => {
    if (chartData.length < 2) return {};
    
    const variables = ['altitude', 'pressure', 'temperature', 'humidity', 'airQuality'];
    const correlations = {};
    
    variables.forEach(var1 => {
      correlations[var1] = {};
      variables.forEach(var2 => {
        const values1 = chartData.map(d => d[var1]);
        const values2 = chartData.map(d => d[var2]);
        correlations[var1][var2] = calculateCorrelation(values1, values2);
      });
    });
    
    return correlations;
  }, [chartData]);

  const getCorrelationColor = (value) => {
    const intensity = Math.abs(value);
    if (value > 0) {
      return `rgba(46, 204, 113, ${intensity})`; // Green for positive
    } else {
      return `rgba(231, 76, 60, ${intensity})`; // Red for negative
    }
  };

  if (chartData.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: '#888', padding: '20px' }}>
        No chart data available
      </div>
    );
  }

  return (
    <div ref={chartsRef} className="charts-grid">
      {/* Export Controls */}
      <div style={{
        gridColumn: '1 / -1',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '10px',
        marginBottom: '10px',
        padding: '10px',
        background: 'rgba(0, 0, 0, 0.3)',
        borderRadius: '8px'
      }}>
        <button
          onClick={exportAllData}
          style={{
            padding: '8px 16px',
            background: 'var(--accent-cyan)',
            color: '#000',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '12px'
          }}
        >
          📊 Export All Data (CSV)
        </button>
        <button
          onClick={exportChartsAsImage}
          style={{
            padding: '8px 16px',
            background: 'var(--accent-blue)',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '12px'
          }}
        >
          📸 Export Charts Info
        </button>
      </div>
      
      {/* 1️⃣ Altitude vs Time (Flight Profile) - Optimized size */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">📈 Altitude</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Alt (m)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="altitude" 
                stroke="#3498db" 
                strokeWidth={2.5}
                dot={false}
                name="Altitude (m)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2️⃣ Pressure vs Time - Optimized */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">🌡️ Pressure</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Press (hPa)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="pressure" 
                stroke="#e74c3c" 
                strokeWidth={2.5}
                dot={false}
                name="Pressure (hPa)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3️⃣ Temperature - Optimized */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">🌡️ Temperature</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Temp (°C)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="temperature" 
                stroke="#f39c12" 
                strokeWidth={2.5}
                dot={false}
                name="Temperature (°C)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4️⃣ Air Quality - Optimized */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">🌫️ Air Quality</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'AQI', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="airQuality" 
                stroke="#9b59b6" 
                strokeWidth={2.5}
                dot={false}
                name="Air Quality Index"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5️⃣ Vertical Speed - Optimized */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">🪂 Vertical Speed</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'V-Speed (m/s)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="verticalSpeed" 
                stroke="#2ecc71" 
                strokeWidth={2.5}
                dot={false}
                name="Vertical Speed (m/s)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6️⃣ Voltage - NEW */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">🔋 Battery Voltage</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                domain={[3.0, 4.5]}
                label={{ value: 'Voltage (V)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="voltage" 
                stroke="#f1c40f" 
                strokeWidth={2.5}
                dot={false}
                name="Voltage (V)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 7️⃣ Acceleration - Optimized */}
      <div className="widget" style={{ minHeight: '250px' }}>
        <div className="widget-header">⚡ Acceleration</div>
        <div className="widget-content" style={{ height: '220px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="timeSeconds" 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
              />
              <YAxis 
                stroke="#ccc" 
                fontSize={10}
                label={{ value: 'Accel (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '11px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Line 
                type="monotone" 
                dataKey="accelerationMag" 
                stroke="#f39c12" 
                strokeWidth={2.5}
                dot={false}
                name="Acceleration (m/s²)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 8️⃣ Flight Phase */}
      <div className="widget">
        <div className="widget-header">🚀 Flight Phase</div>
        <div className="widget-content">
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center',
            height: '100%',
            fontSize: '12px',
            color: '#2ecc71'
          }}>
            <div style={{ fontSize: '20px', marginBottom: '8px' }}>✈️</div>
            <div>Descent</div>
            <div style={{ fontSize: '10px', color: '#95a5a6' }}>
              Alt: {Math.max(...chartData.map(d => d.altitude)).toFixed(0)}m
            </div>
          </div>
        </div>
      </div>

      {/* 9️⃣ Battery Status */}
      <div className="widget">
        <div className="widget-header">🔋 Battery</div>
        <div className="widget-content">
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center',
            height: '100%'
          }}>
            <div style={{ 
              width: '40px',
              height: '20px',
              border: '2px solid #2ecc71',
              borderRadius: '3px',
              position: 'relative',
              marginBottom: '8px'
            }}>
              <div style={{
                width: '70%',
                height: '100%',
                background: '#2ecc71',
                borderRadius: '1px'
              }}></div>
              <div style={{
                position: 'absolute',
                right: '-4px',
                top: '4px',
                width: '2px',
                height: '8px',
                background: '#2ecc71',
                borderRadius: '0 2px 2px 0'
              }}></div>
            </div>
            <div style={{ fontSize: '12px', color: '#2ecc71' }}>70%</div>
            <div style={{ fontSize: '10px', color: '#95a5a6' }}>Good</div>
          </div>
        </div>
      </div>

      {/* 🔟 Signal Strength */}
      <div className="widget">
        <div className="widget-header">� Signal</div>
        <div className="widget-content">
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center',
            height: '100%'
          }}>
            <div style={{ display: 'flex', alignItems: 'end', gap: '2px', marginBottom: '8px' }}>
              {[1,2,3,4,5].map((bar, i) => (
                <div key={i} style={{
                  width: '4px',
                  height: `${8 + i * 3}px`,
                  background: i < 4 ? '#2ecc71' : '#34495e',
                  borderRadius: '1px'
                }}></div>
              ))}
            </div>
            <div style={{ fontSize: '12px', color: '#2ecc71' }}>Strong</div>
            <div style={{ fontSize: '10px', color: '#95a5a6' }}>-65 dBm</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TelemetryCharts;
