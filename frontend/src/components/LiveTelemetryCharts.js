import React, { useEffect, useState, useRef } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const LiveTelemetryCharts = ({ telemetryData, telemetryHistory }) => {
  const [animationKey, setAnimationKey] = useState(0);
  const chartRef = useRef(null);
  
  // Force rerendering every second to match 1Hz data rate
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimationKey(prev => prev + 1);
    }, 1000); // Exactly 1000ms to match 1Hz data stream
    
    return () => clearInterval(interval);
  }, []);
  
  // Format telemetry history for charts
  const chartData = React.useMemo(() => {
    // Get only the most recent 60 seconds of data for 1Hz display
    // This ensures we show exactly one data point per second for a clean 1Hz visualization
    const recentData = (telemetryHistory || []).slice(-60);
    
    if (recentData.length === 0) return [];
    
    // Create chart data with proper timestamps and formatted labels
    return recentData.map((item, idx) => {
      // Use client timestamp for more accurate time display
      const timestamp = item._clientTimestamp || (item.timestamp * 1000) || Date.now();
      const timeObj = new Date(timestamp);
      
      return {
        index: idx,
        time: timestamp, // Actual millisecond timestamp for proper sequencing
        // Format time as HH:MM:SS.ms for precise graph display
        timeLabel: timeObj.toLocaleTimeString('en-US', { hour12: false }).split(' ')[0],
        shortTime: `${timeObj.getMinutes()}:${timeObj.getSeconds().toString().padStart(2, '0')}`,
        altitude: item.altitude || 0,
        temperature: item.temperature || 0,
        pressure: item.pressure || 0,
        voltage: item.voltage || 0,
        packetIndex: item.packet_index || idx,
        _key: item._id || item._clientTimestamp || item.timestamp || idx // Unique key for React rendering
      };
    });
  }, [telemetryHistory, animationKey]);

  if (chartData.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>
        Waiting for telemetry data...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Altitude Chart */}
      <div style={{ height: '33%', width: '100%' }}>
        <h4 style={{ margin: '0 0 5px 0', color: '#4ec9f5', fontSize: '14px' }}>ALTITUDE (m)</h4>
        <div style={{ height: 'calc(100% - 25px)', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              key={`altitude-chart-${animationKey}`}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis 
                dataKey="timeLabel" 
                tick={{ fill: '#aaa', fontSize: 10 }} 
                tickCount={6}
                minTickGap={50}
                interval={9}  // Show a tick every 10 seconds for 1Hz data
                allowDataOverflow={true}
              />
              <YAxis 
                tick={{ fill: '#aaa', fontSize: 10 }} 
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(16, 24, 48, 0.95)', border: '1px solid #4ec9f5' }} 
                labelStyle={{ color: '#4ec9f5' }}
                formatter={(value) => [`${value.toFixed(1)} m`, 'Altitude']}
              />
              <Line 
                isAnimationActive={false}
                type="monotone" 
                dataKey="altitude" 
                stroke="#4ec9f5" 
                strokeWidth={2}
                dot={true}  // Show dots for each 1Hz data point
                activeDot={{ r: 4, fill: '#4ec9f5', stroke: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Temperature Chart */}
      <div style={{ height: '33%', width: '100%' }}>
        <h4 style={{ margin: '0 0 5px 0', color: '#ff5e62', fontSize: '14px' }}>TEMPERATURE (°C)</h4>
        <div style={{ height: 'calc(100% - 25px)', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              key={`temp-chart-${animationKey}`}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis 
                dataKey="timeLabel" 
                tick={{ fill: '#aaa', fontSize: 10 }}
                tickCount={10}
                minTickGap={40}
                interval="preserveEnd"
              />
              <YAxis 
                tick={{ fill: '#aaa', fontSize: 10 }} 
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(16, 24, 48, 0.95)', border: '1px solid #ff5e62' }} 
                labelStyle={{ color: '#ff5e62' }}
                formatter={(value) => [`${value.toFixed(2)} °C`, 'Temperature']}
              />
              <Line 
                isAnimationActive={false}
                type="monotone" 
                dataKey="temperature" 
                stroke="#ff5e62" 
                strokeWidth={2}
                dot={true}
                activeDot={{ r: 4, fill: '#ff5e62', stroke: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pressure Chart */}
      <div style={{ height: '33%', width: '100%' }}>
        <h4 style={{ margin: '0 0 5px 0', color: '#a17fe0', fontSize: '14px' }}>PRESSURE (Pa)</h4>
        <div style={{ height: 'calc(100% - 25px)', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              key={`pressure-chart-${animationKey}`}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis 
                dataKey="timeLabel" 
                tick={{ fill: '#aaa', fontSize: 10 }}
                tickCount={10}
                minTickGap={40}
                interval="preserveEnd"
              />
              <YAxis 
                tick={{ fill: '#aaa', fontSize: 10 }}
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(16, 24, 48, 0.95)', border: '1px solid #a17fe0' }} 
                labelStyle={{ color: '#a17fe0' }}
                formatter={(value) => [`${value.toFixed(0)} Pa`, 'Pressure']}
              />
              <Line 
                isAnimationActive={false}
                type="monotone" 
                dataKey="pressure" 
                stroke="#a17fe0" 
                strokeWidth={2}
                dot={true} 
                activeDot={{ r: 4, fill: '#a17fe0', stroke: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default LiveTelemetryCharts;