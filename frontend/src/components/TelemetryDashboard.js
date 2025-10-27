import React, { useEffect, useState } from 'react';
import { useSocket } from '../contexts/SocketContext';
import GPSMap from './GPSMap';
import TelemetryCharts from './TelemetryCharts';
import TelemetryDisplay from './TelemetryDisplay';
import TrajectoryPrediction from './TrajectoryPrediction';

const TelemetryDashboard = ({ telemetryData, setTelemetryData, setIsConnected }) => {
  const { socket } = useSocket();
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [prediction, setPrediction] = useState(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('telemetry_update', (data) => {
      setTelemetryData(data);
      setTelemetryHistory(prev => {
        const newHistory = [...prev, data];
        // Keep only last 100 points for performance
        return newHistory.slice(-100);
      });
    });

    socket.on('status', (data) => {
      console.log('Status update:', data.message);
    });

    return () => {
      socket.off('telemetry_update');
      socket.off('status');
    };
  }, [socket, setTelemetryData]);

  const handlePredictTrajectory = async () => {
    if (!telemetryData) return;

    try {
      const response = await fetch('/api/prediction/trajectory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(telemetryData),
      });

      const result = await response.json();
      if (result.success) {
        setPrediction(result.prediction);
      }
    } catch (error) {
      console.error('Trajectory prediction failed:', error);
    }
  };

  return (
    <div className="dashboard-grid">
      {/* GPS Map */}
      <div className="widget">
        <div className="widget-title">GPS Location & Trajectory</div>
        <GPSMap 
          telemetryData={telemetryData} 
          telemetryHistory={telemetryHistory}
          prediction={prediction}
        />
      </div>

      {/* Real-time Telemetry */}
      <div className="widget">
        <div className="widget-title">Live Telemetry</div>
        <TelemetryDisplay telemetryData={telemetryData} />
      </div>

      {/* Charts */}
      <div className="widget">
        <div className="widget-title">Telemetry Charts</div>
        <TelemetryCharts telemetryHistory={telemetryHistory} />
      </div>

      {/* Trajectory Prediction */}
      <div className="widget">
        <div className="widget-title">Trajectory Prediction</div>
        <TrajectoryPrediction 
          prediction={prediction}
          onPredict={handlePredictTrajectory}
          telemetryData={telemetryData}
        />
      </div>
    </div>
  );
};

export default TelemetryDashboard;
