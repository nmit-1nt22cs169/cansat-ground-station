import React, { useState } from 'react';

const CommandConsole = ({ isConnected }) => {
  const [consoleLines, setConsoleLines] = useState([
    '12:30:38 - STATUS: [ START RECORDING ]',
    '12:30:42 - Start Recording',
    '12:30:45 - STATUS: Standby Mode',
    '12:30:47 - Mission Phase: Ascent',
    '12:30:49 - Lat Command: START [SUCCESS]',
    '12:30:51 - STATUS: [ MISSION START ]',
    '12:30:55 - AUX: 01110110110 [ SUCCESS ]'
  ]);
  const [command, setCommand] = useState('');

  const handleSendCommand = () => {
    if (command.trim()) {
      const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
      setConsoleLines(prev => [...prev, `${timestamp} - ${command}`]);
      setCommand('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendCommand();
    }
  };

  const handleClearHistory = () => {
    setConsoleLines([]);
  };

  const handleQuickReset = () => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    setConsoleLines(prev => [...prev, `${timestamp} - SYSTEM RESET COMMAND SENT`]);
  };

  const handleExportData = () => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    setConsoleLines(prev => [...prev, `${timestamp} - EXPORTING DATA...`]);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="control-buttons">
        <button className="btn btn-danger" onClick={handleClearHistory}>
          Clear History
        </button>
        <button className="btn btn-warning" onClick={handleQuickReset}>
          Quick Reset
        </button>
        <button className="btn btn-primary" onClick={handleExportData}>
          Export Data
        </button>
      </div>
      
      <div style={{ fontSize: '12px', color: '#95a5a6', marginBottom: '8px' }}>
        Command History
      </div>
      
      <div className="console" style={{ flex: 1, position: 'relative' }}>
        {consoleLines.map((line, index) => (
          <div key={index} className="console-line">
            {line}
          </div>
        ))}
        
        <input
          type="text"
          className="command-input"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter command..."
          disabled={!isConnected}
        />
      </div>
    </div>
  );
};

export default CommandConsole;
