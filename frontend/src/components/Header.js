import React, { useState, useEffect } from 'react';

const Header = ({ isConnected }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit'
    });
  };

  return (
    <div className="header">
      <h1>CanSat Ground Station Telemetry Interface</h1>
      <div className="header-right">
        <span>Mission Time: 02:28 | System Time: {formatTime(currentTime)} {formatDate(currentTime)}</span>
      </div>
    </div>
  );
};

export default Header;
