import React from 'react';

const Dashboard = ({ telemetryData, telemetryHistory }) => {
  const formatValue = (value, decimals = 1) => {
    if (value === null || value === undefined || isNaN(value)) return '--';
    return Number(value).toFixed(decimals);
  };

  const getFlightPhase = () => {
    if (!telemetryData || !telemetryData.altitude) return 'STANDBY';
    const altitude = telemetryData.altitude;
    if (altitude > 1000) return 'DESCENT';
    if (altitude > 100) return 'COAST';
    if (altitude > 10) return 'ASCENT';
    return 'LAUNCH PAD';
  };

  return (
    <div style={{
      width: '100vw',
      height: 'calc(100vh - 80px)',
      padding: 'var(--gap-md)',
      overflowY: 'auto',
      overflowX: 'hidden',
      background: 'var(--primary-bg)'
    }}>
      
      {/* Header */}
      <div style={{ 
        textAlign: 'center', 
        marginBottom: 'var(--gap-xl)',
        width: '100%'
      }}>
        <h1 style={{ 
          color: 'var(--accent-cyan)', 
          fontSize: '2rem', 
          fontWeight: '700',
          marginBottom: 'var(--gap-sm)'
        }}>
          CANSAT MISSION CONTROL DASHBOARD
        </h1>
        <div style={{
          color: 'var(--text-secondary)',
          fontSize: '1rem',
          fontWeight: '500'
        }}>
          Real-time Telemetry & Mission Monitoring
        </div>
      </div>

      {/* Main Dashboard Grid - Full Width */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 'var(--gap-lg)',
        width: '100%',
        maxWidth: '1800px',
        margin: '0 auto'
      }}>

        {/* Flight Status Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Flight Status</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 'var(--gap-sm)'
            }}>
              <div className="stat-item">
                <span className="stat-label">Flight Phase</span>
                <span className="stat-value" style={{ color: 'var(--accent-orange)' }}>
                  {getFlightPhase()}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Mission Time</span>
                <span className="stat-value">{telemetryData?.missionTime || '00:00:00'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Packet Count</span>
                <span className="stat-value">{telemetryData?.packetCount || telemetryHistory.length}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Data Rate</span>
                <span className="stat-value">1 Hz</span>
              </div>
            </div>
          </div>
        </div>

        {/* Altitude Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Altitude Data</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 'var(--gap-sm)'
            }}>
              <div className="stat-item">
                <span className="stat-label">Current Alt</span>
                <span className="stat-value">{formatValue(telemetryData?.altitude)} m</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Max Alt</span>
                <span className="stat-value">
                  {formatValue(Math.max(...telemetryHistory.map(d => d.altitude || 0)))} m
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">GNSS Alt</span>
                <span className="stat-value">{formatValue(telemetryData?.gnss?.altitude)} m</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Vertical Speed</span>
                <span className="stat-value">{formatValue(telemetryData?.verticalSpeed)} m/s</span>
              </div>
            </div>
          </div>
        </div>

        {/* Environmental Data Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Environmental</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 'var(--gap-sm)'
            }}>
              <div className="stat-item">
                <span className="stat-label">Temperature</span>
                <span className="stat-value">{formatValue(telemetryData?.temperature)} °C</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Pressure</span>
                <span className="stat-value">{formatValue(telemetryData?.pressure)} hPa</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Humidity</span>
                <span className="stat-value">{formatValue(telemetryData?.humidity)} %</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Voltage</span>
                <span className="stat-value">{formatValue(telemetryData?.voltage)} V</span>
              </div>
            </div>
          </div>
        </div>

        {/* GPS Data Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">GPS Data</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 'var(--gap-sm)'
            }}>
              <div className="stat-item">
                <span className="stat-label">Latitude</span>
                <span className="stat-value">{formatValue(telemetryData?.gnss?.latitude, 6)}°</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Longitude</span>
                <span className="stat-value">{formatValue(telemetryData?.gnss?.longitude, 6)}°</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Satellites</span>
                <span className="stat-value">{telemetryData?.gnss?.satellites || 0}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">GPS Time</span>
                <span className="stat-value">
                  {telemetryData?.gnss?.time ? new Date(telemetryData.gnss.time * 1000).toTimeString().split(' ')[0] : '--:--:--'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Orientation Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Orientation</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--gap-md)'
            }}>
              {/* 3D CanSat Visualization */}
              <div style={{
                perspective: '800px',
                width: '120px',
                height: '120px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <div style={{
                  width: '60px',
                  height: '90px',
                  position: 'relative',
                  transformStyle: 'preserve-3d',
                  transform: `rotateX(${telemetryData?.orientation?.pitch || 0}deg) rotateY(${telemetryData?.orientation?.yaw || 0}deg) rotateZ(${telemetryData?.orientation?.roll || 0}deg)`,
                  transition: 'transform 0.5s ease'
                }}>
                  <div style={{
                    position: 'absolute',
                    width: '60px',
                    height: '90px',
                    background: 'linear-gradient(135deg, #cd853f, #a0522d)',
                    borderRadius: '6px',
                    border: '2px solid #8b4513',
                    boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)'
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: '5px',
                      left: '5px',
                      right: '5px',
                      height: '15px',
                      background: 'linear-gradient(135deg, #daa520, #cd853f)',
                      borderRadius: '4px 4px 8px 8px'
                    }}></div>
                    <div style={{
                      position: 'absolute',
                      bottom: '5px',
                      right: '8px',
                      width: '4px',
                      height: '4px',
                      background: telemetryData ? 'var(--accent-green)' : 'var(--accent-red)',
                      borderRadius: '50%',
                      boxShadow: `0 0 6px ${telemetryData ? 'var(--accent-green)' : 'var(--accent-red)'}`
                    }}></div>
                  </div>
                </div>
              </div>

              {/* Orientation Values */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 'var(--gap-xs)',
                width: '100%'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>PITCH</div>
                  <div style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>
                    {formatValue(telemetryData?.orientation?.pitch || 0, 1)}°
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>ROLL</div>
                  <div style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>
                    {formatValue(telemetryData?.orientation?.roll || 0, 1)}°
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>YAW</div>
                  <div style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>
                    {formatValue(telemetryData?.orientation?.yaw || 0, 1)}°
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Air Quality Index Widget */}
        <div className="widget dashboard-card aqi-charts-widget" style={{ gridColumn: 'span 2' }}>
          <div className="widget-header">
            <h3 className="widget-title">Air Quality Trends</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 'var(--gap-lg)'
            }}>
              {/* PM2.5 Chart */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-sm)' }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textAlign: 'center', fontWeight: '600' }}>
                  PM2.5 Trend
                </div>
                <div style={{
                  height: '80px',
                  position: 'relative',
                  background: 'var(--tertiary-bg)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    width: '70%',
                    height: '2px',
                    background: 'var(--accent-green)',
                    borderRadius: '1px',
                    transform: 'skewX(-5deg)'
                  }}></div>
                </div>
                <div style={{
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  textAlign: 'center',
                  fontWeight: '600'
                }}>
                  Current: {formatValue(telemetryData?.pm25 || 12.5)} µg/m³
                </div>
              </div>

              {/* PM10 Chart */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-sm)' }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textAlign: 'center', fontWeight: '600' }}>
                  PM10 Trend
                </div>
                <div style={{
                  height: '80px',
                  position: 'relative',
                  background: 'var(--tertiary-bg)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    width: '65%',
                    height: '2px',
                    background: 'var(--accent-orange)',
                    borderRadius: '1px',
                    transform: 'skewX(-8deg)'
                  }}></div>
                </div>
                <div style={{
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  textAlign: 'center',
                  fontWeight: '600'
                }}>
                  Current: {formatValue(telemetryData?.pm10 || 28.3)} µg/m³
                </div>
              </div>

              {/* VOC Chart */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap-sm)' }}>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', textAlign: 'center', fontWeight: '600' }}>
                  VOC Trend
                </div>
                <div style={{
                  height: '80px',
                  position: 'relative',
                  background: 'var(--tertiary-bg)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    width: '60%',
                    height: '2px',
                    background: 'var(--accent-cyan)',
                    borderRadius: '1px',
                    transform: 'skewX(-3deg)'
                  }}></div>
                </div>
                <div style={{
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  textAlign: 'center',
                  fontWeight: '600'
                }}>
                  Current: {formatValue(telemetryData?.voc || 0.8)} ppm
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* System Health Widget */}
        <div className="widget dashboard-card system-health-widget">
          <div className="widget-header">
            <h3 className="widget-title">System Health</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'flex',
              gap: 'var(--gap-lg)',
              alignItems: 'center'
            }}>
              <div style={{
                flex: 1,
                display: 'flex',
                justifyContent: 'center'
              }}>
                <div style={{
                  width: '70px',
                  height: '70px',
                  border: '4px solid var(--tertiary-bg)',
                  borderRadius: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  background: 'radial-gradient(circle, var(--secondary-bg), var(--tertiary-bg))'
                }}>
                  <div style={{
                    fontSize: '1.1rem',
                    fontWeight: '700',
                    color: 'var(--accent-cyan)'
                  }}>
                    98%
                  </div>
                  <div style={{
                    fontSize: '0.6rem',
                    color: 'var(--text-secondary)',
                    fontWeight: '600'
                  }}>
                    HEALTH
                  </div>
                </div>
              </div>

              <div style={{
                flex: 2,
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--gap-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-sm)' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: '60px' }}>
                    Battery
                  </div>
                  <div style={{
                    flex: 1,
                    height: '5px',
                    background: 'var(--tertiary-bg)',
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: '85%',
                      background: 'var(--accent-green)',
                      borderRadius: '3px',
                      transition: 'width 0.3s ease'
                    }}></div>
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    color: 'var(--accent-cyan)',
                    fontFamily: 'var(--font-mono)',
                    minWidth: '35px',
                    textAlign: 'right'
                  }}>
                    85%
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-sm)' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: '60px' }}>
                    Signal
                  </div>
                  <div style={{
                    flex: 1,
                    height: '5px',
                    background: 'var(--tertiary-bg)',
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: '92%',
                      background: 'var(--accent-cyan)',
                      borderRadius: '3px',
                      transition: 'width 0.3s ease'
                    }}></div>
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    color: 'var(--accent-cyan)',
                    fontFamily: 'var(--font-mono)',
                    minWidth: '35px',
                    textAlign: 'right'
                  }}>
                    92%
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--gap-sm)' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: '60px' }}>
                    Memory
                  </div>
                  <div style={{
                    flex: 1,
                    height: '5px',
                    background: 'var(--tertiary-bg)',
                    borderRadius: '3px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      height: '100%',
                      width: '67%',
                      background: 'var(--accent-orange)',
                      borderRadius: '3px',
                      transition: 'width 0.3s ease'
                    }}></div>
                  </div>
                  <div style={{
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    color: 'var(--accent-cyan)',
                    fontFamily: 'var(--font-mono)',
                    minWidth: '35px',
                    textAlign: 'right'
                  }}>
                    67%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Command Terminal Widget */}
        <div className="widget dashboard-card">
          <div className="widget-header">
            <h3 className="widget-title">Command Terminal</h3>
          </div>
          <div className="widget-content">
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              height: '200px'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: 'var(--gap-xs) var(--gap-sm)',
                background: 'var(--primary-bg)',
                borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                border: '1px solid var(--border-color)',
                borderBottom: 'none'
              }}>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-cyan)',
                  fontSize: '0.7rem',
                  fontWeight: '600'
                }}>
                  Mission Terminal
                </div>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-green)',
                  fontSize: '0.6rem',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  padding: '1px 4px',
                  background: 'rgba(76, 175, 80, 0.2)',
                  border: '1px solid var(--accent-green)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  ACTIVE
                </div>
              </div>

              <div style={{
                flex: 1,
                padding: 'var(--gap-sm)',
                background: 'var(--primary-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: '0 0 var(--radius-sm) var(--radius-sm)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                lineHeight: 1.3,
                overflowY: 'auto',
                maxHeight: '150px'
              }}>
                <div style={{ 
                  color: 'var(--accent-cyan)', 
                  marginBottom: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--gap-xs)'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>15:32:15</span>
                  <span>CMD: START_TELEMETRY</span>
                </div>
                <div style={{ 
                  color: 'var(--accent-orange)', 
                  marginBottom: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--gap-xs)'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>15:32:16</span>
                  <span>ACK: Telemetry stream started</span>
                </div>
                <div style={{ 
                  color: 'var(--accent-cyan)', 
                  marginBottom: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--gap-xs)'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>15:32:17</span>
                  <span>PKT: Receiving data packets...</span>
                </div>
                <div style={{ 
                  color: 'var(--accent-green)', 
                  marginBottom: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--gap-xs)'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>15:32:18</span>
                  <span>SYS: All systems nominal</span>
                </div>
                <div style={{ 
                  color: 'var(--accent-cyan)', 
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--gap-xs)'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>15:32:19</span>
                  <span>></span>
                  <span style={{ 
                    color: 'var(--accent-cyan)', 
                    animation: 'blink 1s infinite',
                    fontWeight: 'bold'
                  }}>_</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;