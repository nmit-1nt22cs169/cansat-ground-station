import React, { useState, useEffect } from 'react';

const DataTransmission = ({ telemetryData }) => {
  const [packets, setPackets] = useState({
    success: 148,
    errors: 140,
    corrupted: 0
  });
  const [quality] = useState({
    latency: 12,
    linkQuality: 'Excellent'
  });
  const [packetHistory, setPacketHistory] = useState(
    Array(50).fill(0).map((_, i) => Math.random() > 0.1 ? 'success' : 'error')
  );

  useEffect(() => {
    const interval = setInterval(() => {
      if (telemetryData) {
        setPackets(prev => ({
          ...prev,
          success: prev.success + 1
        }));
        
        setPacketHistory(prev => [
          ...prev.slice(1),
          Math.random() > 0.95 ? 'error' : 'success'
        ]);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [telemetryData]);

  return (
    <div className="data-transmission">
      <div style={{ fontSize: '12px', color: '#95a5a6', marginBottom: '8px' }}>
        Packet Statistics
      </div>
      
      <div className="transmission-stats">
        <div className="stat-box">
          <div className="stat-number">{packets.success}</div>
          <div className="stat-label">Success Rate</div>
        </div>
        <div className="stat-box">
          <div className="stat-number" style={{ color: '#e74c3c' }}>{packets.errors}</div>
          <div className="stat-label">Errors</div>
        </div>
        <div className="stat-box">
          <div className="stat-number" style={{ color: '#f39c12' }}>{packets.corrupted}</div>
          <div className="stat-label">Corrupted</div>
        </div>
      </div>

      <div style={{ marginBottom: '8px' }}>
        <div style={{ fontSize: '12px', color: '#95a5a6', marginBottom: '4px' }}>
          Transmission Quality
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
          <span>Latency: <span style={{ color: '#2ecc71' }}>{quality.latency}ms</span></span>
          <span>Link Quality: <span style={{ color: '#2ecc71' }}>{quality.linkQuality}</span></span>
        </div>
        <div style={{ marginTop: '4px', fontSize: '11px' }}>
          PM2.5: 6.6
        </div>
      </div>

      <div style={{ fontSize: '12px', color: '#95a5a6', marginBottom: '4px' }}>
        Recent Packet Status
      </div>
      <div className="packet-status">
        {packetHistory.map((status, index) => (
          <div 
            key={index} 
            className={`packet-dot ${status === 'error' ? 'error' : ''}`}
          ></div>
        ))}
      </div>
    </div>
  );
};

export default DataTransmission;
