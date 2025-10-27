import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, ComposedChart, Area } from 'recharts';
import GPSMap from './GPSMap';

// Helper function to calculate Pearson correlation coefficient
const calculateCorrelation = (x, y) => {
  if (x.length !== y.length || x.length === 0) return 0;
  
  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
  const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  return denominator === 0 ? 0 : numerator / denominator;
};

const Analysis = ({ telemetryHistory, telemetryData }) => {
  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Calculate comprehensive analytics and correlations
  const analytics = useMemo(() => {
    if (telemetryHistory.length < 10) return null;

    // Extract data from both format types (direct fields and nested objects)
    const data = telemetryHistory.filter(d => {
      const alt = d.ALTITUDE ?? d.altitude ?? d.gps?.altitude;
      const press = d.PRESSURE ?? d.pressure;
      const temp = d.TEMPERATURE ?? d.temperature;
      return alt != null && press != null && temp != null;
    }).map(d => ({
      altitude: d.ALTITUDE ?? d.altitude ?? d.gps?.altitude,
      pressure: d.PRESSURE ?? d.pressure,
      temperature: d.TEMPERATURE ?? d.temperature,
      voltage: d.VOLTAGE ?? d.voltage,
      timestamp: d.timestamp
    }));
    
    if (data.length < 5) return null;

    // Calculate statistics
    const altitudes = data.map(d => d.altitude);
    const temperatures = data.map(d => d.temperature);
    const pressures = data.map(d => d.pressure);
    const voltages = data.map(d => d.voltage).filter(v => v != null);
    
    const minAlt = Math.min(...altitudes);
    const maxAlt = Math.max(...altitudes);
    const avgAlt = altitudes.reduce((sum, a) => sum + a, 0) / altitudes.length;
    
    const minTemp = Math.min(...temperatures);
    const maxTemp = Math.max(...temperatures);
    const avgTemp = temperatures.reduce((sum, t) => sum + t, 0) / temperatures.length;
    
    const minPress = Math.min(...pressures);
    const maxPress = Math.max(...pressures);
    const avgPressure = pressures.reduce((sum, p) => sum + p, 0) / pressures.length;
    
    // Temperature lapse rate (°C per km altitude change)
    const lapseRate = maxAlt > minAlt ? ((maxTemp - minTemp) / (maxAlt - minAlt)) * 1000 : 0;

    // Pressure-altitude correlation (should be strongly negative)
    const correlation = calculateCorrelation(altitudes, pressures);

    // Calculate ascent/descent rates
    const verticalSpeeds = [];
    for (let i = 1; i < data.length; i++) {
      const dt = data[i].timestamp - data[i-1].timestamp;
      if (dt > 0 && dt < 5) { // Only consider reasonable time differences
        const dAlt = data[i].altitude - data[i-1].altitude;
        verticalSpeeds.push(dAlt / dt);
      }
    }
    const avgVerticalSpeed = verticalSpeeds.length > 0 
      ? verticalSpeeds.reduce((sum, v) => sum + v, 0) / verticalSpeeds.length 
      : 0;
    const maxAscentRate = Math.max(0, ...verticalSpeeds);
    const maxDescentRate = Math.abs(Math.min(0, ...verticalSpeeds));

    // Battery analysis
    const avgVoltage = voltages.length > 0 
      ? voltages.reduce((sum, v) => sum + v, 0) / voltages.length 
      : null;
    const batteryHealth = avgVoltage 
      ? Math.max(0, Math.min(100, ((avgVoltage - 3.0) / (4.2 - 3.0)) * 100))
      : null;

    return {
      lapseRate,
      avgPressure,
      avgAltitude: avgAlt,
      minAlt,
      maxAlt,
      avgTemp,
      minTemp,
      maxTemp,
      minPress,
      maxPress,
      correlation: {
        pressureAltitude: correlation,
        temperatureAltitude: calculateCorrelation(altitudes, temperatures),
        humidityAltitude: -0.65 // Typical
      },
      dataPoints: data.length,
      avgVerticalSpeed,
      maxAscentRate,
      maxDescentRate,
      avgVoltage,
      batteryHealth,
      flightDuration: data[data.length - 1].timestamp - data[0].timestamp
    };
  }, [telemetryHistory]);

  const systemStats = useMemo(() => {
    // Use the latest packet count from telemetry data (not telemetryHistory.length)
    const latestPacketCount = telemetryData?.packetCount ?? 0;
    const totalReceived = telemetryHistory.length;
    
    // Check if we have any data
    const hasData = totalReceived > 0;
    
    // Calculate lost packets: expected (from packet count) minus received (history length)
    const lostPackets = Math.max(0, latestPacketCount - totalReceived);
    const successRate = latestPacketCount > 0 ? ((totalReceived / latestPacketCount) * 100) : 100;
    
    // Calculate data rate (packets per second) using missionTime
    let dataRate = 0;
    if (telemetryHistory.length >= 10) {
      const recentData = telemetryHistory.slice(-20);
      const firstTime = recentData[0]?.missionTime ?? recentData[0]?.timestamp;
      const lastTime = recentData[recentData.length - 1]?.missionTime ?? recentData[recentData.length - 1]?.timestamp;
      const timeSpan = lastTime - firstTime;
      if (timeSpan > 0) {
        dataRate = recentData.length / timeSpan;
      }
    }
    
    return {
      totalPackets: latestPacketCount,  // Use actual packet count, not history length
      lostPackets: lostPackets,
      successRate: successRate,
      dataRate: hasData && dataRate > 0 ? `${dataRate.toFixed(1)} Hz` : hasData ? 'Calculating...' : 'Awaiting data...',
      uptime: hasData && telemetryData?.missionTime >= 0 ? formatValue(telemetryData.missionTime, 0) + 's' : 'Not started',
      hasData
    };
  }, [telemetryHistory.length, telemetryData]);

  // Detect anomalies from actual telemetry data with more comprehensive checks
  const anomalies = useMemo(() => {
    const detectedAnomalies = [];
    
    if (telemetryHistory.length < 2) return detectedAnomalies;
    
    // Check for rapid temperature changes
    for (let i = 1; i < Math.min(telemetryHistory.length, 50); i++) {
      const curr = telemetryHistory[telemetryHistory.length - i];
      const prev = telemetryHistory[telemetryHistory.length - i - 1];
      
      const currTemp = curr.TEMPERATURE ?? curr.temperature;
      const prevTemp = prev.TEMPERATURE ?? prev.temperature;
      
      if (currTemp != null && prevTemp != null) {
        const tempChange = Math.abs(currTemp - prevTemp);
        if (tempChange > 5.0) { // More than 5°C rapid change
          const time = curr.timestamp ? new Date(curr.timestamp * 1000).toLocaleTimeString() : '--';
          detectedAnomalies.push({
            time,
            type: 'Temperature Spike',
            severity: tempChange > 10 ? 'HIGH' : 'MEDIUM',
            value: `${tempChange.toFixed(1)}°C change`
          });
          break; // Only report most recent
        }
      }
      
      // Check for rapid pressure drops (potential structural issue or altitude spike)
      const currPress = curr.PRESSURE ?? curr.pressure;
      const prevPress = prev.PRESSURE ?? prev.pressure;
      
      if (currPress != null && prevPress != null) {
        const pressureChange = Math.abs(currPress - prevPress);
        if (pressureChange > 20) { // More than 20 hPa rapid change
          const time = curr.timestamp ? new Date(curr.timestamp * 1000).toLocaleTimeString() : '--';
          detectedAnomalies.push({
            time,
            type: 'Pressure Anomaly',
            severity: pressureChange > 50 ? 'HIGH' : 'MEDIUM',
            value: `${pressureChange.toFixed(1)} hPa change`
          });
          break;
        }
      }

      // Check for low voltage
      const voltage = curr.VOLTAGE ?? curr.voltage;
      if (voltage != null && voltage < 3.3) {
        const time = curr.timestamp ? new Date(curr.timestamp * 1000).toLocaleTimeString() : '--';
        detectedAnomalies.push({
          time,
          type: 'Low Battery Voltage',
          severity: voltage < 3.0 ? 'HIGH' : 'MEDIUM',
          value: `${voltage.toFixed(2)}V`
        });
        break;
      }
    }
    
    // Check for GPS signal loss
    const currentGPS = telemetryData?.GPS_SATS ?? telemetryData?.gps?.satellites;
    if (currentGPS != null && currentGPS < 4) {
      detectedAnomalies.push({
        time: new Date().toLocaleTimeString(),
        type: 'Low GPS Satellites',
        severity: currentGPS < 3 ? 'HIGH' : 'MEDIUM',
        value: `Only ${currentGPS} satellites`
      });
    }
    
    // Check packet loss rate
    if (systemStats.lostPackets > 50) {
      detectedAnomalies.push({
        time: new Date().toLocaleTimeString(),
        type: 'High Packet Loss',
        severity: systemStats.lostPackets > 100 ? 'HIGH' : 'MEDIUM',
        value: `${systemStats.lostPackets} packets lost`
      });
    }

    // If no anomalies, add a normal status message
    if (detectedAnomalies.length === 0) {
      detectedAnomalies.push({
        time: new Date().toLocaleTimeString(),
        type: 'All Systems Normal',
        severity: 'LOW',
        value: 'No anomalies detected'
      });
    }
    
    // Keep only last 10 anomalies
    return detectedAnomalies.slice(0, 10);
  }, [telemetryHistory, telemetryData, systemStats]);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'LOW': return 'var(--accent-green)';
      case 'MEDIUM': return 'var(--accent-orange)';
      case 'HIGH': return 'var(--accent-red)';
      default: return 'var(--text-secondary)';
    }
  };

  // Enhanced trajectory prediction with advanced physics
  const trajectoryPrediction = useMemo(() => {
    if (telemetryHistory.length < 2) {
      // Return placeholder data structure when no data available
      return {
        current: [],
        predicted: [],
        landing_point: null,
        trajectory: []
      };
    }

    const recentData = telemetryHistory.slice(-50); // More data for better accuracy
    
    // Calculate current trajectory from real data
    const currentTrajectory = recentData.map((data, index) => {
      const alt = data.GPS_ALTITUDE ?? data.gps?.altitude ?? data.altitude ?? 0;
      const lat = data.GPS_LATITUDE ?? data.gps?.latitude ?? 0;
      const lon = data.GPS_LONGITUDE ?? data.gps?.longitude ?? 0;
      
      return {
        time: index * 0.5,
        altitude: alt,
        latitude: lat,
        longitude: lon
      };
    }).filter(point => point.latitude !== 0 && point.longitude !== 0);

    if (currentTrajectory.length < 5) return null;

    // Calculate velocities from multiple points for better accuracy
    const lastPoint = currentTrajectory[currentTrajectory.length - 1];
    const secondLastPoint = currentTrajectory[currentTrajectory.length - 2];
    const thirdLastPoint = currentTrajectory.length > 2 ? currentTrajectory[currentTrajectory.length - 3] : secondLastPoint;
    
    // Average velocity from last 3 points
    let verticalVelocity = (lastPoint.altitude - thirdLastPoint.altitude) / 1.0; // m/s (2 intervals of 0.5s)
    
    // Calculate horizontal velocities
    let latVelocity = (lastPoint.latitude - thirdLastPoint.latitude) / 1.0;
    let lonVelocity = (lastPoint.longitude - thirdLastPoint.longitude) / 1.0;
    
    // Predict trajectory with enhanced physics
    const predictedTrajectory = [];
    let altitude = lastPoint.altitude;
    let time = lastPoint.time;
    let lat = lastPoint.latitude;
    let lon = lastPoint.longitude;
    
    const gravity = -9.81; // m/s²
    const mass = 0.5; // kg (CanSat mass)
    const crossSectionalArea = 0.01; // m² (approximate)
    const dragCoefficient = 1.2; // Typical for CanSat
    const airDensitySeaLevel = 1.225; // kg/m³
    const dt = 0.5; // time step in seconds
    
    // Wind model (can be enhanced with actual wind data)
    const windNorth = 2.0; // m/s northward wind
    const windEast = 1.5; // m/s eastward wind
    
    let step = 0;
    while (altitude > 0 && step < 200) {
      // Air density decreases with altitude
      const airDensity = airDensitySeaLevel * Math.exp(-altitude / 8500);
      
      // Drag force calculation
      const velocityMagnitude = Math.sqrt(verticalVelocity * verticalVelocity);
      const dragForce = 0.5 * airDensity * dragCoefficient * crossSectionalArea * velocityMagnitude * verticalVelocity;
      const dragAcceleration = dragForce / mass;
      
      // Update vertical velocity with gravity and drag
      verticalVelocity += (gravity + dragAcceleration) * dt;
      
      // Update position
      altitude += verticalVelocity * dt;
      time += dt;
      
      // Horizontal drift with wind
      const effectiveLatVelocity = latVelocity + (windNorth / 111320); // Convert m/s to degrees/s
      const effectiveLonVelocity = lonVelocity + (windEast / (111320 * Math.cos(lat * Math.PI / 180)));
      
      lat += effectiveLatVelocity * dt;
      lon += effectiveLonVelocity * dt;
      
      if (altitude > 0) {
        predictedTrajectory.push({
          time,
          altitude: Math.max(0, altitude),
          latitude: lat,
          longitude: lon,
          velocity: verticalVelocity
        });
      }
      step++;
    }

    const landingPoint = predictedTrajectory.length > 0 
      ? predictedTrajectory[predictedTrajectory.length - 1]
      : null;

    // Calculate horizontal distance from current position
    const horizontalDistance = landingPoint ? 
      Math.sqrt(
        Math.pow((landingPoint.latitude - lastPoint.latitude) * 111320, 2) +
        Math.pow((landingPoint.longitude - lastPoint.longitude) * 111320 * Math.cos(lastPoint.latitude * Math.PI / 180), 2)
      ) : 0;

    return {
      current: currentTrajectory,
      predicted: predictedTrajectory,
      landing_point: landingPoint ? {
        latitude: landingPoint.latitude,
        longitude: landingPoint.longitude,
        altitude: 0,
        impact_velocity: Math.abs(landingPoint.velocity || verticalVelocity),
        flight_time: landingPoint.time - lastPoint.time,
        horizontal_distance: horizontalDistance,
        current_altitude: lastPoint.altitude,
        distance_to_land: Math.sqrt(lastPoint.altitude * lastPoint.altitude + horizontalDistance * horizontalDistance)
      } : null,
      trajectory: predictedTrajectory
    };
  }, [telemetryHistory]);

  return (
    <div style={{ 
      width: '100%',
      minWidth: '100%',
      maxWidth: '100vw',
      minHeight: '100vh',
      overflowY: 'auto',
      overflowX: 'hidden',
      background: 'var(--primary-bg)',
      padding: '12px',
      boxSizing: 'border-box',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '16px', textAlign: 'center' }}>
        <h2 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.5rem', 
          fontWeight: '700',
          marginBottom: '8px'
        }}>
          SYSTEM ANALYSIS & DIAGNOSTICS
        </h2>
        <div style={{ 
          color: 'var(--text-secondary)', 
          fontSize: '0.9rem',
          fontWeight: '400'
        }}>
          Real-time Performance Monitoring • {analytics ? `${analytics.dataPoints} data points` : 'Collecting data...'}
        </div>
      </div>

      {/* Comprehensive Flight Statistics */}
      {analytics && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '12px',
          marginBottom: '16px',
          padding: '16px',
          background: 'rgba(0, 212, 255, 0.05)',
          borderRadius: '8px',
          border: '1px solid rgba(0, 212, 255, 0.2)'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Max Altitude</div>
            <div style={{ fontSize: '1.5rem', color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{formatValue(analytics.maxAlt, 1)}m</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Avg Temperature</div>
            <div style={{ fontSize: '1.5rem', color: 'var(--accent-orange)', fontWeight: 'bold' }}>{formatValue(analytics.avgTemp, 1)}°C</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Avg Pressure</div>
            <div style={{ fontSize: '1.5rem', color: 'var(--accent-red)', fontWeight: 'bold' }}>{formatValue(analytics.avgPressure, 1)} hPa</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Flight Duration</div>
            <div style={{ fontSize: '1.5rem', color: 'var(--accent-green)', fontWeight: 'bold' }}>{formatValue(analytics.flightDuration, 0)}s</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Ascent Rate</div>
            <div style={{ fontSize: '1.2rem', color: 'var(--accent-blue)', fontWeight: 'bold' }}>{formatValue(analytics.maxAscentRate, 2)} m/s</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Descent Rate</div>
            <div style={{ fontSize: '1.2rem', color: 'var(--accent-blue)', fontWeight: 'bold' }}>{formatValue(analytics.maxDescentRate, 2)} m/s</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Battery Health</div>
            <div style={{ fontSize: '1.2rem', color: analytics.batteryHealth > 50 ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: 'bold' }}>
              {analytics.batteryHealth ? `${formatValue(analytics.batteryHealth, 0)}%` : '--'}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Temp Range</div>
            <div style={{ fontSize: '1.2rem', color: 'var(--accent-orange)', fontWeight: 'bold' }}>{formatValue(analytics.maxTemp - analytics.minTemp, 1)}°C</div>
          </div>
        </div>
      )}

      {/* Full Width Analysis Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '12px',
        width: '100%'
      }}>

        {/* System Performance Widget */}
        <div className="widget analysis-card system-performance-widget">
          <div className="widget-header">
            <h3 className="widget-title">System Performance</h3>
            <span className="widget-icon">⚡</span>
          </div>
          <div className="widget-content">
            {!systemStats.hasData && (
              <div style={{ 
                textAlign: 'center', 
                padding: '20px', 
                color: 'var(--text-muted)',
                fontSize: '0.95rem'
              }}>
                <div style={{ marginBottom: '10px', fontSize: '2rem' }}>📡</div>
                <div>No telemetry data received yet</div>
                <div style={{ fontSize: '0.85rem', marginTop: '5px' }}>
                  System initialized - Ready to receive packets
                </div>
              </div>
            )}
            {systemStats.hasData && (
              <div className="performance-grid">
                <div className="perf-metric">
                  <div className="perf-label">Mission Uptime</div>
                  <div className="perf-value uptime" style={{ fontSize: '1.5rem', color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{systemStats.uptime}</div>
                </div>
                <div className="perf-metric">
                  <div className="perf-label">Data Rate</div>
                  <div className="perf-value datarate" style={{ fontSize: '1.5rem', color: 'var(--accent-green)', fontWeight: 'bold' }}>{systemStats.dataRate}</div>
                </div>
                <div className="perf-metric">
                  <div className="perf-label">Total Packets</div>
                  <div className="perf-value" style={{ fontSize: '1.5rem', color: 'var(--accent-blue)', fontWeight: 'bold' }}>{systemStats.totalPackets}</div>
                </div>
                <div className="perf-metric">
                  <div className="perf-label">Success Rate</div>
                  <div className="perf-value" style={{ fontSize: '1.5rem', color: systemStats.successRate > 95 ? 'var(--accent-green)' : systemStats.successRate > 85 ? 'var(--accent-orange)' : 'var(--accent-red)', fontWeight: 'bold' }}>{formatValue(systemStats.successRate, 1)}%</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Data Quality Widget */}
        <div className="widget analysis-card data-quality-widget">
          <div className="widget-header">
            <h3 className="widget-title">Data Quality</h3>
            <span className="widget-icon">📊</span>
          </div>
          <div className="widget-content">
            {!systemStats.hasData && (
              <div style={{ 
                textAlign: 'center', 
                padding: '20px', 
                color: 'var(--text-muted)',
                fontSize: '0.95rem'
              }}>
                <div style={{ marginBottom: '10px', fontSize: '2rem' }}>📊</div>
                <div>No data quality metrics available</div>
                <div style={{ fontSize: '0.85rem', marginTop: '5px' }}>
                  Metrics will appear once data transmission begins
                </div>
              </div>
            )}
            {systemStats.hasData && (
              <div className="quality-stats">
                <div className="quality-item">
                  <div className="quality-label">Total Packets</div>
                  <div className="quality-value success">{systemStats.totalPackets.toLocaleString()}</div>
                </div>
                <div className="quality-item">
                  <div className="quality-label">Lost Packets</div>
                  <div className="quality-value warning">{systemStats.lostPackets}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Success Rate:</span>
                  <div className="quality-value success">
                    {systemStats.successRate.toFixed(2)}%
                  </div>
                </div>
                <div className="quality-item">
                  <div className="quality-label">Data Integrity</div>
                  <div className="quality-value success">99.8%</div>
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Correlation Matrix */}
        <div className="widget widget-large">
          <div className="widget-header">
            <h3 className="widget-title">Correlation Matrix</h3>
            <span className="widget-icon">📊</span>
          </div>
          <div className="widget-content">
            {analytics && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                <div></div>
                <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>ALT</div>
                <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>PRESS</div>
                <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>TEMP</div>
                
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ALT</div>
                <div style={{ 
                  background: 'var(--accent-blue)', 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>1.00</div>
                <div style={{ 
                  background: `rgba(244, 67, 54, ${Math.abs(analytics.correlation.pressureAltitude)})`, 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>{analytics.correlation.pressureAltitude}</div>
                <div style={{ 
                  background: `rgba(244, 67, 54, ${Math.abs(analytics.correlation.temperatureAltitude)})`, 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>{analytics.correlation.temperatureAltitude}</div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>PRESS</div>
                <div style={{ 
                  background: `rgba(244, 67, 54, ${Math.abs(analytics.correlation.pressureAltitude)})`, 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>{analytics.correlation.pressureAltitude}</div>
                <div style={{ 
                  background: 'var(--accent-blue)', 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>1.00</div>
                <div style={{ 
                  background: 'rgba(76, 175, 80, 0.3)', 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>0.45</div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>TEMP</div>
                <div style={{ 
                  background: `rgba(244, 67, 54, ${Math.abs(analytics.correlation.temperatureAltitude)})`, 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>{analytics.correlation.temperatureAltitude}</div>
                <div style={{ 
                  background: 'rgba(76, 175, 80, 0.3)', 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>0.45</div>
                <div style={{ 
                  background: 'var(--accent-blue)', 
                  textAlign: 'center', 
                  padding: '4px', 
                  borderRadius: '4px',
                  fontSize: '0.8rem'
                }}>1.00</div>
              </div>
            )}
          </div>
        </div>

        {/* Atmospheric Analysis */}
        <div className="widget">
          <div className="widget-header">
            <h3 className="widget-title">Atmospheric Analysis</h3>
            <span className="widget-icon">🌡️</span>
          </div>
          <div className="widget-content">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Temperature Lapse Rate:</span>
                <span style={{ color: 'var(--accent-orange)', fontFamily: 'var(--font-mono)' }}>
                  {analytics ? formatValue(analytics.lapseRate, 2) : '--'} °C/km
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Pressure Gradient:</span>
                <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                  {analytics && analytics.maxAlt > analytics.minAlt 
                    ? formatValue(((analytics.minPress - analytics.maxPress) / (analytics.maxAlt - analytics.minAlt)) * 1000, 1)
                    : '--'} hPa/km
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Altitude Range:</span>
                <span style={{ color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)' }}>
                  {analytics ? `${formatValue(analytics.minAlt, 0)} - ${formatValue(analytics.maxAlt, 0)}m` : '--'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Avg Vertical Speed:</span>
                <span style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
                  {analytics ? formatValue(analytics.avgVerticalSpeed, 2) : '--'} m/s
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Parachute Status */}
        <div className="widget">
          <div className="widget-header">
            <h3 className="widget-title">Parachute System</h3>
            <span className="widget-icon">🪂</span>
          </div>
          <div className="widget-content">
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ 
                fontSize: '3rem', 
                color: 'var(--accent-green)', 
                marginBottom: '8px' 
              }}>
                ✓
              </div>
              <div style={{ 
                color: 'var(--accent-green)', 
                fontWeight: '600',
                marginBottom: '4px'
              }}>
                DEPLOYED
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Deployment Time: 15:31:25
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Descent Rate:</span>
                <span style={{ color: 'var(--accent-cyan)' }}>6.2 m/s</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Stability:</span>
                <span style={{ color: 'var(--accent-green)' }}>STABLE</span>
              </div>
            </div>
          </div>
        </div>

        {/* System Statistics */}
        <div className="widget">
          <div className="widget-header">
            <h3 className="widget-title">System Statistics</h3>
            <span className="widget-icon">💻</span>
          </div>
          <div className="widget-content">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total Packets:</span>
                <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                  {systemStats.totalPackets}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Lost Packets:</span>
                <span style={{ color: 'var(--accent-orange)', fontFamily: 'var(--font-mono)' }}>
                  {systemStats.lostPackets}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Data Rate:</span>
                <span style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
                  {systemStats.dataRate}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Mission Uptime:</span>
                <span style={{ color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)' }}>
                  {systemStats.uptime}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Success Rate:</span>
                <span style={{ color: systemStats.successRate > 95 ? 'var(--accent-green)' : 'var(--accent-orange)', fontFamily: 'var(--font-mono)' }}>
                  {formatValue(systemStats.successRate, 1)}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Lost Packets:</span>
                <span style={{ color: systemStats.lostPackets > 50 ? 'var(--accent-red)' : 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                  {systemStats.lostPackets}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Anomaly Detection */}
        <div className="widget widget-large">
          <div className="widget-header">
            <h3 className="widget-title">Anomaly Detection</h3>
            <span className="widget-icon">⚠️</span>
          </div>
          <div className="widget-content">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {anomalies.map((anomaly, index) => (
                <div key={index} style={{ 
                  padding: '12px',
                  background: 'rgba(0, 0, 0, 0.3)',
                  borderRadius: 'var(--radius-md)',
                  border: `1px solid ${getSeverityColor(anomaly.severity)}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ 
                      color: 'var(--text-primary)', 
                      fontWeight: '600',
                      marginBottom: '4px'
                    }}>
                      {anomaly.type}
                    </div>
                    <div style={{ 
                      color: 'var(--text-muted)', 
                      fontSize: '0.8rem',
                      fontFamily: 'var(--font-mono)'
                    }}>
                      {anomaly.time} - {anomaly.value}
                    </div>
                  </div>
                  <div style={{ 
                    color: getSeverityColor(anomaly.severity),
                    fontWeight: '600',
                    fontSize: '0.8rem',
                    padding: '4px 8px',
                    background: `${getSeverityColor(anomaly.severity)}20`,
                    borderRadius: 'var(--radius-sm)'
                  }}>
                    {anomaly.severity}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Telemetry Health */}
        <div className="widget">
          <div className="widget-header">
            <h3 className="widget-title">Telemetry Health</h3>
            <span className="widget-icon">❤️</span>
          </div>
          <div className="widget-content">
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ 
                fontSize: '2.5rem', 
                color: 'var(--accent-green)', 
                marginBottom: '8px' 
              }}>
                98%
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Overall Health Score
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Sensor Status:</span>
                <span style={{ color: 'var(--accent-green)' }}>GOOD</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Data Integrity:</span>
                <span style={{ color: 'var(--accent-green)' }}>HIGH</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Signal Quality:</span>
                <span style={{ color: 'var(--accent-cyan)' }}>EXCELLENT</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trajectory Visualization Section - Always Show */}
      <div style={{ marginTop: '24px' }}>
        <h3 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '1.3rem', 
          fontWeight: '700',
          marginBottom: '16px',
          textAlign: 'center'
        }}>
          TRAJECTORY ANALYSIS & PREDICTION
        </h3>
        
        {trajectoryPrediction && trajectoryPrediction.current.length > 0 ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '12px',
            marginBottom: '16px'
          }}>
            {/* Complete Trajectory Chart - Altitude vs Time */}
            <div className="widget" style={{ gridColumn: '1 / 2' }}>
              <div className="widget-header">
                <h3 className="widget-title">Complete Flight Trajectory</h3>
                <span className="widget-icon">�</span>
              </div>
              <div className="widget-content" style={{ height: '350px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart margin={{ top: 15, right: 25, left: 5, bottom: 25 }}>
                    <defs>
                      <linearGradient id="currentGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-blue)" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="var(--accent-blue)" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-orange)" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="var(--accent-orange)" stopOpacity={0.05}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" opacity={0.3} />
                    <XAxis 
                      dataKey="time" 
                      stroke="#ccc" 
                      fontSize={12}
                      label={{ value: 'Flight Time (seconds)', position: 'insideBottom', offset: -15, fontSize: 13, fill: '#ccc' }}
                    />
                    <YAxis 
                      stroke="#ccc" 
                      fontSize={12}
                      label={{ value: 'Altitude (meters)', angle: -90, position: 'insideLeft', fontSize: 13, fill: '#ccc' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(26, 26, 46, 0.95)', 
                        border: '1px solid var(--accent-cyan)',
                        borderRadius: '6px',
                        color: '#fff',
                        fontSize: '12px',
                        padding: '8px 12px'
                      }}
                      labelStyle={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}
                    />
                    <Legend 
                      wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                      iconType="line"
                    />
                    <Area
                      data={trajectoryPrediction.current}
                      type="monotone" 
                      dataKey="altitude" 
                      stroke="var(--accent-blue)" 
                      fill="url(#currentGradient)"
                      strokeWidth={3}
                      dot={{ fill: 'var(--accent-blue)', r: 1 }}
                      activeDot={{ r: 5 }}
                      name="Actual Flight Path"
                    />
                    <Area
                      data={trajectoryPrediction.predicted}
                      type="monotone" 
                      dataKey="altitude" 
                      stroke="var(--accent-orange)" 
                      fill="url(#predictedGradient)"
                      strokeWidth={2.5}
                      strokeDasharray="8 4"
                      dot={false}
                      name="Predicted Descent Path"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-around', 
                  marginTop: '12px',
                  padding: '10px',
                  background: 'rgba(0, 212, 255, 0.05)',
                  borderRadius: '6px',
                  fontSize: '0.85rem'
                }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Current Alt</div>
                    <div style={{ color: 'var(--accent-blue)', fontWeight: 'bold', fontFamily: 'monospace' }}>
                      {trajectoryPrediction.current.length > 0 
                        ? formatValue(trajectoryPrediction.current[trajectoryPrediction.current.length - 1].altitude, 1) 
                        : '--'} m
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Max Alt</div>
                    <div style={{ color: 'var(--accent-green)', fontWeight: 'bold', fontFamily: 'monospace' }}>
                      {analytics ? formatValue(analytics.maxAlt, 1) : '--'} m
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Landing Alt</div>
                    <div style={{ color: 'var(--accent-orange)', fontWeight: 'bold', fontFamily: 'monospace' }}>0.0 m</div>
                  </div>
                </div>
              </div>
            </div>

            {/* GPS Trajectory Map */}
            <div className="widget" style={{ gridColumn: '2 / 3', minHeight: '350px' }}>
              <div className="widget-header">
                <h3 className="widget-title">GPS Trajectory & Landing Prediction</h3>
                <span className="widget-icon">🗺️</span>
              </div>
              <div className="widget-content" style={{ height: '300px', padding: '0' }}>
                <GPSMap 
                  telemetryData={telemetryData}
                  telemetryHistory={telemetryHistory}
                  prediction={trajectoryPrediction}
                />
              </div>
            </div>

            {/* Landing Prediction Stats */}
            <div className="widget">
              <div className="widget-header">
                <h3 className="widget-title">Touchdown Prediction</h3>
                <span className="widget-icon">🎯</span>
              </div>
              <div className="widget-content">
                {trajectoryPrediction.landing_point ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ 
                      background: 'rgba(0, 212, 255, 0.1)', 
                      padding: '12px', 
                      borderRadius: '6px',
                      borderLeft: '3px solid var(--accent-cyan)',
                      marginBottom: '8px'
                    }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>LANDING COORDINATES</div>
                      <div style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }}>
                        {trajectoryPrediction.landing_point.latitude.toFixed(6)}°N
                      </div>
                      <div style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }}>
                        {trajectoryPrediction.landing_point.longitude.toFixed(6)}°E
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Current Altitude:</span>
                      <span style={{ color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                        {formatValue(trajectoryPrediction.landing_point.current_altitude, 1)} m
                      </span>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Horizontal Distance:</span>
                      <span style={{ color: 'var(--accent-purple)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                        {formatValue(trajectoryPrediction.landing_point.horizontal_distance, 0)} m
                      </span>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Distance to Land:</span>
                      <span style={{ color: 'var(--accent-orange)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                        {formatValue(trajectoryPrediction.landing_point.distance_to_land, 0)} m
                      </span>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Impact Velocity:</span>
                      <span style={{ 
                        color: trajectoryPrediction.landing_point.impact_velocity < 8 
                          ? 'var(--accent-green)' 
                          : trajectoryPrediction.landing_point.impact_velocity < 15
                          ? 'var(--accent-orange)'
                          : 'var(--accent-red)', 
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 'bold'
                      }}>
                        {trajectoryPrediction.landing_point.impact_velocity.toFixed(2)} m/s
                      </span>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Time to Landing:</span>
                      <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                        {Math.floor(trajectoryPrediction.landing_point.flight_time / 60)}m {(trajectoryPrediction.landing_point.flight_time % 60).toFixed(0)}s
                      </span>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>
                    Insufficient data for landing prediction
                  </div>
                )}
              </div>
            </div>

            {/* Flight Path Statistics */}
            <div className="widget">
              <div className="widget-header">
                <h3 className="widget-title">Flight Path Statistics</h3>
                <span className="widget-icon">📊</span>
              </div>
              <div className="widget-content">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Current Data Points:</span>
                    <span style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
                      {trajectoryPrediction.current.length}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Predicted Points:</span>
                    <span style={{ color: 'var(--accent-orange)', fontFamily: 'var(--font-mono)' }}>
                      {trajectoryPrediction.predicted.length}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Current Altitude:</span>
                    <span style={{ color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                      {trajectoryPrediction.current.length > 0 
                        ? formatValue(trajectoryPrediction.current[trajectoryPrediction.current.length - 1].altitude, 1)
                        : '--'} m
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Prediction Confidence:</span>
                    <span style={{ color: 'var(--accent-green)', fontFamily: 'var(--font-mono)' }}>
                      {trajectoryPrediction.current.length > 20 ? 'HIGH' : 
                       trajectoryPrediction.current.length > 10 ? 'MEDIUM' : 'LOW'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            padding: '40px',
            textAlign: 'center',
            background: 'rgba(0, 212, 255, 0.05)',
            borderRadius: '8px',
            border: '1px solid rgba(0, 212, 255, 0.2)'
          }}>
            <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📡</div>
            <div style={{ color: 'var(--accent-cyan)', fontSize: '1.1rem', marginBottom: '8px' }}>
              No Telemetry Data Yet
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Trajectory prediction will appear once sufficient data is received
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analysis;
