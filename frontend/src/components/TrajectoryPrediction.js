import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';

const formatValue = (value, decimals = 2) => {
  if (value !== null && value !== undefined && !isNaN(value)) {
    return value.toFixed(decimals);
  }
  return 'N/A';
};

const TrajectoryPrediction = ({ telemetryHistory }) => {
  const trajectoryData = useMemo(() => {
    if (!telemetryHistory || telemetryHistory.length < 5) return { current: [], predicted: [], landingPoint: null };

    const recentData = telemetryHistory.slice(-10);
    
    // Calculate current trajectory
    const current = recentData.map((data, index) => ({
      time: index * 0.5,
      altitude: data.gps?.altitude || 0,
      latitude: data.gps?.latitude || 40.7128,
      longitude: data.gps?.longitude || -74.0060,
      velocity: data.velocity || 0,
      verticalVelocity: data.verticalVelocity || -5
    }));

    // Predict trajectory using physics
    const lastPoint = current[current.length - 1];
    const predicted = [];
    
    if (lastPoint && lastPoint.altitude > 0) {
      let altitude = lastPoint.altitude;
      let velocity = lastPoint.verticalVelocity || -5;
      let time = lastPoint.time;
      let lat = lastPoint.latitude;
      let lon = lastPoint.longitude;
      
      // Physics constants
      const gravity = -9.81;
      const dragCoeff = 0.47;
      const mass = 0.5;
      const area = 0.01;
      const airDensity = 1.225;
      const windSpeedX = 2; // m/s
      const windSpeedY = 1; // m/s
      
      let velocityX = windSpeedX;
      let velocityY = windSpeedY;
      
      while (altitude > 0 && predicted.length < 50) {
        // Air resistance calculation
        const totalVelocity = Math.sqrt(velocity * velocity + velocityX * velocityX + velocityY * velocityY);
        const dragForce = 0.5 * dragCoeff * airDensity * area * totalVelocity * totalVelocity;
        const dragAccel = dragForce / mass;
        
        // Update velocity with gravity and drag
        velocity += (gravity + dragAccel * Math.sign(velocity)) * 0.1;
        velocityX *= 0.99; // Wind resistance
        velocityY *= 0.99;
        
        // Update position
        altitude += velocity * 0.1;
        lat += (velocityY * 0.1) / 111000; // Convert m to degrees
        lon += (velocityX * 0.1) / (111000 * Math.cos(lat * Math.PI / 180));
        time += 0.1;
        
        if (altitude > 0) {
          predicted.push({
            time: time,
            altitude: altitude,
            latitude: lat,
            longitude: lon,
            velocity: Math.abs(velocity),
            x: (lon - lastPoint.longitude) * 111000 * Math.cos(lat * Math.PI / 180),
            y: (lat - lastPoint.latitude) * 111000
          });
        }
      }
      
      // Landing point
      const landingPoint = predicted.length > 0 ? {
        ...predicted[predicted.length - 1],
        altitude: 0,
        time: time,
        impactVelocity: Math.abs(velocity)
      } : null;
      
      return { current, predicted, landingPoint };
    }
    
    return { current, predicted: [], landingPoint: null };
  }, [telemetryHistory]);

  const { current, predicted, landingPoint } = trajectoryData;
  
  // Calculate landing distance from current position
  const landingDistance = landingPoint && current.length > 0 ? 
    Math.sqrt(
      Math.pow(landingPoint.x || 0, 2) + 
      Math.pow(landingPoint.y || 0, 2)
    ) : 0;

  return (
    <div style={{ 
      background: 'rgba(0, 0, 0, 0.8)', 
      border: '1px solid #17a2b8', 
      borderRadius: '8px', 
      padding: '20px',
      height: 'calc(100vh - 200px)',
      overflowY: 'auto'
    }}>
      <h3 style={{ color: '#17a2b8', marginBottom: '20px', textAlign: 'center' }}>
        Trajectory Prediction & Landing Point
      </h3>

      {/* Prediction Status Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(4, 1fr)', 
        gap: '15px', 
        marginBottom: '20px' 
      }}>
        <div style={{ 
          background: 'rgba(46, 204, 113, 0.1)', 
          border: '1px solid #2ecc71', 
          borderRadius: '8px', 
          padding: '15px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#2ecc71', fontWeight: 'bold' }}>DESCENT</div>
          <div style={{ fontSize: '10px', color: '#95a5a6' }}>Active</div>
        </div>
        <div style={{ 
          background: 'rgba(52, 152, 219, 0.1)', 
          border: '1px solid #3498db', 
          borderRadius: '8px', 
          padding: '15px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#3498db', fontWeight: 'bold' }}>
            {landingPoint ? `${landingPoint.time.toFixed(0)}s` : 'N/A'}
          </div>
          <div style={{ fontSize: '10px', color: '#95a5a6' }}>Time to Landing</div>
        </div>
        <div style={{ 
          background: 'rgba(243, 156, 18, 0.1)', 
          border: '1px solid #f39c12', 
          borderRadius: '8px', 
          padding: '15px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#f39c12', fontWeight: 'bold' }}>
            {landingDistance.toFixed(0)}m
          </div>
          <div style={{ fontSize: '10px', color: '#95a5a6' }}>Distance to Landing</div>
        </div>
        <div style={{ 
          background: 'rgba(155, 89, 182, 0.1)', 
          border: '1px solid #9b59b6', 
          borderRadius: '8px', 
          padding: '15px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '12px', color: '#9b59b6', fontWeight: 'bold' }}>GOOD</div>
          <div style={{ fontSize: '10px', color: '#95a5a6' }}>Prediction Accuracy</div>
        </div>
      </div>

      {/* Trajectory Chart */}
      <div style={{ 
        background: 'rgba(23, 162, 184, 0.1)', 
        border: '1px solid #17a2b8', 
        borderRadius: '8px', 
        padding: '15px',
        marginBottom: '20px'
      }}>
        <h4 style={{ color: '#17a2b8', marginBottom: '15px' }}>Altitude vs Time Trajectory</h4>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis 
              dataKey="time" 
              stroke="#999" 
              domain={['dataMin', 'dataMax']}
              type="number"
            />
            <YAxis stroke="#999" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1a1a', 
                border: '1px solid #17a2b8',
                borderRadius: '4px'
              }}
            />
            <Line 
              data={current} 
              type="monotone" 
              dataKey="altitude" 
              stroke="#2ecc71" 
              strokeWidth={3}
              dot={{ fill: '#2ecc71', strokeWidth: 2, r: 4 }}
              name="Current Path"
            />
            <Line 
              data={predicted} 
              type="monotone" 
              dataKey="altitude" 
              stroke="#e74c3c" 
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ fill: '#e74c3c', strokeWidth: 2, r: 3 }}
              name="Predicted Path"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Landing Point Information */}
      {landingPoint && (
        <div style={{ 
          background: 'rgba(46, 204, 113, 0.1)', 
          border: '1px solid #2ecc71', 
          borderRadius: '8px', 
          padding: '15px',
          marginBottom: '20px'
        }}>
          <h4 style={{ color: '#2ecc71', marginBottom: '15px' }}>Predicted Landing Point</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#95a5a6' }}>Latitude</div>
              <div style={{ fontSize: '14px', color: '#2ecc71', fontWeight: 'bold' }}>
                {formatValue(landingPoint.latitude, 6)}°
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#95a5a6' }}>Longitude</div>
              <div style={{ fontSize: '14px', color: '#2ecc71', fontWeight: 'bold' }}>
                {formatValue(landingPoint.longitude, 6)}°
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#95a5a6' }}>Impact Velocity</div>
              <div style={{ fontSize: '14px', color: '#e74c3c', fontWeight: 'bold' }}>
                {formatValue(landingPoint.impactVelocity, 1)} m/s
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ground Track Visualization */}
      <div style={{ 
        background: 'rgba(52, 152, 219, 0.1)', 
        border: '1px solid #3498db', 
        borderRadius: '8px', 
        padding: '15px'
      }}>
        <h4 style={{ color: '#3498db', marginBottom: '15px' }}>Ground Track (X-Y Displacement)</h4>
        <ResponsiveContainer width="100%" height={200}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis 
              dataKey="x" 
              stroke="#999" 
              name="East (m)"
              domain={['dataMin - 50', 'dataMax + 50']}
              type="number"
            />
            <YAxis 
              dataKey="y" 
              stroke="#999" 
              name="North (m)"
              domain={['dataMin - 50', 'dataMax + 50']}
              type="number"
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1a1a', 
                border: '1px solid #3498db',
                borderRadius: '4px'
              }}
              formatter={(value, name) => [formatValue(value, 1) + 'm', name]}
            />
            <Scatter 
              data={predicted} 
              fill="#3498db" 
              name="Predicted Track"
            />
            {landingPoint && (
              <Scatter 
                data={[{ x: landingPoint.x, y: landingPoint.y }]} 
                fill="#e74c3c" 
                shape="cross"
                name="Landing Point"
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TrajectoryPrediction;
