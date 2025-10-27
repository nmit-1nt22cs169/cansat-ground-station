import React, { useEffect } from 'react';
import { useSocket } from '../contexts/SocketContext';
import TelemetryCharts from './TelemetryCharts';
import {
  LineChart,
  Line,
  ResponsiveContainer
} from 'recharts';

const TelemetryDisplay = ({ telemetryData, setTelemetryData, setIsConnected, telemetryHistory, setTelemetryHistory }) => {
  const { socket } = useSocket();

  // Generate demo data if no real data is available
  const generateDemoData = () => {
    const demoData = [];
    for (let i = 0; i < 50; i++) {
      const time = i * 0.5;
      const altitude = Math.max(0, 1000 - time * 8 + Math.sin(time * 0.1) * 20);
      demoData.push({
        timestamp: Date.now() - (50 - i) * 500,
        gps: {
          altitude: altitude,
          latitude: 40.7128 + (Math.random() - 0.5) * 0.01,
          longitude: -74.0060 + (Math.random() - 0.5) * 0.01,
          speed: Math.random() * 5
        },
        pressure: 1013.25 - altitude * 0.12 + Math.random() * 5,
        temperature: 15 - altitude * 0.0065 + Math.random() * 2,
        acceleration: {
          x: (Math.random() - 0.5) * 2,
          y: (Math.random() - 0.5) * 2,
          z: 9.81 + (Math.random() - 0.5) * 1,
          magnitude: 9.81 + Math.random() * 2
        },
        gas_sensors: {
          sensor1: 45 + Math.random() * 10,
          sensor2: 350 + Math.random() * 50
        },
        system: {
          battery_level: 70 + Math.random() * 20,
          signal_strength: 80 + Math.random() * 15
        }
      });
    }
    return demoData;
  };

  // Use demo data if no real telemetry history exists
  const effectiveHistory = telemetryHistory?.length > 0 ? telemetryHistory : generateDemoData();
  const effectiveData = telemetryData || (effectiveHistory.length > 0 ? effectiveHistory[effectiveHistory.length - 1] : null);

  useEffect(() => {
    if (!socket) return;

    socket.on('telemetry_update', (data) => {
      setTelemetryData(data);
      setTelemetryHistory(prev => {
        const newHistory = [...prev, data];
        return newHistory.slice(-50); // Keep last 50 points
      });
    });

    socket.on('status', (data) => {
      console.log('Status update:', data.message);
    });

    return () => {
      socket.off('telemetry_update');
      socket.off('status');
    };
  }, [socket, setTelemetryData, setTelemetryHistory]);

  const formatValue = (value, decimals = 2) => {
    if (typeof value === 'number') {
      return value.toFixed(decimals);
    }
    return '0.00';
  };

  const createChartData = (dataKey) => {
    return effectiveHistory.map((data, index) => ({
      x: index,
      value: data[dataKey] || (data.gps && data.gps[dataKey]) || (data.acceleration && data.acceleration[dataKey]) || 0
    }));
  };

  // Telemetry widgets matching the image layout
  const widgets = [
    {
      title: "Altitude & Pressure",
      current: formatValue(effectiveData?.gps?.altitude, 1),
      unit: "ALT 325Lm",
      pressure: formatValue(effectiveData?.pressure, 1),
      pressureUnit: "Press. 1017.7hPa",
      chart: createChartData('altitude')
    },
    {
      title: "Temperature", 
      current: formatValue(effectiveData?.temperature, 1),
      unit: "Current: 30.0°C",
      trend: "↑",
      chart: createChartData('temperature')
    },
    {
      title: "Container Vibrations",
      x: formatValue(effectiveData?.acceleration?.x, 3),
      y: formatValue(effectiveData?.acceleration?.y, 3),
      z: formatValue(effectiveData?.acceleration?.z, 3),
      chart: createChartData('acceleration')
    },
    {
      title: "Air Quality Index",
      current: "Moderate",
      pm25: "PM2.5: 6.6",
      chart: createChartData('gas_sensors')
    },
    {
      title: "System & Orientation",
      battery: formatValue(effectiveData?.system?.battery_level || 64, 0),
      signal: formatValue(effectiveData?.system?.signal_strength || 95, 0),
      pitch: "Pitch",
      roll: "Roll", 
      yaw: "Yaw"
    }
  ];

  return (
    <>
      {widgets.map((widget, index) => (
        <div key={index} className="widget">
          <div className="widget-header">
            {widget.title === "Altitude & Pressure" && "📈 "}
            {widget.title === "Temperature" && "🌡️ "}
            {widget.title === "Noise Level" && "🔊 "}
            {widget.title === "Container Vibrations" && "📱 "}
            {widget.title === "Air Quality Index" && "💨 "}
            {widget.title === "System & Orientation" && "🎯 "}
            {widget.title}
          </div>
          <div className="widget-content">
            {widget.title === "Altitude & Pressure" && (
              <div>
                <div className="telemetry-value">
                  <div className="telemetry-label">Altitude</div>
                  <div className="telemetry-number">{widget.current}<span className="telemetry-unit">m</span></div>
                </div>
                <div className="telemetry-value">
                  <div className="telemetry-label">Pressure</div>
                  <div className="telemetry-number">{widget.pressure}<span className="telemetry-unit">hPa</span></div>
                </div>
                <div className="chart-mini">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={widget.chart}>
                      <Line type="monotone" dataKey="value" stroke="#2ecc71" strokeWidth={1} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {widget.title === "Temperature" && (
              <div>
                <div className="telemetry-value">
                  <div className="telemetry-label">Current</div>
                  <div className="telemetry-number">{widget.current}<span className="telemetry-unit">°C</span></div>
                </div>
                <div style={{ fontSize: '11px', color: '#95a5a6', textAlign: 'center' }}>
                  Trend: {widget.trend}
                </div>
                <div className="chart-mini">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={widget.chart}>
                      <Line type="monotone" dataKey="value" stroke="#e74c3c" strokeWidth={1} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {widget.title === "Container Vibrations" && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', fontSize: '11px' }}>
                  <div>
                    <div className="telemetry-label">X</div>
                    <div style={{ color: '#f39c12', fontWeight: 'bold' }}>{widget.x}</div>
                  </div>
                  <div>
                    <div className="telemetry-label">Y</div>
                    <div style={{ color: '#f39c12', fontWeight: 'bold' }}>{widget.y}</div>
                  </div>
                  <div>
                    <div className="telemetry-label">Z</div>
                    <div style={{ color: '#f39c12', fontWeight: 'bold' }}>{widget.z}</div>
                  </div>
                </div>
                <div className="chart-mini">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={widget.chart}>
                      <Line type="monotone" dataKey="value" stroke="#f39c12" strokeWidth={1} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {widget.title === "Air Quality Index" && (
              <div>
                <div className="telemetry-value">
                  <div className="telemetry-label">Status</div>
                  <div style={{ color: '#f39c12', fontWeight: 'bold', fontSize: '14px' }}>{widget.current}</div>
                </div>
                <div style={{ fontSize: '11px', color: '#95a5a6', textAlign: 'center' }}>
                  {widget.pm25}
                </div>
                <div className="chart-mini">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={widget.chart}>
                      <Line type="monotone" dataKey="value" stroke="#3498db" strokeWidth={1} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {widget.title === "System & Orientation" && (
              <div>
                <div className="system-status-grid">
                  <div>
                    <div className="telemetry-label">Battery</div>
                    <div className="battery-indicator">
                      <div className="battery-fill" style={{ width: `${widget.battery}%` }}></div>
                    </div>
                    <div style={{ fontSize: '11px', color: '#2ecc71' }}>{widget.battery}%</div>
                  </div>
                  <div>
                    <div className="telemetry-label">Signal</div>
                    <div className="signal-bars">
                      {[8, 12, 16, 20, 24].map((height, i) => (
                        <div 
                          key={i} 
                          className="signal-bar" 
                          style={{ 
                            height: `${height}px`,
                            opacity: i < Math.floor(widget.signal / 20) ? 1 : 0.3
                          }}
                        ></div>
                      ))}
                    </div>
                    <div style={{ fontSize: '11px', color: '#2ecc71' }}>{widget.signal}%</div>
                  </div>
                </div>
                <div className="attitude-indicator">
                  <div style={{ 
                    width: '80px', 
                    height: '80px', 
                    background: '#3498db', 
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '24px'
                  }}>
                    🎯
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
      
      {/* Physics-Based Charts Section */}
      <div className="widget" style={{ gridColumn: '1 / -1' }}>
        <div className="widget-header">
          📊 Advanced Physics Analysis & Sensor Correlations
        </div>
        <div className="widget-content">
          <TelemetryCharts telemetryHistory={effectiveHistory} />
        </div>
      </div>
    </>
  );
};

export default TelemetryDisplay;
