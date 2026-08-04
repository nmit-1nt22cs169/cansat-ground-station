import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../contexts/SocketContext';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import html2canvas from 'html2canvas';

const FlightData = ({ telemetryHistory, telemetryData }) => {
  const cansatRef = useRef(null);
  const [rawPackets, setRawPackets] = useState([]);
  const [enlargedChart, setEnlargedChart] = useState(null);
  const chartRefs = useRef({});
  const [validDataCount, setValidDataCount] = useState(0);
  const [errorDataCount, setErrorDataCount] = useState(0);
  const { showBatteryOnConnect } = useSocket();

  // Validate and clean telemetry data
  const validateAndCleanData = (data) => {
    if (!data || !Array.isArray(data)) {
      console.warn('Invalid data format received');
      return [];
    }

    const cleanedData = [];
    let validCount = 0;
    let errorCount = 0;

    data.forEach((packet, index) => {
      try {
        // Check if packet has minimum required fields
        if (!packet || typeof packet !== 'object') {
          console.log(`Packet ${index + 1}: Invalid packet structure - skipped`, 'warn');
          errorCount++;
          return;
        }

        // Validate critical fields - accept 0 as valid value
        const hasValidTime = typeof packet.missionTime === 'number' && !isNaN(packet.missionTime) && packet.missionTime >= 0;
        const hasValidPacketCount = typeof packet.packetCount === 'number' && !isNaN(packet.packetCount) && packet.packetCount >= 0;

        if (!hasValidTime && !hasValidPacketCount) {
          console.log(`Packet ${packet.packetCount || index + 1}: Missing critical fields (time/packet count) - skipped`, 'warn');
          errorCount++;
          return;
        }

        // Clean the packet data
        const cleanedPacket = {
          teamId: '2024-ASI-CANSAT-067',
          missionTime: typeof packet.missionTime === 'number' ? packet.missionTime : 0,
          packetCount: typeof packet.packetCount === 'number' ? packet.packetCount : 0,
          altitude: isNaN(packet.altitude) ? 0 : packet.altitude,
          pressure: isNaN(packet.pressure) ? 0 : packet.pressure,
          temperature: isNaN(packet.temperature) ? 0 : packet.temperature,
          voltage: isNaN(packet.voltage) ? 0 : packet.voltage,
          state: packet.state || packet.flightState || 'PREFLIGHT',
          flightState: packet.flightState || packet.state || 'PREFLIGHT',
          missionState: packet.missionState || packet.flightState || packet.state || 'PREFLIGHT',
          parachuteState: packet.parachuteState || packet.parachute?.state || 'NOT_DEPLOYED',
          gyroSpinRate: isNaN(packet.gyroSpinRate) ? 0 : packet.gyroSpinRate,
          velocity: isNaN(packet.velocity) ? 0 : packet.velocity,
          optionalData: packet.optionalData || packet.optional || '',
          gps: {
            latitude: isNaN(packet.gps?.latitude) ? 0 : packet.gps.latitude,
            longitude: isNaN(packet.gps?.longitude) ? 0 : packet.gps.longitude,
            altitude: isNaN(packet.gps?.altitude) ? 0 : packet.gps.altitude,
            satellites: isNaN(packet.gps?.satellites) ? 0 : packet.gps.satellites,
            time: packet.gps?.time || 0
          },
          accelerometer: {
            x: isNaN(packet.accelerometer?.x) ? 0 : packet.accelerometer.x,
            y: isNaN(packet.accelerometer?.y) ? 0 : packet.accelerometer.y,
            z: isNaN(packet.accelerometer?.z) ? 0 : packet.accelerometer.z
          },
          gyroscope: {
            x: isNaN(packet.gyroscope?.x) ? 0 : packet.gyroscope.x,
            y: isNaN(packet.gyroscope?.y) ? 0 : packet.gyroscope.y,
            z: isNaN(packet.gyroscope?.z) ? 0 : packet.gyroscope.z
          }
        };

        cleanedData.push(cleanedPacket);
        validCount++;

        if (validCount === 1) {
          console.log(`First valid packet - missionTime: ${cleanedPacket.missionTime}s, packetCount: ${cleanedPacket.packetCount}`, 'info');
        }

        if (validCount % 10 === 0) {
          console.log(`Processed ${validCount} valid packets, latest time: ${cleanedPacket.missionTime}s`, 'info');
        }

      } catch (error) {
        console.log(`Packet ${index + 1}: Error processing - ${error.message} - skipped`, 'error');
        errorCount++;
      }
    });

    setValidDataCount(validCount);
    setErrorDataCount(errorCount);
    
    if (validCount > 0) {
      console.log(`Data validation complete: ${validCount} valid, ${errorCount} errors/skipped`, 'success');
    }

    return cleanedData;
  };

  // Clean telemetry data on every update
  const cleanedTelemetryHistory = React.useMemo(() => {
    const cleaned = validateAndCleanData(telemetryHistory);
    if (cleaned.length > 0 && cleaned.length % 50 === 0) {
      console.log(`📊 Cleaned data sample (last 3):`, cleaned.slice(-3).map(d => ({
        time: d.missionTime,
        packet: d.packetCount,
        alt: d.altitude
      })));
    }
    return cleaned;
  }, [telemetryHistory]);

  const formatValue = (value, decimals = 1) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Custom Tooltip to show packet number
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          background: '#1a1a2e',
          border: '1px solid #00d4ff',
          borderRadius: '4px',
          padding: '8px',
          fontSize: '11px'
        }}>
          <p style={{ margin: '2px 0', color: '#00d4ff', fontWeight: 'bold' }}>
            Packet #{data.packetCount || 'N/A'}
          </p>
          <p style={{ margin: '2px 0', color: '#fff' }}>
            Time: {data.missionTime || label}
          </p>
          {payload.map((entry, index) => (
            <p key={index} style={{ margin: '2px 0', color: entry.color }}>
              {entry.name}: {formatValue(entry.value, 2)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };
  
  // Function to export telemetry data in CanSat Competition Format
  const exportToExcel = (data) => {
    if (!data || data.length === 0) {
      console.warn('No data available to export');
      alert('No data available to export');
      return;
    }
    
    try {
      const workbook = XLSX.utils.book_new();
      
      // CanSat Competition Format: TEAM_ID,TIME_STAMPING,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,GNSS_LATITUDE,GNSS_LONGITUDE,GNSS_TIME,GNSS_ALTITUDE,GNSS_SATS,ACCELEROMETER_DATA,GYRO_SPIN_RATE,FLIGHT_SOFTWARE_STATE,MISSION_STATE,PARACHUTE_STATE,OPTIONAL_DATA
      const cansatData = data.map(item => {
        // Calculate accelerometer magnitude
        const accelMag = Math.sqrt(
          Math.pow(item.accelerometer?.x || 0, 2) + 
          Math.pow(item.accelerometer?.y || 0, 2) + 
          Math.pow(item.accelerometer?.z || 0, 2)
        ).toFixed(3);
        
        return {
          'TEAM_ID': '2024-ASI-CANSAT-067',
          'TIME_STAMPING': item.missionTime || 0,
          'PACKET_COUNT': item.packetCount || 0,
          'ALTITUDE': formatValue(item.altitude || 0, 2),
          'PRESSURE': formatValue(item.pressure || 0, 2),
          'TEMP': formatValue(item.temperature || 0, 2),
          'VOLTAGE': formatValue(item.voltage || 0, 2),
          'GNSS_LATITUDE': formatValue(item.gps?.latitude || 0, 6),
          'GNSS_LONGITUDE': formatValue(item.gps?.longitude || 0, 6),
          'GNSS_TIME': item.gps?.time || 0,
          'GNSS_ALTITUDE': formatValue(item.gps?.altitude || 0, 2),
          'GNSS_SATS': item.gps?.satellites || 0,
          'ACCELEROMETER_DATA': `X:${formatValue(item.accelerometer?.x || 0, 3)} Y:${formatValue(item.accelerometer?.y || 0, 3)} Z:${formatValue(item.accelerometer?.z || 0, 3)} |Mag|:${accelMag}`,
          'GYRO_SPIN_RATE': formatValue(item.gyroSpinRate || 0, 3),
          'FLIGHT_SOFTWARE_STATE': item.flightState || item.state || 'STANDBY',
          'MISSION_STATE': item.missionState || item.flightState || item.state || 'STANDBY',
          'PARACHUTE_STATE': item.parachuteState || item.parachute?.state || 'NOT_DEPLOYED',
          'OPTIONAL_DATA': item.optionalData || item.optional || ''
        };
      });
      
      // Sheet 1: CanSat Competition Format
      const wsCanSat = XLSX.utils.json_to_sheet(cansatData);
      XLSX.utils.book_append_sheet(workbook, wsCanSat, 'CanSat Telemetry');
      
      // Sheet 2: Statistics
      const stats = [{
        'Total Packets': data.length,
        'Max Altitude (m)': Math.max(...data.map(d => d.altitude || 0)).toFixed(2),
        'Min Temperature (°C)': Math.min(...data.map(d => d.temperature || 0)).toFixed(2),
        'Max Temperature (°C)': Math.max(...data.map(d => d.temperature || 0)).toFixed(2),
        'Average Voltage (V)': (data.reduce((sum, d) => sum + (d.voltage || 0), 0) / data.length).toFixed(2),
        'Average Pressure (hPa)': (data.reduce((sum, d) => sum + (d.pressure || 0), 0) / data.length).toFixed(2),
        'GPS Fixes': data.filter(d => (d.gps?.satellites || d.gnss?.satellites || 0) > 0).length
      }];
      
      const wsStats = XLSX.utils.json_to_sheet(stats);
      XLSX.utils.book_append_sheet(workbook, wsStats, 'Statistics');
      
      // Generate and download
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const fileData = new Blob([excelBuffer], { type: 'application/octet-stream' });
      
      const date = new Date();
      const dateStr = date.toISOString().split('T')[0];
      const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-');
      
      saveAs(fileData, `CanSat_Telemetry_${dateStr}_${timeStr}.xlsx`);
      console.log(`✓ Exported ${data.length} packets in CanSat competition format`);
      alert(`✓ Successfully exported ${data.length} telemetry packets!`);
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Error exporting data. See console for details.');
    }
  };

  // Function to export chart as image
  const exportChartImage = async (chartName) => {
    try {
      const chartElement = chartRefs.current[chartName];
      if (!chartElement) {
        alert('Chart not found');
        return;
      }
      
      // Capture the entire chart container with better quality
      const canvas = await html2canvas(chartElement, {
        backgroundColor: '#0a0a1a',
        scale: 2, // Higher resolution
        logging: false,
        useCORS: true,
        allowTaint: true
      });
      
      canvas.toBlob((blob) => {
        const date = new Date();
        const dateStr = date.toISOString().split('T')[0];
        const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-');
        saveAs(blob, `${chartName}_${dateStr}_${timeStr}.png`);
      });
    } catch (error) {
      console.error('Error exporting chart:', error);
      alert('Error exporting chart image');
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '--:--:--';
    const date = new Date(timestamp * 1000);
    return date.toTimeString().split(' ')[0];
  };

  const formatGNSSTime = (gnssTime) => {
    if (!gnssTime) return '--:--:--';
    const hours = Math.floor(gnssTime / 3600);
    const minutes = Math.floor((gnssTime % 3600) / 60);
    const seconds = Math.floor(gnssTime % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatCoordinate = (coord, decimals = 6) => {
    if (coord === null || coord === undefined || !coord) return '--°';
    return `${formatValue(coord, decimals)}°`;
  };

  // Update 3D CanSat orientation
  useEffect(() => {
    if (cansatRef.current && telemetryData?.orientation) {
      const { pitch = 0, roll = 0, yaw = 0 } = telemetryData.orientation;
      cansatRef.current.style.transform = `rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
    }
  }, [telemetryData?.orientation]);

  // Render enlarged chart based on selected chart ID
  const renderEnlargedChart = () => {
    console.log(`Opening enlarged view for chart: ${enlargedChart}`, 'info');

    if (!cleanedTelemetryHistory || cleanedTelemetryHistory.length === 0) {
      console.log('No data available for enlarged chart view', 'warn');
      return (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100%',
          color: '#ff9800',
          fontSize: '1.2rem'
        }}>
          ⚠️ No data available to display
        </div>
      );
    }

    const chartConfig = {
      'altitude-time': {
        title: 'Altitude vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Altitude (m)',
        lines: [{ key: 'altitude', name: 'Altitude', color: '#00d4ff' }]
      },
      'flight-state': {
        title: 'Flight Software State vs Time',
        data: cleanedTelemetryHistory.map(d => ({
          ...d,
          stateNumeric: ['PREFLIGHT', 'LAUNCH', 'ASCENT', 'DESCENT', 'LANDING', 'LANDED'].indexOf(d.state || 'PREFLIGHT')
        })),
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Flight State',
        lines: [{ key: 'stateNumeric', name: 'State', color: '#8bc34a', type: 'stepAfter' }]
      },
      'gnss-trajectory': {
        title: 'GNSS Trajectory (Latitude vs Longitude)',
        data: cleanedTelemetryHistory,
        xKey: 'gps.longitude',
        xLabel: 'Longitude (°)',
        yLabel: 'Latitude (°)',
        lines: [{ key: 'gps.latitude', name: 'Trajectory', color: '#f44336', dot: true }]
      },
      'gnss-altitude': {
        title: 'GNSS Altitude vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'GNSS Altitude (m)',
        lines: [{ key: 'gps.altitude', name: 'GNSS Altitude', color: '#e91e63' }]
      },
      'gnss-satellites': {
        title: 'GNSS Satellites vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Satellites',
        lines: [{ key: 'gps.satellites', name: 'Satellites', color: '#ffc107' }]
      },
      'landing-prediction': {
        title: 'Predicted vs Actual Landing Point',
        data: cleanedTelemetryHistory,
        xKey: 'gps.longitude',
        xLabel: 'Longitude (°)',
        yLabel: 'Latitude (°)',
        lines: [{ key: 'gps.latitude', name: 'Landing Path', color: '#e91e63', dot: true }]
      },
      'accel-x': {
        title: 'Accelerometer X vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Accel X (m/s²)',
        lines: [{ key: 'accelerometer.x', name: 'Accel X', color: '#ff4444' }]
      },
      'accel-y': {
        title: 'Accelerometer Y vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Accel Y (m/s²)',
        lines: [{ key: 'accelerometer.y', name: 'Accel Y', color: '#44ff44' }]
      },
      'accel-z': {
        title: 'Accelerometer Z vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Accel Z (m/s²)',
        lines: [{ key: 'accelerometer.z', name: 'Accel Z', color: '#4444ff' }]
      },
      'accel-magnitude': {
        title: 'Acceleration Magnitude vs Time',
        data: cleanedTelemetryHistory.map(d => ({
          ...d,
          accelMagnitude: Math.sqrt(
            Math.pow(d.accelerometer?.x || 0, 2) + 
            Math.pow(d.accelerometer?.y || 0, 2) + 
            Math.pow(d.accelerometer?.z || 0, 2)
          )
        })),
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: '|Accel| (m/s²)',
        lines: [{ key: 'accelMagnitude', name: 'Accel Magnitude', color: '#ff6b6b' }]
      },
      'packet-count': {
        title: 'Packet Count vs Time',
        data: cleanedTelemetryHistory,
        xKey: 'missionTime',
        xLabel: 'Time (s)',
        yLabel: 'Packet Count',
        lines: [{ key: 'packetCount', name: 'Packets', color: '#03a9f4' }]
      },
      'altitude-accel': {
        title: 'Altitude vs Acceleration Magnitude',
        data: cleanedTelemetryHistory.map(d => ({
          ...d,
          accelMagnitude: Math.sqrt(
            Math.pow(d.accelerometer?.x || 0, 2) + 
            Math.pow(d.accelerometer?.y || 0, 2) + 
            Math.pow(d.accelerometer?.z || 0, 2)
          )
        })),
        xKey: 'altitude',
        xLabel: 'Altitude (m)',
        yLabel: '|Accel| (m/s²)',
        lines: [{ key: 'accelMagnitude', name: 'Accel Magnitude', color: '#ff5722' }]
      }
    };

    const config = chartConfig[enlargedChart];
    if (!config) {
      console.log(`Chart configuration not found for: ${enlargedChart}`, 'error');
      return (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100%',
          color: '#ff4444',
          fontSize: '1.2rem',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <div>❌ Chart not found: {enlargedChart}</div>
          <div style={{ fontSize: '0.9rem', color: '#999' }}>
            Available charts: altitude-time, pressure-altitude, temperature-altitude, etc.
          </div>
        </div>
      );
    }

    console.log(`Rendering ${config.title} with ${config.data.length} data points`, 'info');

    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={config.data} margin={{ top: 20, right: 40, left: 60, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis 
            dataKey={config.xKey} 
            stroke="#999" 
            tick={{ fontSize: 14, fill: '#ccc' }}
            label={{ value: config.xLabel, position: 'insideBottom', offset: -10, style: { fontSize: 16, fill: '#00d4ff' } }}
          />
          <YAxis 
            stroke="#999" 
            tick={{ fontSize: 14, fill: '#ccc' }}
            label={{ value: config.yLabel, angle: -90, position: 'insideLeft', style: { fontSize: 16, fill: '#00d4ff' } }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            wrapperStyle={{ fontSize: '14px', paddingTop: '10px' }}
            iconType="line"
          />
          {config.lines.map((line, idx) => (
            <Line 
              key={idx}
              type={line.type || 'monotone'}
              dataKey={line.key}
              stroke={line.color}
              strokeWidth={3}
              dot={line.dot ? { r: 4 } : false}
              name={line.name}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  };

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
          marginBottom: '12px',
          textTransform: 'uppercase',
          letterSpacing: '2px'
        }}>
          Flight Data & Comprehensive Analysis
        </h2>
        
        <div style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '0.9rem', 
          fontWeight: '600',
          marginBottom: '8px'
        }}>
          Team ID: 2024-ASI-CANSAT-067
        </div>
        
        <div style={{ 
          color: '#4caf50', 
          fontSize: '0.8rem', 
          marginBottom: '8px'
        }}>
          ✓ Valid Packets: {validDataCount} | ✗ Errors: {errorDataCount} | Total: {telemetryHistory?.length || 0}
        </div>

        {/* Display current timestamp and mission time */}
        {telemetryData && (
          <div style={{ 
            color: '#64b5f6', 
            fontSize: '0.75rem', 
            marginBottom: '12px',
            fontFamily: 'monospace'
          }}>
            🕐 Mission Time: {formatValue(telemetryData.missionTime, 1)}s | 
            📅 IST: {telemetryData.timestampIST || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
          </div>
        )}
        
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '16px'
        }}>
          <button onClick={() => exportToExcel(cleanedTelemetryHistory)} style={{
            padding: '10px 20px',
            background: 'linear-gradient(135deg, var(--accent-blue), #0056b3)',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'var(--font-primary)',
            fontWeight: '600',
            fontSize: '0.85rem',
            boxShadow: '0 4px 12px rgba(0, 120, 255, 0.3)',
            transition: 'all 0.3s ease'
          }}>
            📊 EXPORT DATA
          </button>
        </div>
      </div>

      {/* Top Section: Expanded Telemetry Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: '10px',
        marginBottom: '16px',
        width: '100%'
      }}>
        
        {/* Altitude Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Altitude
          </div>
          <div style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.altitude, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>meters</div>
        </div>

        {/* Temperature Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Temperature
          </div>
          <div style={{ 
            color: 'var(--accent-red)', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.temperature, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>°C</div>
        </div>

        {/* Pressure Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Pressure
          </div>
          <div style={{ 
            color: 'var(--accent-blue)', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.pressure, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>hPa</div>
        </div>

        {/* Voltage Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Voltage
          </div>
          <div style={{ 
            color: 'var(--accent-green)', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {(() => {
              // Show 58V when Connect is clicked, otherwise 0
              const displayedVoltage = showBatteryOnConnect ? 58 : 0;
              return formatValue(displayedVoltage, 2);
            })()}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>V</div>
        </div>

        {/* Sensor Altitude Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Sensor Alt
          </div>
          <div style={{ 
            color: '#00d4ff', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.altitude, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>m</div>
        </div>

        {/* GNSS Altitude Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            GNSS Alt
          </div>
          <div style={{ 
            color: '#e91e63', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.gps?.altitude, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>m</div>
        </div>

        {/* Gyro Spin Rate Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Gyro Spin
          </div>
          <div style={{ 
            color: 'var(--accent-cyan)', 
            fontSize: '1.6rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {formatValue(telemetryData?.gyroSpinRate || 0, 1)}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>°/s</div>
        </div>

        {/* Flight State Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Flight State
          </div>
          <div style={{ 
            color: telemetryData?.flightState === 'LANDED' ? '#4caf50' : 
                   telemetryData?.flightState === 'DESCENT' ? '#ff9800' : 
                   telemetryData?.flightState === 'ASCENT' ? '#00d4ff' : '#ffeb3b',
            fontSize: '1.2rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {telemetryData?.flightState || telemetryData?.state || 'STANDBY'}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>status</div>
        </div>

        {/* Parachute State Widget */}
        <div style={{
          background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '10px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.65rem', marginBottom: '6px', textTransform: 'uppercase' }}>
            Parachute
          </div>
          <div style={{ 
            color: telemetryData?.parachuteState === 'DEPLOYED' ? '#4caf50' : '#ff4444',
            fontSize: '1.2rem', 
            fontWeight: '700',
            fontFamily: 'var(--font-mono)',
            marginBottom: '2px'
          }}>
            {telemetryData?.parachuteState || telemetryData?.parachute?.state || 'NOT_DEPLOYED'}
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>
            {telemetryData?.parachuteState === 'DEPLOYED' ? '🪂 Active' : '⏳ Standby'}
          </div>
        </div>
      </div>

      {/* Orientation Data Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 'var(--gap-md)',
        marginBottom: 'var(--gap-xl)',
        width: '100%'
      }}>
        {['PITCH', 'ROLL', 'YAW'].map((label) => (
          <div key={label} style={{
            background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--gap-md)',
            textAlign: 'center',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
          }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '8px', textTransform: 'uppercase' }}>
              {label}
            </div>
            <div style={{ 
              color: 'var(--accent-cyan)', 
              fontSize: '2rem', 
              fontWeight: '700',
              fontFamily: 'var(--font-mono)'
            }}>
              {formatValue(telemetryData?.orientation?.[label.toLowerCase()] || 0, 1)}°
            </div>
          </div>
        ))}
      </div>

      {/* Real-time Telemetry Charts - 3 Column Layout */}
      <div style={{
        width: '100%',
        marginTop: '20px'
      }}>
        <h3 style={{
          color: 'var(--accent-cyan)',
          fontSize: '1.2rem',
          fontWeight: '700',
          marginBottom: '12px',
          textAlign: 'center',
          textTransform: 'uppercase',
          letterSpacing: '2px'
        }}>
          Comprehensive Telemetry Analysis - 12 Charts
          <span style={{ fontSize: '0.8rem', marginLeft: '10px', color: cleanedTelemetryHistory?.length > 0 ? '#4caf50' : '#ff9800' }}>
            ({cleanedTelemetryHistory?.length || 0} valid data points)
          </span>
        </h3>

        {cleanedTelemetryHistory?.length === 0 && (
          <div style={{
            background: 'rgba(255, 152, 0, 0.1)',
            border: '1px solid #ff9800',
            borderRadius: '8px',
            padding: '20px',
            textAlign: 'center',
            marginBottom: '20px',
            color: '#ff9800'
          }}>
            ⚠️ No telemetry data received yet. Make sure the backend is running and sending data.
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
          
          {/* Chart 1: Altitude vs Time */}
          <div 
            ref={(el) => chartRefs.current['altitude-time'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('altitude')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#00d4ff', margin: 0, fontSize: '0.9rem' }}>Altitude vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('altitude-time'); }}
                style={{
                  background: '#00d4ff',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis 
                  dataKey="missionTime" 
                  stroke="#666" 
                  tick={{ fontSize: 9 }} 
                  label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }}
                  domain={['dataMin', 'dataMax']}
                  type="number"
                />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Altitude (m)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="altitude" stroke="#00d4ff" strokeWidth={2} dot={false} name="Altitude" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 6: Flight Software State vs Time */}
          <div 
            ref={(el) => chartRefs.current['flight-state-time'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('flight-state-time')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#8bc34a', margin: 0, fontSize: '0.9rem' }}>Flight Software State vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('flight-state-time'); }}
                style={{
                  background: '#8bc34a',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={telemetryHistory.map(d => ({
                ...d,
                stateNumeric: ['PREFLIGHT', 'LAUNCH', 'ASCENT', 'DESCENT', 'LANDING', 'LANDED'].indexOf(d.state || 'PREFLIGHT')
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'State', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="stepAfter" dataKey="stateNumeric" stroke="#8bc34a" strokeWidth={2} dot={false} name="Flight State" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 7: GNSS Trajectory (Latitude vs Longitude) */}
          <div 
            ref={(el) => chartRefs.current['gnss-trajectory'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('gnss-trajectory')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#f44336', margin: 0, fontSize: '0.9rem' }}>GNSS Trajectory (Lat vs Lon)</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('gnss-trajectory'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="gps.longitude" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'GNSS Longitude (°)', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'GNSS Latitude (°)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="gps.latitude" stroke="#f44336" strokeWidth={2} dot={true} dotSize={3} name="Flight Path" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 8: GNSS Altitude vs Time */}
          <div 
            ref={(el) => chartRefs.current['gnss-altitude'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('gnss-altitude')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#e91e63', margin: 0, fontSize: '0.9rem' }}>GNSS Altitude vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('gnss-altitude'); }}
                style={{
                  background: '#e91e63',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'GNSS Altitude (m)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="gps.altitude" stroke="#e91e63" strokeWidth={2} dot={false} name="GNSS Altitude" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 9: GNSS Satellites vs Time */}
          <div 
            ref={(el) => chartRefs.current['gnss-satellites'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('gnss-satellites')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#ffc107', margin: 0, fontSize: '0.9rem' }}>GNSS Satellites vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('gnss-satellites'); }}
                style={{
                  background: '#f44336',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Satellites', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="gps.satellites" stroke="#ffc107" strokeWidth={2} dot={false} name="Satellite Count" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 11: Predicted vs Actual Landing Point */}
          <div 
            ref={(el) => chartRefs.current['landing-prediction'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('landing-prediction')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#e91e63', margin: 0, fontSize: '0.9rem' }}>Predicted vs Actual Landing Point</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('landing-prediction'); }}
                style={{
                  background: '#ffc107',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="gps.longitude" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Longitude (°)', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Latitude (°)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="gps.latitude" stroke="#e91e63" strokeWidth={2} dot={{r: 3}} name="Actual Path" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 12: Accelerometer X vs Time */}
          <div 
            ref={(el) => chartRefs.current['accel-x'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('accel-x')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#ff4444', margin: 0, fontSize: '0.9rem' }}>Accelerometer X vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('accel-x'); }}
                style={{
                  background: '#4caf50',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Accel X (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accelerometer.x" stroke="#ff4444" strokeWidth={2} dot={false} name="Accel X" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 13: Accelerometer Y vs Time */}
          <div 
            ref={(el) => chartRefs.current['accel-y'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('accel-y')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#44ff44', margin: 0, fontSize: '0.9rem' }}>Accelerometer Y vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('accel-y'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Accel Y (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accelerometer.y" stroke="#44ff44" strokeWidth={2} dot={false} name="Accel Y" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 14: Accelerometer Z vs Time */}
          <div 
            ref={(el) => chartRefs.current['accel-z'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('accel-z')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#4444ff', margin: 0, fontSize: '0.9rem' }}>Accelerometer Z vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('accel-z'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Accel Z (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accelerometer.z" stroke="#4444ff" strokeWidth={2} dot={false} name="Accel Z" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 15: Acceleration Magnitude vs Time */}
          <div 
            ref={(el) => chartRefs.current['accel-magnitude'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('accel-magnitude')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#ff6b6b', margin: 0, fontSize: '0.9rem' }}>Acceleration Magnitude vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('accel-magnitude'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={telemetryHistory.map(d => ({
                ...d,
                accelMagnitude: Math.sqrt(
                  Math.pow(d.accelerometer?.x || 0, 2) + 
                  Math.pow(d.accelerometer?.y || 0, 2) + 
                  Math.pow(d.accelerometer?.z || 0, 2)
                )
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: '|Accel| (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accelMagnitude" stroke="#ff6b6b" strokeWidth={2} dot={false} name="Accel Magnitude" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 17: Packet Count vs Time */}
          <div 
            ref={(el) => chartRefs.current['packet-count'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('packet-count')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#03a9f4', margin: 0, fontSize: '0.9rem' }}>Packet Count vs Time</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('packet-count'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={cleanedTelemetryHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="missionTime" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Time (s)', position: 'insideBottom', offset: -5, fontSize: 10 }} domain={['dataMin', 'dataMax']} type="number" />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: 'Packet Count', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="packetCount" stroke="#03a9f4" strokeWidth={2} dot={false} name="Packets" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Chart 18: Altitude vs Acceleration Magnitude */}
          <div 
            ref={(el) => chartRefs.current['altitude-accel'] = el}
            style={{
              background: 'linear-gradient(135deg, var(--secondary-bg), var(--tertiary-bg))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onClick={() => setEnlargedChart('altitude-accel')}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h4 style={{ color: '#ff5722', margin: 0, fontSize: '0.9rem' }}>Altitude vs Acceleration Magnitude</h4>
              <button
                onClick={(e) => { e.stopPropagation(); exportChartImage('altitude-accel'); }}
                style={{
                  background: '#00bcd4',
                  border: 'none',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  color: '#000',
                  cursor: 'pointer',
                  fontSize: '0.65rem',
                  fontWeight: '600'
                }}
              >
                📷
              </button>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={telemetryHistory.map(d => ({
                ...d,
                accelMagnitude: Math.sqrt(
                  Math.pow(d.accelerometer?.x || 0, 2) + 
                  Math.pow(d.accelerometer?.y || 0, 2) + 
                  Math.pow(d.accelerometer?.z || 0, 2)
                )
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="altitude" stroke="#666" tick={{ fontSize: 9 }} label={{ value: 'Altitude (m)', position: 'insideBottom', offset: -5, fontSize: 10 }} />
                <YAxis stroke="#666" tick={{ fontSize: 10 }} label={{ value: '|Accel| (m/s²)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="accelMagnitude" stroke="#ff5722" strokeWidth={2} dot={false} name="Accel Magnitude" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Charts 21-24 removed - Only 20 charts as per specification */}

        </div>
      </div>

      {/* Enlarged Chart Modal */}
      {enlargedChart && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
          onClick={() => setEnlargedChart(null)}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #1a1a2e, #16213e)',
              border: '2px solid var(--accent-cyan)',
              borderRadius: 'var(--radius-lg)',
              padding: '30px',
              width: '95%',
              height: '90%',
              maxWidth: '1600px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ color: 'var(--accent-cyan)', margin: 0, fontSize: '1.5rem' }}>
                {enlargedChart.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')} - Full View
              </h3>
              <button
                onClick={() => setEnlargedChart(null)}
                style={{
                  background: 'var(--accent-red)',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '6px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '1rem'
                }}
              >
                ✕ Close
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              {renderEnlargedChart()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlightData;
