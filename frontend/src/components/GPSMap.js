import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icons
const currentPositionIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const landingIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Component to center map on current position when GPS data is received
const MapController = ({ telemetryData }) => {
  const map = useMap();
  const hasSetInitialView = useRef(false);

  useEffect(() => {
    if (telemetryData && telemetryData.gps && !hasSetInitialView.current) {
      const { latitude, longitude } = telemetryData.gps;
      if (latitude != null && longitude != null && latitude !== 0 && longitude !== 0) {
        map.setView([latitude, longitude], 15);
        hasSetInitialView.current = true;
      }
    }
  }, [telemetryData, map]);

  return null;
};

const GPSMap = ({ telemetryData, telemetryHistory, prediction }) => {
  const defaultZoom = 15;
  const [copiedMessage, setCopiedMessage] = React.useState('');

  // Get current position from incoming packet data - reads GPS_LATITUDE and GPS_LONGITUDE
  const currentPosition = telemetryData && 
    ((telemetryData.GPS_LATITUDE != null && telemetryData.GPS_LONGITUDE != null &&
      telemetryData.GPS_LATITUDE !== 0 && telemetryData.GPS_LONGITUDE !== 0)
      ? [telemetryData.GPS_LATITUDE, telemetryData.GPS_LONGITUDE]
      : (telemetryData.gps && telemetryData.gps.latitude != null && telemetryData.gps.longitude != null &&
         telemetryData.gps.latitude !== 0 && telemetryData.gps.longitude !== 0)
      ? [telemetryData.gps.latitude, telemetryData.gps.longitude]
      : null);

  // Function to copy Google Maps URL to clipboard
  const copyGoogleMapsURL = () => {
    if (!currentPosition) return;
    
    const [lat, lon] = currentPosition;
    const googleMapsURL = `https://www.google.com/maps?q=${lat},${lon}`;
    
    navigator.clipboard.writeText(googleMapsURL).then(() => {
      setCopiedMessage('📋 Copied!');
      setTimeout(() => setCopiedMessage(''), 2000);
    }).catch(err => {
      console.error('Failed to copy:', err);
      setCopiedMessage('❌ Failed');
      setTimeout(() => setCopiedMessage(''), 2000);
    });
  };

  // Function to open Google Maps in new tab
  const openGoogleMaps = () => {
    if (!currentPosition) return;
    
    const [lat, lon] = currentPosition;
    const googleMapsURL = `https://www.google.com/maps?q=${lat},${lon}`;
    window.open(googleMapsURL, '_blank');
  };

  // Get trajectory path from history - only include valid coordinates (reads from packet GPS data)
  const trajectoryPath = telemetryHistory
    .filter(data => {
      // Support both formats: direct GPS_LATITUDE/GPS_LONGITUDE and nested gps object
      const lat = data.GPS_LATITUDE ?? data.gps?.latitude;
      const lon = data.GPS_LONGITUDE ?? data.gps?.longitude;
      return lat != null && lon != null && lat !== 0 && lon !== 0;
    })
    .map(data => {
      const lat = data.GPS_LATITUDE ?? data.gps?.latitude;
      const lon = data.GPS_LONGITUDE ?? data.gps?.longitude;
      return [lat, lon];
    });

  // Get predicted trajectory
  const predictedPath = prediction && prediction.trajectory
    ? prediction.trajectory
        .filter(point => point.latitude != null && point.longitude != null)
        .map(point => [point.latitude, point.longitude])
    : [];

  // Get landing point
  const landingPoint = prediction && prediction.landing_point &&
    prediction.landing_point.latitude != null && prediction.landing_point.longitude != null &&
    prediction.landing_point.latitude !== 0 && prediction.landing_point.longitude !== 0
    ? [prediction.landing_point.latitude, prediction.landing_point.longitude]
    : null;

  // Default center: Bangalore, India (12.9716° N, 77.5946° E)
  const defaultCenter = [12.9716, 77.5946];
  
  // Use received position if available, otherwise center on Bangalore
  const mapCenter = currentPosition || trajectoryPath[trajectoryPath.length - 1] || defaultCenter;
  
  // Show waiting message if no GPS data
  const showWaitingMessage = !currentPosition && trajectoryPath.length === 0;

  return (
    <div className="map-container" style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
        center={mapCenter}
        zoom={showWaitingMessage ? 12 : defaultZoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        
        <MapController telemetryData={telemetryData} />

        {/* Current position marker */}
        {currentPosition && (
          <Marker position={currentPosition} icon={currentPositionIcon}>
            <Popup>
              <div>
                <strong>Current Position</strong><br />
                Lat: {currentPosition[0].toFixed(6)}<br />
                Lon: {currentPosition[1].toFixed(6)}<br />
                Alt: {(telemetryData.GPS_ALTITUDE ?? telemetryData.gps?.altitude ?? 0).toFixed(1)}m<br />
                Sats: {telemetryData.GPS_SATS ?? telemetryData.gps?.satellites ?? 'N/A'}<br />
                Time: {new Date((telemetryData.timestamp ?? Date.now() / 1000) * 1000).toLocaleTimeString()}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Trajectory path */}
        {trajectoryPath.length > 1 && (
          <Polyline
            positions={trajectoryPath}
            color="blue"
            weight={3}
            opacity={0.7}
          />
        )}

        {/* Predicted trajectory */}
        {predictedPath.length > 1 && (
          <Polyline
            positions={predictedPath}
            color="orange"
            weight={2}
            opacity={0.8}
            dashArray="5, 10"
          />
        )}

        {/* Landing point marker */}
        {landingPoint && (
          <Marker position={landingPoint} icon={landingIcon}>
            <Popup>
              <div>
                <strong>Predicted Landing</strong><br />
                Lat: {prediction.landing_point.latitude.toFixed(6)}<br />
                Lon: {prediction.landing_point.longitude.toFixed(6)}<br />
                Impact Velocity: {prediction.landing_point.impact_velocity.toFixed(1)} m/s<br />
                Flight Time: {prediction.landing_point.flight_time.toFixed(1)}s
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
      
      {/* Overlay message when waiting for GPS data */}
      {showWaitingMessage && (
        <div style={{ 
          position: 'absolute',
          top: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          background: 'rgba(0, 0, 0, 0.85)',
          padding: '10px 20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff',
          textAlign: 'center',
          color: '#fff',
          fontSize: '13px',
          fontWeight: 'bold',
          boxShadow: '0 2px 10px rgba(0, 212, 255, 0.3)'
        }}>
          📍 Waiting for GPS data from packet...
        </div>
      )}
      
      {/* Google Maps Controls */}
      {currentPosition && (
        <div style={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <button
            onClick={openGoogleMaps}
            style={{
              background: 'linear-gradient(135deg, #4285f4 0%, #34a853 100%)',
              color: 'white',
              border: 'none',
              padding: '12px 20px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 'bold',
              boxShadow: '0 3px 10px rgba(66, 133, 244, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'scale(1.05)';
              e.target.style.boxShadow = '0 5px 15px rgba(66, 133, 244, 0.6)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'scale(1)';
              e.target.style.boxShadow = '0 3px 10px rgba(66, 133, 244, 0.4)';
            }}
          >
            🗺️ Open in Google Maps
          </button>
          
          <button
            onClick={copyGoogleMapsURL}
            style={{
              background: 'rgba(0, 212, 255, 0.2)',
              color: '#00d4ff',
              border: '2px solid #00d4ff',
              padding: '10px 18px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 'bold',
              boxShadow: '0 2px 8px rgba(0, 212, 255, 0.3)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(0, 212, 255, 0.3)';
              e.target.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'rgba(0, 212, 255, 0.2)';
              e.target.style.transform = 'scale(1)';
            }}
          >
            {copiedMessage || '📋 Copy URL'}
          </button>
        </div>
      )}
    </div>
  );
};

export default GPSMap;
