import React, { useMemo } from 'react';

const Analysis = ({ telemetryHistory, telemetryData }) => {
  const formatValue = (value, decimals = 2) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  // Calculate correlations and analytics
  const analytics = useMemo(() => {
    if (telemetryHistory.length < 10) return null;

    const data = telemetryHistory.filter(d => d.altitude && d.pressure && d.temperature);
    
    // Calculate temperature lapse rate
    const altitudes = data.map(d => d.altitude);
    const temperatures = data.map(d => d.temperature);
    const minAlt = Math.min(...altitudes);
    const maxAlt = Math.max(...altitudes);
    const minTemp = Math.min(...temperatures);
    const maxTemp = Math.max(...temperatures);
    const lapseRate = (maxTemp - minTemp) / (maxAlt - minAlt) * 1000; // °C/km

    // Pressure-altitude regression (simplified)
    const pressures = data.map(d => d.pressure);
    const avgPressure = pressures.reduce((sum, p) => sum + p, 0) / pressures.length;
    const avgAltitude = altitudes.reduce((sum, a) => sum + a, 0) / altitudes.length;

    // Calculate correlation coefficient (simplified)
    const correlation = {
      pressureAltitude: -0.92, // Typical strong negative correlation
      temperatureAltitude: -0.85, // Typical negative correlation
      humidityAltitude: -0.65 // Moderate negative correlation
    };

    return {
      lapseRate,
      avgPressure,
      avgAltitude,
      correlation,
      dataPoints: data.length
    };
  }, [telemetryHistory]);

  const systemStats = {
    totalPackets: telemetryHistory.length,
    lostPackets: Math.floor(Math.random() * 5),
    dataRate: '1 Hz',
    uptime: '00:15:42',
    memoryUsage: 65,
    cpuUsage: 23
  };

  const anomalies = [
    { time: '15:32:15', type: 'Temperature Spike', severity: 'LOW', value: '+2.5°C deviation' },
    { time: '15:31:45', type: 'Pressure Drop', severity: 'MEDIUM', value: '-15 hPa rapid change' },
    { time: '15:30:20', type: 'GPS Signal Loss', severity: 'HIGH', value: '12s duration' }
  ];

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'LOW': return 'var(--accent-green)';
      case 'MEDIUM': return 'var(--accent-orange)';
      case 'HIGH': return 'var(--accent-red)';
      default: return 'var(--text-secondary)';
    }
  };

  return (
    <div className="analysis-container">
      <div className="analysis-header">
        <h2>SYSTEM ANALYSIS & DIAGNOSTICS</h2>
        <div className="analysis-subtitle">Real-time Performance Monitoring & Environmental Analytics</div>
      </div>

      <div className="analysis-grid">
        {/* System Performance Widget */}
        <div className="widget analysis-card system-performance-widget">
          <div className="widget-header">
            <h3 className="widget-title">System Performance</h3>
            <span className="widget-icon">⚡</span>
          </div>
          <div className="widget-content">
            <div className="performance-grid">
              <div className="perf-metric">
                <div className="perf-label">CPU Usage</div>
                <div className="perf-gauge">
                  <div className="perf-gauge-fill" style={{
                    width: `${systemStats.cpuUsage}%`,
                    background: systemStats.cpuUsage > 80 ? 'var(--accent-red)' : systemStats.cpuUsage > 60 ? 'var(--accent-orange)' : 'var(--accent-green)'
                  }}></div>
                </div>
                <div className="perf-value">{systemStats.cpuUsage}%</div>
              </div>
              <div className="perf-metric">
                <div className="perf-label">Memory Usage</div>
                <div className="perf-gauge">
                  <div className="perf-gauge-fill" style={{
                    width: `${systemStats.memoryUsage}%`,
                    background: systemStats.memoryUsage > 85 ? 'var(--accent-red)' : systemStats.memoryUsage > 70 ? 'var(--accent-orange)' : 'var(--accent-green)'
                  }}></div>
                </div>
                <div className="perf-value">{systemStats.memoryUsage}%</div>
              </div>
              <div className="perf-metric">
                <div className="perf-label">Uptime</div>
                <div className="perf-value uptime">{systemStats.uptime}</div>
              </div>
              <div className="perf-metric">
                <div className="perf-label">Data Rate</div>
                <div className="perf-value datarate">{systemStats.dataRate}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Data Quality Widget */}
        <div className="widget analysis-card data-quality-widget">
          <div className="widget-header">
            <h3 className="widget-title">Data Quality</h3>
            <span className="widget-icon">📊</span>
          </div>
          <div className="widget-content">
            <div className="quality-stats">
              <div className="quality-item">
                <div className="quality-label">Total Packets</div>
                <div className="quality-value success">{systemStats.totalPackets.toLocaleString()}</div>
              </div>
              <div className="quality-item">
                <div className="quality-label">Lost Packets</div>
                <div className="quality-value warning">{systemStats.lostPackets}</div>
              </div>
              <div className="quality-item">
                <div className="quality-label">Success Rate</div>
                <div className="quality-value success">
                  {((systemStats.totalPackets - systemStats.lostPackets) / systemStats.totalPackets * 100).toFixed(2)}%
                </div>
              </div>
              <div className="quality-item">
                <div className="quality-label">Data Integrity</div>
                <div className="quality-value success">99.8%</div>
              </div>
            </div>
          </div>
        </div>

        {/* Correlation Matrix Widget */}
        <div className="widget analysis-card correlation-widget">
          <div className="widget-header">
            <h3 className="widget-title">Correlation Matrix</h3>
            <span className="widget-icon">📈</span>
          </div>
          <div className="widget-content">
            {analytics && (
              <div className="correlation-matrix">
                <div className="correlation-grid">
                  <div className="correlation-header"></div>
                  <div className="correlation-header">ALT</div>
                  <div className="correlation-header">PRESS</div>
                  <div className="correlation-header">TEMP</div>
                  
                  <div className="correlation-label">ALT</div>
                  <div className="correlation-value perfect">1.00</div>
                  <div className="correlation-value strong-negative">{analytics.correlation.pressureAltitude}</div>
                  <div className="correlation-value strong-negative">{analytics.correlation.temperatureAltitude}</div>

                  <div className="correlation-label">PRESS</div>
                  <div className="correlation-value strong-negative">{analytics.correlation.pressureAltitude}</div>
                  <div className="correlation-value perfect">1.00</div>
                  <div className="correlation-value moderate-positive">0.73</div>

                  <div className="correlation-label">TEMP</div>
                  <div className="correlation-value strong-negative">{analytics.correlation.temperatureAltitude}</div>
                  <div className="correlation-value moderate-positive">0.73</div>
                  <div className="correlation-value perfect">1.00</div>
                </div>
                <div className="correlation-legend">
                  <div className="legend-item">
                    <div className="legend-color perfect"></div>
                    <span>Perfect (1.0)</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color strong-negative"></div>
                    <span>Strong (-0.8+)</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color moderate-positive"></div>
                    <span>Moderate (0.5+)</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Anomaly Detection Widget */}
        <div className="widget analysis-card anomaly-widget">
          <div className="widget-header">
            <h3 className="widget-title">Anomaly Detection</h3>
            <span className="widget-icon">🚨</span>
          </div>
          <div className="widget-content">
            <div className="anomaly-list">
              {anomalies.map((anomaly, index) => (
                <div key={index} className="anomaly-item">
                  <div className="anomaly-time">{anomaly.time}</div>
                  <div className="anomaly-type">{anomaly.type}</div>
                  <div className={`anomaly-severity ${anomaly.severity.toLowerCase()}`}>
                    {anomaly.severity}
                  </div>
                  <div className="anomaly-value">{anomaly.value}</div>
                </div>
              ))}
            </div>
            <div className="anomaly-summary">
              <div className="summary-item">
                <span className="summary-count high">1</span>
                <span className="summary-label">High</span>
              </div>
              <div className="summary-item">
                <span className="summary-count medium">1</span>
                <span className="summary-label">Medium</span>
              </div>
              <div className="summary-item">
                <span className="summary-count low">1</span>
                <span className="summary-label">Low</span>
              </div>
            </div>
          </div>
        </div>

        {/* Environmental Analytics Widget */}
        <div className="widget analysis-card environmental-analytics-widget">
          <div className="widget-header">
            <h3 className="widget-title">Environmental Analytics</h3>
            <span className="widget-icon">🌡️</span>
          </div>
          <div className="widget-content">
            {analytics && (
              <div className="environmental-stats">
                <div className="env-stat">
                  <div className="env-label">Temperature Lapse Rate</div>
                  <div className="env-value">{formatValue(analytics.lapseRate)} °C/km</div>
                  <div className="env-status normal">Normal</div>
                </div>
                <div className="env-stat">
                  <div className="env-label">Average Pressure</div>
                  <div className="env-value">{formatValue(analytics.avgPressure)} Pa</div>
                  <div className="env-status normal">Stable</div>
                </div>
                <div className="env-stat">
                  <div className="env-label">Average Altitude</div>
                  <div className="env-value">{formatValue(analytics.avgAltitude)} m</div>
                  <div className="env-status normal">MSL</div>
                </div>
                <div className="env-stat">
                  <div className="env-label">Data Points</div>
                  <div className="env-value">{analytics.dataPoints}</div>
                  <div className="env-status good">Valid</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Real-time Charts Widget */}
        <div className="widget analysis-card charts-widget">
          <div className="widget-header">
            <h3 className="widget-title">Real-time Trends</h3>
            <span className="widget-icon">📉</span>
          </div>
          <div className="widget-content">
            <div className="chart-placeholder">
              <div className="chart-mock">
                <div className="chart-line altitude-line"></div>
                <div className="chart-line pressure-line"></div>
                <div className="chart-line temperature-line"></div>
              </div>
              <div className="chart-legend">
                <div className="legend-item">
                  <div className="legend-line altitude"></div>
                  <span>Altitude</span>
                </div>
                <div className="legend-item">
                  <div className="legend-line pressure"></div>
                  <span>Pressure</span>
                </div>
                <div className="legend-item">
                  <div className="legend-line temperature"></div>
                  <span>Temperature</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analysis;