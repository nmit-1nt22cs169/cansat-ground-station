import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const OrientationDisplay = ({ telemetryHistory }) => {
  const orientationData = telemetryHistory.map((data, index) => ({
    time: index * 0.5,
    pitch: data.orientation?.pitch || (Math.sin(index * 0.1) * 15),
    roll: data.orientation?.roll || (Math.cos(index * 0.1) * 10),
    yaw: data.orientation?.yaw || (index * 0.5 % 360),
    gyroX: data.gyro?.x || (Math.random() - 0.5) * 50,
    gyroY: data.gyro?.y || (Math.random() - 0.5) * 50,
    gyroZ: data.gyro?.z || (Math.random() - 0.5) * 50
  }));

  const currentOrientation = orientationData[orientationData.length - 1] || {
    pitch: 0, roll: 0, yaw: 0, gyroX: 0, gyroY: 0, gyroZ: 0
  };

  const AttitudeIndicator = ({ pitch, roll }) => (
    <div style={{
      width: '120px',
      height: '120px',
      borderRadius: '50%',
      background: 'linear-gradient(180deg, #87CEEB 0%, #8B4513 50%)',
      border: '3px solid #333',
      position: 'relative',
      margin: '10px auto',
      overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: '80px',
        height: '2px',
        background: '#fff',
        transform: `translate(-50%, -50%) rotate(${roll}deg)`,
        boxShadow: '0 0 4px rgba(0,0,0,0.5)'
      }} />
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: '60px',
        height: '1px',
        background: '#ff0',
        transform: `translate(-50%, -50%) rotate(${pitch}deg)`,
      }} />
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: '8px',
        height: '8px',
        background: '#fff',
        borderRadius: '50%',
        transform: 'translate(-50%, -50%)',
        border: '2px solid #333'
      }} />
    </div>
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', height: '500px', overflowY: 'auto' }}>
      {/* Attitude Indicator */}
      <div className="widget">
        <div className="widget-header">Attitude Indicator</div>
        <div className="widget-content">
          <AttitudeIndicator pitch={currentOrientation.pitch} roll={currentOrientation.roll} />
          <div style={{ textAlign: 'center', fontSize: '11px', color: '#95a5a6' }}>
            <div>Pitch: {currentOrientation.pitch.toFixed(1)}°</div>
            <div>Roll: {currentOrientation.roll.toFixed(1)}°</div>
            <div>Yaw: {currentOrientation.yaw.toFixed(1)}°</div>
          </div>
        </div>
      </div>

      {/* Compass */}
      <div className="widget">
        <div className="widget-header">Compass Heading</div>
        <div className="widget-content">
          <div style={{
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            background: '#2c3e50',
            border: '3px solid #3498db',
            position: 'relative',
            margin: '10px auto'
          }}>
            <div style={{
              position: 'absolute',
              top: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#e74c3c',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>N</div>
            <div style={{
              position: 'absolute',
              bottom: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#95a5a6',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>S</div>
            <div style={{
              position: 'absolute',
              right: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#95a5a6',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>E</div>
            <div style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#95a5a6',
              fontWeight: 'bold',
              fontSize: '12px'
            }}>W</div>
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '2px',
              height: '40px',
              background: '#e74c3c',
              transform: `translate(-50%, -100%) rotate(${currentOrientation.yaw}deg)`,
              transformOrigin: 'bottom'
            }} />
          </div>
          <div style={{ textAlign: 'center', fontSize: '14px', color: '#2ecc71', fontWeight: 'bold' }}>
            {currentOrientation.yaw.toFixed(0)}°
          </div>
        </div>
      </div>

      {/* Pitch Trend */}
      <div className="widget">
        <div className="widget-header">📐 Pitch Trend</div>
        <div className="widget-content">
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={orientationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="time" stroke="#ccc" hide />
              <YAxis stroke="#ccc" domain={[-30, 30]} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '10px'
                }}
              />
              <Line type="monotone" dataKey="pitch" stroke="#3498db" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Roll Trend */}
      <div className="widget">
        <div className="widget-header">📐 Roll Trend</div>
        <div className="widget-content">
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={orientationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="time" stroke="#ccc" hide />
              <YAxis stroke="#ccc" domain={[-30, 30]} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '10px'
                }}
              />
              <Line type="monotone" dataKey="roll" stroke="#e74c3c" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gyroscope Data */}
      <div className="widget" style={{ gridColumn: '1 / -1' }}>
        <div className="widget-header">🌀 Gyroscope Data</div>
        <div className="widget-content">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={orientationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="time" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1a1a2e', 
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '10px'
                }}
              />
              <Line type="monotone" dataKey="gyroX" stroke="#e74c3c" strokeWidth={1} dot={false} name="Gyro X" />
              <Line type="monotone" dataKey="gyroY" stroke="#2ecc71" strokeWidth={1} dot={false} name="Gyro Y" />
              <Line type="monotone" dataKey="gyroZ" stroke="#3498db" strokeWidth={1} dot={false} name="Gyro Z" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default OrientationDisplay;
