import React, { useContext } from 'react';import React, { useState, useEffect } from 'react';

import { SocketContext } from '../contexts/SocketContext';import { useSocket } from '../contexts/SocketContext';



const FlightData = () => {const FlightData = () => {

  const { telemetryData } = useContext(SocketContext);  const { telemetryData } = useSocket();

  const [chartData, setChartData] = useState({

  // Enhanced chart rendering function with styling    altitude: [],

  const renderChart = (data, color = 'var(--accent-blue)', unit = '', title = '') => {    pressure: [],

    if (!data || data.length === 0) return null;    temperature: [],

        velocity: [],

    const maxVal = Math.max(...data);    acceleration: [],

    const minVal = Math.min(...data);    gyro: [],

    const range = maxVal - minVal || 1;    aqi: [],

        pm25: [],

    const points = data.map((val, index) => {    pm10: [],

      const x = (index / (data.length - 1)) * 280;    voc: [],

      const y = 80 - ((val - minVal) / range) * 60;    humidity: [],

      return `${x},${y}`;    windSpeed: []

    }).join(' ');  });



    const currentValue = data[data.length - 1] || 0;  // Update chart data

    const previousValue = data[data.length - 2] || currentValue;  useEffect(() => {

    const trend = currentValue > previousValue ? '↗' : currentValue < previousValue ? '↘' : '→';    const timestamp = new Date().toLocaleTimeString();

    setChartData(prev => ({

    return (      altitude: [...prev.altitude.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.altitude) || 0 }],

      <div className="chart-container">      pressure: [...prev.pressure.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.pressure) || 0 }],

        <div className="chart-header">      temperature: [...prev.temperature.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.temperature) || 0 }],

          <span className="chart-title">{title}</span>      velocity: [...prev.velocity.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.velocity) || 0 }],

          <div className="chart-stats">      acceleration: [...prev.acceleration.slice(-29), { 

            <span className="current-value">{currentValue.toFixed(2)} {unit}</span>        time: timestamp, 

            <span className={`trend-indicator ${trend === '↗' ? 'trend-up' : trend === '↘' ? 'trend-down' : 'trend-stable'}`}>        x: parseFloat(telemetryData?.accelerometerData?.split(',')[0]) || 0,

              {trend}        y: parseFloat(telemetryData?.accelerometerData?.split(',')[1]) || 0,

            </span>        z: parseFloat(telemetryData?.accelerometerData?.split(',')[2]) || 0,

          </div>        magnitude: Math.sqrt(

        </div>          Math.pow(parseFloat(telemetryData?.accelerometerData?.split(',')[0]) || 0, 2) +

        <svg width="300" height="100" className="chart-svg">          Math.pow(parseFloat(telemetryData?.accelerometerData?.split(',')[1]) || 0, 2) +

          <defs>          Math.pow(parseFloat(telemetryData?.accelerometerData?.split(',')[2]) || 0, 2)

            <linearGradient id={`gradient-${title.replace(/\s+/g, '')}`} x1="0%" y1="0%" x2="0%" y2="100%">        )

              <stop offset="0%" stopColor={color} stopOpacity="0.3"/>      }],

              <stop offset="100%" stopColor={color} stopOpacity="0.1"/>      gyro: [...prev.gyro.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.gyroSpinRate) || 0 }],

            </linearGradient>      aqi: [...prev.aqi.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.aqi) || 45 }],

          </defs>      pm25: [...prev.pm25.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.pm25) || 12.5 }],

                pm10: [...prev.pm10.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.pm10) || 18.2 }],

          {/* Grid lines */}      voc: [...prev.voc.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.voc) || 0.8 }],

          <g className="grid-lines">      humidity: [...prev.humidity.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.humidity) || 45 }],

            {[20, 40, 60, 80].map(y => (      windSpeed: [...prev.windSpeed.slice(-29), { time: timestamp, value: parseFloat(telemetryData?.windSpeed) || 5.2 }]

              <line key={y} x1="10" y1={y} x2="290" y2={y} stroke="var(--border-color)" strokeWidth="0.5" opacity="0.3"/>    }));

            ))}  }, [telemetryData]);

            {[70, 140, 210].map(x => (

              <line key={x} x1={x} y1="10" x2={x} y2="90" stroke="var(--border-color)" strokeWidth="0.5" opacity="0.3"/>  const formatValue = (value, decimals = 2) => {

            ))}    if (value === null || value === undefined || value === '') return '--';

          </g>    const numValue = typeof value === 'string' ? parseFloat(value) : value;

              return isNaN(numValue) ? '--' : numValue.toFixed(decimals);

          {/* Data area */}  };

          <polygon 

            points={`10,80 ${points} 290,80`}  const getStatusClass = (value, normalMin, normalMax) => {

            fill={`url(#gradient-${title.replace(/\s+/g, '')})`}    if (value === null || value === undefined || value === '') return 'status-unknown';

            stroke="none"    const numValue = typeof value === 'string' ? parseFloat(value) : value;

          />    if (isNaN(numValue)) return 'status-unknown';

              return (numValue >= normalMin && numValue <= normalMax) ? 'status-normal' : 'status-warning';

          {/* Data line */}  };

          <polyline

            points={points}  // Enhanced chart rendering with grid and axes

            fill="none"  const renderChart = (data, color, unit = '', title = '', showGrid = true) => {

            stroke={color}    if (!data || data.length === 0) return null;

            strokeWidth="2"    

          />    const values = data.map(d => d.value || d.magnitude || 0);

              const max = Math.max(...values);

          {/* Data points */}    const min = Math.min(...values);

          {data.slice(-5).map((val, index) => {    const range = max - min || 1;

            const x = ((data.length - 5 + index) / (data.length - 1)) * 280;    const padding = 10;

            const y = 80 - ((val - minVal) / range) * 60;    

            return (    return (

              <circle      <div className="enhanced-chart">

                key={index}        <div className="chart-title">{title}</div>

                cx={x}        <div className="chart-container">

                cy={y}          <svg width="100%" height="200" viewBox="0 0 300 200">

                r="2"            {/* Grid lines */}

                fill={color}            {showGrid && (

                className="data-point"              <g className="chart-grid">

              />                {[0, 1, 2, 3, 4].map(i => (

            );                  <line

          })}                    key={`h-${i}`}

        </svg>                    x1={padding}

        <div className="chart-legend">                    y1={padding + (i * (180 - 2 * padding)) / 4}

          <span className="min-value">Min: {minVal.toFixed(2)}</span>                    x2={300 - padding}

          <span className="max-value">Max: {maxVal.toFixed(2)}</span>                    y2={padding + (i * (180 - 2 * padding)) / 4}

        </div>                    stroke="rgba(255,255,255,0.1)"

      </div>                    strokeWidth="1"

    );                  />

  };                ))}

                {[0, 1, 2, 3, 4, 5].map(i => (

  // Prepare chart data                  <line

  const chartData = {                    key={`v-${i}`}

    altitude: telemetryData.altitudeHistory || [],                    x1={padding + (i * (280 - 2 * padding)) / 5}

    pressure: telemetryData.pressureHistory || [],                    y1={padding}

    temperature: telemetryData.temperatureHistory || [],                    x2={padding + (i * (280 - 2 * padding)) / 5}

    accelerationX: telemetryData.accelerationXHistory || [],                    y2={180 - padding}

    accelerationY: telemetryData.accelerationYHistory || [],                    stroke="rgba(255,255,255,0.1)"

    accelerationZ: telemetryData.accelerationZHistory || [],                    strokeWidth="1"

    gyroX: telemetryData.gyroXHistory || [],                  />

    gyroY: telemetryData.gyroYHistory || [],                ))}

    gyroZ: telemetryData.gyroZHistory || [],              </g>

    aqi: telemetryData.aqiHistory || [],            )}

    pm25: telemetryData.pm25History || [],            

    pm10: telemetryData.pm10History || [],            {/* Data line */}

    voc: telemetryData.vocHistory || [],            <polyline

    windSpeed: telemetryData.windSpeedHistory || []              points={values.map((value, i) => 

  };                `${padding + (i / (values.length - 1)) * (280 - 2 * padding)},${180 - padding - ((value - min) / range) * (160 - 2 * padding)}`

              ).join(' ')}

  return (              fill="none"

    <div className="flight-data-container">              stroke={color}

      <div className="flight-data-content">              strokeWidth="2"

                      opacity="0.8"

        {/* Flight Data Column */}            />

        <div className="flight-data-column">            

                      {/* Data points */}

          {/* Primary Flight Parameters */}            {values.map((value, i) => (

          <div className="widget flight-card primary-flight-widget">              <circle

            <div className="widget-header">                key={i}

              <h3 className="widget-title">Primary Flight Parameters</h3>                cx={padding + (i / (values.length - 1)) * (280 - 2 * padding)}

              <div className="status-indicator active"></div>                cy={180 - padding - ((value - min) / range) * (160 - 2 * padding)}

            </div>                r="2"

            <div className="widget-content">                fill={color}

              <div className="flight-metrics-grid">              />

                <div className="metric-card altitude-card">            ))}

                  <div className="metric-header">            

                    <span className="metric-label">Altitude</span>            {/* Y-axis labels */}

                    <span className="metric-unit">m</span>            <text x="5" y={padding + 5} fill="rgba(255,255,255,0.6)" fontSize="10">{formatValue(max)}</text>

                  </div>            <text x="5" y={180 - padding + 5} fill="rgba(255,255,255,0.6)" fontSize="10">{formatValue(min)}</text>

                  <div className="metric-value">{telemetryData.altitude?.toFixed(1) || '0.0'}</div>          </svg>

                  <div className="metric-chart">        </div>

                    {renderChart(chartData.altitude, 'var(--accent-blue)', 'm', 'Altitude Profile')}        <div className="chart-current-value">

                  </div>          Current: {formatValue(values[values.length - 1])} {unit}

                </div>        </div>

        <div className="chart-stats">

                <div className="metric-card pressure-card">          <span>Max: {formatValue(max)} {unit}</span>

                  <div className="metric-header">          <span>Min: {formatValue(min)} {unit}</span>

                    <span className="metric-label">Pressure</span>          <span>Avg: {formatValue(values.reduce((a, b) => a + b, 0) / values.length)} {unit}</span>

                    <span className="metric-unit">Pa</span>        </div>

                  </div>      </div>

                  <div className="metric-value">{telemetryData.pressure?.toFixed(0) || '0'}</div>    );

                  <div className="metric-chart">  };

                    {renderChart(chartData.pressure, 'var(--accent-orange)', 'Pa', 'Atmospheric Pressure')}

                  </div>  return (

                </div>    <div className="flight-data-container">

      <div className="page-header">

                <div className="metric-card temperature-card">        <h2 className="page-title">Flight Data Analysis</h2>

                  <div className="metric-header">        <div className="page-subtitle">Real-time telemetry, environmental monitoring, and air quality analysis</div>

                    <span className="metric-label">Temperature</span>      </div>

                    <span className="metric-unit">°C</span>

                  </div>      <div className="flight-data-two-column">

                  <div className="metric-value">{telemetryData.temperature?.toFixed(1) || '0.0'}</div>        

                  <div className="metric-chart">        {/* LEFT COLUMN - Flight Data and Sensor Charts */}

                    {renderChart(chartData.temperature, 'var(--accent-red)', '°C', 'Temperature')}        <div className="flight-data-column">

                  </div>          

                </div>          {/* Primary Flight Parameters */}

              </div>          <div className="widget flight-card primary-flight-widget">

            </div>            <div className="widget-header">

          </div>              <h3 className="widget-title">Primary Flight Parameters</h3>

            </div>

          {/* Sensor Data */}            <div className="widget-content">

          <div className="widget flight-card sensor-widget">              <div className="flight-parameters-grid">

            <div className="widget-header">                <div className="parameter-item">

              <h3 className="widget-title">Accelerometer & Gyroscope</h3>                  <div className="parameter-label">Altitude</div>

              <div className="status-indicator active"></div>                  <div className="parameter-value">{formatValue(telemetryData.altitude)} m</div>

            </div>                  <div className={`parameter-status ${getStatusClass(telemetryData.altitude, 0, 50000)}`}>MSL</div>

            <div className="widget-content">                </div>

              <div className="sensor-grid">                <div className="parameter-item">

                <div className="sensor-section">                  <div className="parameter-label">Pressure</div>

                  <h4 className="sensor-title">Acceleration (m/s²)</h4>                  <div className="parameter-value">{formatValue(telemetryData.pressure)} Pa</div>

                  <div className="sensor-charts">                  <div className={`parameter-status ${getStatusClass(telemetryData.pressure, 50000, 110000)}`}>BMP</div>

                    <div className="sensor-axis">                </div>

                      <span className="axis-label">X-Axis</span>                <div className="parameter-item">

                      {renderChart(chartData.accelerationX, 'var(--accent-red)', 'm/s²', 'Accel X')}                  <div className="parameter-label">Velocity</div>

                    </div>                  <div className="parameter-value">{formatValue(telemetryData.velocity || 0)} m/s</div>

                    <div className="sensor-axis">                  <div className="parameter-status status-normal">CALC</div>

                      <span className="axis-label">Y-Axis</span>                </div>

                      {renderChart(chartData.accelerationY, 'var(--accent-green)', 'm/s²', 'Accel Y')}                <div className="parameter-item">

                    </div>                  <div className="parameter-label">Temperature</div>

                    <div className="sensor-axis">                  <div className="parameter-value">{formatValue(telemetryData.temperature)}°C</div>

                      <span className="axis-label">Z-Axis</span>                  <div className={`parameter-status ${getStatusClass(telemetryData.temperature, -40, 85)}`}>AMB</div>

                      {renderChart(chartData.accelerationZ, 'var(--accent-blue)', 'm/s²', 'Accel Z')}                </div>

                    </div>              </div>

                  </div>            </div>

                </div>          </div>



                <div className="sensor-section">          {/* Altitude Chart */}

                  <h4 className="sensor-title">Gyroscope (°/s)</h4>          <div className="widget flight-card chart-widget">

                  <div className="sensor-charts">            <div className="widget-header">

                    <div className="sensor-axis">              <h3 className="widget-title">Altitude Profile</h3>

                      <span className="axis-label">X-Axis</span>            </div>

                      {renderChart(chartData.gyroX, 'var(--accent-purple)', '°/s', 'Gyro X')}            <div className="widget-content">

                    </div>              {renderChart(chartData.altitude, 'var(--accent-blue)', 'm', 'Altitude vs Time')}

                    <div className="sensor-axis">            </div>

                      <span className="axis-label">Y-Axis</span>          </div>

                      {renderChart(chartData.gyroY, 'var(--accent-cyan)', '°/s', 'Gyro Y')}

                    </div>          {/* Pressure & Temperature Charts */}

                    <div className="sensor-axis">          <div className="widget flight-card chart-widget">

                      <span className="axis-label">Z-Axis</span>            <div className="widget-header">

                      {renderChart(chartData.gyroZ, 'var(--accent-yellow)', '°/s', 'Gyro Z')}              <h3 className="widget-title">Atmospheric Conditions</h3>

                    </div>            </div>

                  </div>            <div className="widget-content">

                </div>              <div className="dual-chart-layout">

              </div>                <div className="chart-half">

            </div>                  {renderChart(chartData.pressure, 'var(--accent-green)', 'Pa', 'Pressure')}

          </div>                </div>

        </div>                <div className="chart-half">

                  {renderChart(chartData.temperature, 'var(--accent-orange)', '°C', 'Temperature')}

        {/* Environmental Data Column */}                </div>

        <div className="environmental-data-column">              </div>

                      </div>

          {/* Air Quality Index */}          </div>

          <div className="widget flight-card aqi-widget">

            <div className="widget-header">          {/* Accelerometer Data */}

              <h3 className="widget-title">Air Quality Analysis</h3>          <div className="widget flight-card accelerometer-widget">

              <div className="status-indicator active"></div>            <div className="widget-header">

            </div>              <h3 className="widget-title">Accelerometer Data</h3>

            <div className="widget-content">            </div>

              <div className="aqi-overview">            <div className="widget-content">

                <div className="aqi-main">              <div className="accelerometer-layout">

                  <span className="aqi-label">AQI</span>                <div className="accelerometer-readings">

                  <span className="aqi-value">{telemetryData.aqi || '0'}</span>                  <div className="accel-axis">

                  <span className={`aqi-status ${                    <div className="axis-label">X-AXIS</div>

                    (telemetryData.aqi || 0) <= 50 ? 'good' :                    <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[0] || 0)} g</div>

                    (telemetryData.aqi || 0) <= 100 ? 'moderate' :                    <div className="axis-bar">

                    (telemetryData.aqi || 0) <= 150 ? 'unhealthy-sensitive' :                      <div className="axis-fill" style={{

                    (telemetryData.aqi || 0) <= 200 ? 'unhealthy' : 'hazardous'                        width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[0] || 0) / 4) * 100)}%`,

                  }`}>                        background: 'var(--accent-blue)'

                    {(telemetryData.aqi || 0) <= 50 ? 'Good' :                      }}></div>

                     (telemetryData.aqi || 0) <= 100 ? 'Moderate' :                    </div>

                     (telemetryData.aqi || 0) <= 150 ? 'Unhealthy for Sensitive' :                  </div>

                     (telemetryData.aqi || 0) <= 200 ? 'Unhealthy' : 'Hazardous'}                  <div className="accel-axis">

                  </span>                    <div className="axis-label">Y-AXIS</div>

                </div>                    <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[1] || 0)} g</div>

                <div className="aqi-chart">                    <div className="axis-bar">

                  {renderChart(chartData.aqi, 'var(--accent-green)', 'AQI', 'Air Quality Index')}                      <div className="axis-fill" style={{

                </div>                        width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[1] || 0) / 4) * 100)}%`,

              </div>                        background: 'var(--accent-green)'

                      }}></div>

              <div className="particulate-matter">                    </div>

                <div className="pm-section">                  </div>

                  <h4 className="pm-title">Particulate Matter</h4>                  <div className="accel-axis">

                  <div className="pm-grid">                    <div className="axis-label">Z-AXIS</div>

                    <div className="pm-card">                    <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[2] || 0)} g</div>

                      <span className="pm-label">PM2.5</span>                    <div className="axis-bar">

                      <span className="pm-value">{telemetryData.pm25?.toFixed(1) || '0.0'} μg/m³</span>                      <div className="axis-fill" style={{

                      <div className="pm-chart">                        width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[2] || 0) / 4) * 100)}%`,

                        {renderChart(chartData.pm25, 'var(--accent-orange)', 'μg/m³', 'PM2.5')}                        background: 'var(--accent-orange)'

                      </div>                      }}></div>

                    </div>                    </div>

                    <div className="pm-card">                  </div>

                      <span className="pm-label">PM10</span>                  <div className="accel-magnitude">

                      <span className="pm-value">{telemetryData.pm10?.toFixed(1) || '0.0'} μg/m³</span>                    <div className="axis-label">MAGNITUDE</div>

                      <div className="pm-chart">                    <div className="axis-value">

                        {renderChart(chartData.pm10, 'var(--accent-red)', 'μg/m³', 'PM10')}                      {formatValue(Math.sqrt(

                      </div>                        Math.pow(parseFloat(telemetryData.accelerometerData?.split(',')[0] || 0), 2) +

                    </div>                        Math.pow(parseFloat(telemetryData.accelerometerData?.split(',')[1] || 0), 2) +

                  </div>                        Math.pow(parseFloat(telemetryData.accelerometerData?.split(',')[2] || 0), 2)

                </div>                      ))} g

                    </div>

                <div className="voc-section">                  </div>

                  <h4 className="voc-title">Volatile Organic Compounds</h4>                </div>

                  <div className="voc-card">                <div className="acceleration-chart">

                    <span className="voc-value">{telemetryData.voc?.toFixed(2) || '0.00'} ppm</span>                  {renderChart(chartData.acceleration, 'var(--accent-purple)', 'g', 'Acceleration Magnitude', false)}

                    <div className="voc-chart">                </div>

                      {renderChart(chartData.voc, 'var(--accent-purple)', 'ppm', 'VOC Levels')}              </div>

                    </div>            </div>

                  </div>          </div>

                </div>

              </div>          {/* Gyroscope Data */}

            </div>          <div className="widget flight-card gyroscope-widget">

          </div>            <div className="widget-header">

              <h3 className="widget-title">Gyroscope Data</h3>

          {/* Environmental Conditions */}            </div>

          <div className="widget flight-card environmental-widget">            <div className="widget-content">

            <div className="widget-header">              <div className="gyro-layout">

              <h3 className="widget-title">Environmental Trends</h3>                <div className="gyro-data">

              <div className="status-indicator active"></div>                  <div className="gyro-item">

            </div>                    <div className="gyro-label">Spin Rate</div>

            <div className="widget-content">                    <div className="gyro-value">{formatValue(telemetryData.gyroSpinRate)}°/s</div>

              <div className="environmental-grid">                    <div className="gyro-gauge">

                <div className="env-metric">                      <div className="gyro-needle" style={{

                  <div className="env-header">                        transform: `rotate(${Math.min(180, Math.max(-180, (parseFloat(telemetryData.gyroSpinRate) || 0) * 2))}deg)`

                    <span className="env-label">Wind Speed</span>                      }}></div>

                    <span className="env-value">{telemetryData.windSpeed?.toFixed(1) || '0.0'} m/s</span>                    </div>

                  </div>                  </div>

                  {renderChart(chartData.windSpeed, 'var(--accent-cyan)', 'm/s', 'Wind Speed')}                </div>

                </div>                <div className="gyro-chart">

                  {renderChart(chartData.gyro, 'var(--accent-red)', '°/s', 'Gyro Spin Rate', false)}

                <div className="env-metric">                </div>

                  <div className="env-header">              </div>

                    <span className="env-label">Humidity</span>            </div>

                    <span className="env-value">{telemetryData.humidity?.toFixed(1) || '0.0'}%</span>          </div>

                  </div>

                  <div className="humidity-bar">        </div>

                    <div 

                      className="humidity-fill"         {/* RIGHT COLUMN - Environmental and AQI Data */}

                      style={{width: `${Math.min(telemetryData.humidity || 0, 100)}%`}}        <div className="environmental-column">

                    ></div>          

                  </div>          {/* Air Quality Index */}

                </div>          <div className="widget flight-card aqi-widget">

            <div className="widget-header">

                <div className="env-metric">              <h3 className="widget-title">Air Quality Index</h3>

                  <div className="env-header">            </div>

                    <span className="env-label">UV Index</span>            <div className="widget-content">

                    <span className="env-value">{telemetryData.uvIndex?.toFixed(1) || '0.0'}</span>              <div className="aqi-display">

                  </div>                <div className="aqi-gauge">

                  <div className={`uv-indicator uv-${                  <div className="aqi-circle">

                    (telemetryData.uvIndex || 0) <= 2 ? 'low' :                    <div className="aqi-needle" style={{

                    (telemetryData.uvIndex || 0) <= 5 ? 'moderate' :                      transform: `rotate(${((telemetryData.aqi || 45) / 100) * 180 - 90}deg)`

                    (telemetryData.uvIndex || 0) <= 7 ? 'high' :                    }}></div>

                    (telemetryData.uvIndex || 0) <= 10 ? 'very-high' : 'extreme'                    <div className="aqi-value">{Math.round(telemetryData.aqi || 45)}</div>

                  }`}>                    <div className="aqi-label">AQI</div>

                    {(telemetryData.uvIndex || 0) <= 2 ? 'Low' :                  </div>

                     (telemetryData.uvIndex || 0) <= 5 ? 'Moderate' :                </div>

                     (telemetryData.uvIndex || 0) <= 7 ? 'High' :                <div className="aqi-breakdown">

                     (telemetryData.uvIndex || 0) <= 10 ? 'Very High' : 'Extreme'}                  <div className="aqi-component">

                  </div>                    <div className="component-label">PM2.5</div>

                </div>                    <div className="component-value">{formatValue(telemetryData.pm25 || 12.5)} μg/m³</div>

              </div>                    <div className="component-bar">

            </div>                      <div className="component-fill" style={{

          </div>                        width: `${Math.min(100, (telemetryData.pm25 || 12.5) / 50 * 100)}%`,

        </div>                        background: (telemetryData.pm25 || 12.5) < 15 ? 'var(--accent-green)' : (telemetryData.pm25 || 12.5) < 35 ? 'var(--accent-orange)' : 'var(--accent-red)'

                      }}></div>

      </div>                    </div>

    </div>                  </div>

  );                  <div className="aqi-component">

};                    <div className="component-label">PM10</div>

                    <div className="component-value">{formatValue(telemetryData.pm10 || 18.2)} μg/m³</div>

export default FlightData;                    <div className="component-bar">
                      <div className="component-fill" style={{
                        width: `${Math.min(100, (telemetryData.pm10 || 18.2) / 100 * 100)}%`,
                        background: (telemetryData.pm10 || 18.2) < 25 ? 'var(--accent-green)' : (telemetryData.pm10 || 18.2) < 50 ? 'var(--accent-orange)' : 'var(--accent-red)'
                      }}></div>
                    </div>
                  </div>
                  <div className="aqi-component">
                    <div className="component-label">VOC</div>
                    <div className="component-value">{formatValue(telemetryData.voc || 0.8)} ppm</div>
                    <div className="component-bar">
                      <div className="component-fill" style={{
                        width: `${Math.min(100, (telemetryData.voc || 0.8) / 2 * 100)}%`,
                        background: (telemetryData.voc || 0.8) < 0.5 ? 'var(--accent-green)' : (telemetryData.voc || 0.8) < 1.5 ? 'var(--accent-orange)' : 'var(--accent-red)'
                      }}></div>
                    </div>
                  </div>
                  <div className="aqi-status">
                    <div className="status-label">Air Quality</div>
                    <div className={`status-value ${(telemetryData.aqi || 45) < 50 ? 'good' : (telemetryData.aqi || 45) < 100 ? 'moderate' : 'poor'}`}>
                      {(telemetryData.aqi || 45) < 50 ? 'GOOD' : (telemetryData.aqi || 45) < 100 ? 'MODERATE' : 'POOR'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* AQI Trend Charts */}
          <div className="widget flight-card aqi-charts-widget">
            <div className="widget-header">
              <h3 className="widget-title">AQI Trend Analysis</h3>
            </div>
            <div className="widget-content">
              <div className="aqi-charts">
                <div className="chart-container">
                  {renderChart(chartData.aqi, 'var(--accent-purple)', 'AQI', 'Air Quality Index')}
                </div>
              </div>
            </div>
          </div>

          {/* Particulate Matter Charts */}
          <div className="widget flight-card pm-charts-widget">
            <div className="widget-header">
              <h3 className="widget-title">Particulate Matter Analysis</h3>
            </div>
            <div className="widget-content">
              <div className="dual-chart-layout">
                <div className="chart-half">
                  {renderChart(chartData.pm25, 'var(--accent-orange)', 'μg/m³', 'PM2.5')}
                </div>
                <div className="chart-half">
                  {renderChart(chartData.pm10, 'var(--accent-red)', 'μg/m³', 'PM10')}
                </div>
              </div>
            </div>
          </div>

          {/* VOC Chart */}
          <div className="widget flight-card voc-chart-widget">
            <div className="widget-header">
              <h3 className="widget-title">Volatile Organic Compounds</h3>
            </div>
            <div className="widget-content">
              {renderChart(chartData.voc, 'var(--accent-cyan)', 'ppm', 'VOC Concentration')}
            </div>
          </div>

          {/* Environmental Data */}
          <div className="widget flight-card environmental-widget">
            <div className="widget-header">
              <h3 className="widget-title">Environmental Conditions</h3>
            </div>
            <div className="widget-content">
              <div className="env-grid">
                <div className="env-item">
                  <div className="env-icon">🌡️</div>
                  <div className="env-data">
                    <div className="env-label">Temperature</div>
                    <div className="env-value">{formatValue(telemetryData.temperature)}°C</div>
                  </div>
                </div>
                <div className="env-item">
                  <div className="env-icon">💨</div>
                  <div className="env-data">
                    <div className="env-label">Pressure</div>
                    <div className="env-value">{formatValue(telemetryData.pressure)} Pa</div>
                  </div>
                </div>
                <div className="env-item">
                  <div className="env-icon">🌫️</div>
                  <div className="env-data">
                    <div className="env-label">Humidity</div>
                    <div className="env-value">{formatValue(telemetryData.humidity || 45)}%</div>
                  </div>
                </div>
                <div className="env-item">
                  <div className="env-icon">💨</div>
                  <div className="env-data">
                    <div className="env-label">Wind Speed</div>
                    <div className="env-value">{formatValue(telemetryData.windSpeed || 5.2)} m/s</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Environmental Trend Charts */}
          <div className="widget flight-card env-charts-widget">
            <div className="widget-header">
              <h3 className="widget-title">Environmental Trends</h3>
            </div>
            <div className="widget-content">
              <div className="dual-chart-layout">
                <div className="chart-half">
                  {renderChart(chartData.humidity, 'var(--accent-blue)', '%', 'Humidity')}
                </div>
                <div className="chart-half">
                  {renderChart(chartData.windSpeed, 'var(--accent-green)', 'm/s', 'Wind Speed')}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default FlightData;
        
        {/* Flight Data Column */}
        <div className="flight-data-column">
          
          {/* Primary Flight Parameters */}
          <div className="widget flight-card primary-flight-widget">
            <div className="widget-header">
              <h3 className="widget-title">Primary Flight Parameters</h3>
            </div>
            <div className="widget-content">
              <div className="flight-parameters-grid">
                <div className="parameter-item">
                  <div className="parameter-label">Altitude</div>
                  <div className="parameter-value">{formatValue(telemetryData.altitude)} m</div>
                  <div className={`parameter-status ${getStatusClass(telemetryData.altitude, 0, 50000)}`}>MSL</div>
                </div>
                <div className="parameter-item">
                  <div className="parameter-label">Pressure</div>
                  <div className="parameter-value">{formatValue(telemetryData.pressure)} Pa</div>
                  <div className={`parameter-status ${getStatusClass(telemetryData.pressure, 50000, 110000)}`}>BMP</div>
                </div>
                <div className="parameter-item">
                  <div className="parameter-label">Velocity</div>
                  <div className="parameter-value">{formatValue(telemetryData.velocity || 0)} m/s</div>
                  <div className="parameter-status status-normal">CALC</div>
                </div>
                <div className="parameter-item">
                  <div className="parameter-label">Temperature</div>
                  <div className="parameter-value">{formatValue(telemetryData.temperature)}°C</div>
                  <div className={`parameter-status ${getStatusClass(telemetryData.temperature, -40, 85)}`}>AMB</div>
                </div>
              </div>
            </div>
          </div>

          {/* Accelerometer Data */}
          <div className="widget flight-card accelerometer-widget">
            <div className="widget-header">
              <h3 className="widget-title">Accelerometer Data</h3>
            </div>
            <div className="widget-content">
              <div className="accelerometer-grid">
                <div className="accel-axis">
                  <div className="axis-label">X-AXIS</div>
                  <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[0] || 0)} g</div>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{
                      width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[0] || 0) / 4) * 100)}%`,
                      background: 'var(--accent-blue)'
                    }}></div>
                  </div>
                </div>
                <div className="accel-axis">
                  <div className="axis-label">Y-AXIS</div>
                  <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[1] || 0)} g</div>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{
                      width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[1] || 0) / 4) * 100)}%`,
                      background: 'var(--accent-green)'
                    }}></div>
                  </div>
                </div>
                <div className="accel-axis">
                  <div className="axis-label">Z-AXIS</div>
                  <div className="axis-value">{formatValue(telemetryData.accelerometerData?.split(',')[2] || 0)} g</div>
                  <div className="axis-bar">
                    <div className="axis-fill" style={{
                      width: `${Math.min(100, Math.abs(parseFloat(telemetryData.accelerometerData?.split(',')[2] || 0) / 4) * 100)}%`,
                      background: 'var(--accent-orange)'
                    }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Gyroscope Data */}
          <div className="widget flight-card gyroscope-widget">
            <div className="widget-header">
              <h3 className="widget-title">Gyroscope Data</h3>
            </div>
            <div className="widget-content">
              <div className="gyro-data">
                <div className="gyro-item">
                  <div className="gyro-label">Spin Rate</div>
                  <div className="gyro-value">{formatValue(telemetryData.gyroSpinRate)}°/s</div>
                  <div className="gyro-gauge">
                    <div className="gyro-needle" style={{
                      transform: `rotate(${Math.min(180, Math.max(-180, (parseFloat(telemetryData.gyroSpinRate) || 0) * 2))}deg)`
                    }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Flight Statistics */}
          <div className="widget flight-card flight-stats-widget">
            <div className="widget-header">
              <h3 className="widget-title">Flight Statistics</h3>
            </div>
            <div className="widget-content">
              <div className="stats-grid">
                <div className="stat-box">
                  <div className="stat-label">Max Altitude</div>
                  <div className="stat-value">{formatValue(Math.max(parseFloat(telemetryData.altitude) || 0, 0))} m</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Flight Time</div>
                  <div className="stat-value">{telemetryData.missionTime || '00:00:00'}</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Descent Rate</div>
                  <div className="stat-value">{formatValue(telemetryData.descentRate || 0)} m/s</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Range</div>
                  <div className="stat-value">{formatValue(telemetryData.range || 0)} km</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Environmental Data Column */}
        <div className="environmental-column">
          
          {/* Air Quality Index */}
          <div className="widget flight-card aqi-widget">
            <div className="widget-header">
              <h3 className="widget-title">Air Quality Index</h3>
            </div>
            <div className="widget-content">
              <div className="aqi-display">
                <div className="aqi-gauge">
                  <div className="aqi-circle">
                    <div className="aqi-needle" style={{
                      transform: `rotate(${((telemetryData.aqi || 45) / 100) * 180 - 90}deg)`
                    }}></div>
                    <div className="aqi-value">{Math.round(telemetryData.aqi || 45)}</div>
                    <div className="aqi-label">AQI</div>
                  </div>
                </div>
                <div className="aqi-breakdown">
                  <div className="aqi-component">
                    <div className="component-label">PM2.5</div>
                    <div className="component-value">{formatValue(telemetryData.pm25 || 12.5)} μg/m³</div>
                    <div className="component-bar">
                      <div className="component-fill" style={{
                        width: `${Math.min(100, (telemetryData.pm25 || 12.5) / 50 * 100)}%`,
                        background: (telemetryData.pm25 || 12.5) < 15 ? 'var(--accent-green)' : (telemetryData.pm25 || 12.5) < 35 ? 'var(--accent-orange)' : 'var(--accent-red)'
                      }}></div>
                    </div>
                  </div>
                  <div className="aqi-component">
                    <div className="component-label">PM10</div>
                    <div className="component-value">{formatValue(telemetryData.pm10 || 18.2)} μg/m³</div>
                    <div className="component-bar">
                      <div className="component-fill" style={{
                        width: `${Math.min(100, (telemetryData.pm10 || 18.2) / 100 * 100)}%`,
                        background: (telemetryData.pm10 || 18.2) < 25 ? 'var(--accent-green)' : (telemetryData.pm10 || 18.2) < 50 ? 'var(--accent-orange)' : 'var(--accent-red)'
                      }}></div>
                    </div>
                  </div>
                  <div className="aqi-component">
                    <div className="component-label">VOC</div>
                    <div className="component-value">{formatValue(telemetryData.voc || 0.8)} ppm</div>
                    <div className="component-bar">
                      <div className="component-fill" style={{
                        width: `${Math.min(100, (telemetryData.voc || 0.8) / 2 * 100)}%`,
                        background: (telemetryData.voc || 0.8) < 0.5 ? 'var(--accent-green)' : (telemetryData.voc || 0.8) < 1.5 ? 'var(--accent-orange)' : 'var(--accent-red)'
                      }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Environmental Charts */}
          <div className="widget flight-card environmental-charts-widget">
            <div className="widget-header">
              <h3 className="widget-title">Environmental Trends</h3>
            </div>
            <div className="widget-content">
              <div className="env-charts">
                <div className="chart-container">
                  <div className="chart-title">Temperature vs Altitude</div>
                  <div className="chart-mock temp-alt-chart">
                    <div className="chart-line temp-line"></div>
                    <div className="chart-grid"></div>
                  </div>
                  <div className="chart-value">Current: {formatValue(telemetryData.temperature)}°C @ {formatValue(telemetryData.altitude)}m</div>
                </div>
                <div className="chart-container">
                  <div className="chart-title">Pressure Profile</div>
                  <div className="chart-mock pressure-chart">
                    <div className="chart-line pressure-line"></div>
                    <div className="chart-grid"></div>
                  </div>
                  <div className="chart-value">Current: {formatValue(telemetryData.pressure)} Pa</div>
                </div>
              </div>
            </div>
          </div>

          {/* AQI Trend Charts */}
          <div className="widget flight-card aqi-charts-widget">
            <div className="widget-header">
              <h3 className="widget-title">AQI Trend Analysis</h3>
            </div>
            <div className="widget-content">
              <div className="aqi-charts">
                <div className="chart-container">
                  <div className="chart-title">PM2.5 Trend</div>
                  <div className="chart-mock pm25-chart">
                    <div className="chart-line pm25-line"></div>
                    <div className="chart-grid"></div>
                  </div>
                  <div className="chart-value">Current: {formatValue(telemetryData.pm25 || 12.5)} μg/m³</div>
                </div>
                <div className="chart-container">
                  <div className="chart-title">PM10 Trend</div>
                  <div className="chart-mock pm10-chart">
                    <div className="chart-line pm10-line"></div>
                    <div className="chart-grid"></div>
                  </div>
                  <div className="chart-value">Current: {formatValue(telemetryData.pm10 || 18.2)} μg/m³</div>
                </div>
                <div className="chart-container">
                  <div className="chart-title">VOC Trend</div>
                  <div className="chart-mock voc-chart">
                    <div className="chart-line voc-line"></div>
                    <div className="chart-grid"></div>
                  </div>
                  <div className="chart-value">Current: {formatValue(telemetryData.voc || 0.8)} ppm</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default FlightData;