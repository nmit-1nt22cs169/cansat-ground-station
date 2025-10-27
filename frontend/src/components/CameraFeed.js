import React, { useState, useEffect } from 'react';

const CameraFeed = () => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: true,
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="camera-feed">
      <div className="camera-overlay">
        {formatTime(currentTime)}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', color: '#95a5a6', marginBottom: '8px' }}>⚫</div>
        <div>ALT_STREAM</div>
        <div style={{ fontSize: '12px', color: '#7f8c8d' }}>100% TILT</div>
        <div style={{ fontSize: '12px', color: '#7f8c8d' }}>1000 LUX</div>
      </div>
    </div>
  );
};

export default CameraFeed;
