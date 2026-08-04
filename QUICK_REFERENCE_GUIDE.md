# Quick Reference Guide - Ground Station Features

## 🗺️ GPS Map Location Display

**Where:** Dashboard, Flight Data, Analysis tabs  
**Data Source:** `GPS_LATITUDE` and `GPS_LONGITUDE` from incoming packets

### What You'll See:
- 🔴 **Red Marker:** Current CanSat position
- 🔵 **Blue Line:** Actual flight path (trajectory history)
- 🟠 **Orange Dashed Line:** Predicted trajectory
- 🟢 **Green Marker:** Predicted landing point

### Popup Information:
- Latitude/Longitude (6 decimal places)
- GPS Altitude
- Satellite count
- Timestamp

---

## 🎨 3D Model Visualization

**Where:** Flight Data tab  
**File:** `public/Assembly A.1_(1).stl`

### Features:
- Real-time orientation updates (pitch, roll, yaw)
- Interactive controls (mouse to rotate/zoom)
- Connection status indicator
- Displays model exactly as designed (no modifications)

---

## 📊 Enhanced Charts

**Where:** Flight Data tab

### Available Charts:
1. **Altitude** - Flight profile over time
2. **Pressure** - Atmospheric pressure changes
3. **Temperature** - Temperature variation
4. **Air Quality** - Air quality index
5. **Vertical Speed** - Ascent/descent rate
6. **Battery Voltage** - Power monitoring (3.0-4.5V scale)
7. **Acceleration** - G-forces

### Export Options:
- **CSV Export:** All telemetry data in spreadsheet format
- Click "📊 Export All Data (CSV)" button
- File named: `telemetry_charts_[timestamp].csv`

---

## 🔬 Comprehensive Analysis

**Where:** Analysis tab

### Statistics Dashboard:
- **Max Altitude** - Highest point reached
- **Avg Temperature** - Mean temperature during flight
- **Avg Pressure** - Mean atmospheric pressure
- **Flight Duration** - Total mission time
- **Ascent/Descent Rates** - Speed metrics
- **Battery Health** - Power level percentage
- **Temperature Range** - Min to max variation

### Data Quality:
- Total packets received
- Lost packets count
- Success rate (%)
- Data rate (Hz)

### Atmospheric Analysis:
- Temperature lapse rate (°C/km)
- Pressure gradient (hPa/km)
- Altitude range
- Average vertical speed

### Anomaly Detection:
- Temperature spikes (>5°C rapid change)
- Pressure anomalies (>20 hPa rapid change)
- Low battery (<3.3V)
- GPS signal loss (<4 satellites)
- High packet loss
- Severity levels: 🟢 LOW | 🟠 MEDIUM | 🔴 HIGH

---

## 🎯 Trajectory Prediction

**Where:** Analysis tab (bottom section)

### Components:

#### 1. Altitude vs Time Chart
- **Blue solid line:** Current trajectory
- **Orange dashed line:** Predicted path
- Shows descent profile and predicted landing

#### 2. GPS Trajectory Map
- Full flight path visualization
- Current position tracking
- Predicted landing location
- Wind drift consideration

#### 3. Landing Prediction Stats
- **Predicted Latitude/Longitude:** Landing coordinates
- **Impact Velocity:** Landing speed (color-coded for safety)
  - 🟢 Green: <10 m/s (safe)
  - 🟠 Orange: ≥10 m/s (high)
- **Time to Landing:** Estimated seconds remaining

#### 4. Flight Path Statistics
- Current data points used
- Predicted trajectory points generated
- Current altitude
- **Prediction Confidence:**
  - 🟢 HIGH: >20 data points
  - 🟠 MEDIUM: 10-20 points
  - 🔴 LOW: <10 points

---

## 📈 Data Flow

```
Serial Port → Backend (app.py)
    ↓
Parse Packet (data_processor.py)
    ↓
Extract Fields:
  - GPS_LATITUDE, GPS_LONGITUDE, GPS_ALTITUDE
  - PRESSURE, TEMPERATURE, VOLTAGE
  - PACKET_COUNT, timestamp
    ↓
Socket.io → Frontend (App.js)
    ↓
Components:
  - GPSMap: Display location
  - CanSat3DModel: Show orientation
  - TelemetryCharts: Plot data
  - Analysis: Calculate statistics & predict trajectory
```

---

## 🎮 Quick Actions

### To View Current Location:
1. Connect to serial port
2. Wait for GPS lock (min 4 satellites)
3. Map auto-centers on position
4. Watch trajectory build in real-time

### To Export Data:
1. Navigate to Flight Data tab
2. Scroll to charts section
3. Click "📊 Export All Data (CSV)"
4. File downloads automatically

### To Check Trajectory:
1. Navigate to Analysis tab
2. Scroll to bottom section
3. View "TRAJECTORY ANALYSIS & PREDICTION"
4. Check landing prediction confidence

### To Monitor Health:
1. Navigate to Analysis tab
2. Check statistics banner at top
3. Review anomaly detection widget
4. Monitor data quality metrics

---

## ⚠️ Important Notes

### GPS Map:
- Requires valid GPS coordinates (non-zero)
- Falls back to Bangalore if no data yet
- Minimum 4 satellites recommended for accuracy

### Trajectory Prediction:
- Needs minimum 10 data points
- Accuracy improves with more data
- Uses simple physics model (gravity + drag)
- Consider wind drift in predictions

### Chart Export:
- Exports all available data points
- CSV format compatible with Excel/Sheets
- Timestamp included in filename
- Can be imported for further analysis

### 3D Model:
- STL file must be in `/public` folder
- Orientation updates require accelerometer/gyro data
- Mouse controls: Left-drag rotate, scroll zoom

---

## 🐛 Troubleshooting

**Map not showing location:**
- Check GPS_LATITUDE and GPS_LONGITUDE in packets
- Verify values are non-zero
- Ensure minimum 4 satellites locked

**Charts not displaying:**
- Verify telemetry data is being received
- Check console for errors
- Ensure backend is connected

**3D model not loading:**
- Verify `Assembly A.1_(1).stl` exists in `/public` folder
- Check browser console for loading errors
- Try refreshing the page

**Trajectory prediction missing:**
- Need minimum 10 telemetry data points
- Check Analysis tab bottom section
- Verify altitude data is being received

**Export not working:**
- Check browser allows downloads
- Verify telemetry history has data
- Try different browser if issues persist

---

## 📞 Data Format Reference

### Packet Fields Used:
```javascript
GPS_LATITUDE      // Latitude in decimal degrees
GPS_LONGITUDE     // Longitude in decimal degrees
GPS_ALTITUDE      // GPS altitude in meters
GPS_SATS          // Number of satellites
ALTITUDE          // Barometric altitude in meters
PRESSURE          // Atmospheric pressure in hPa
TEMPERATURE       // Temperature in °C
VOLTAGE           // Battery voltage in V
PACKET_COUNT      // Packet sequence number
timestamp         // Unix timestamp
```

### Legacy Support:
Also supports nested format:
```javascript
gps.latitude
gps.longitude
gps.altitude
gps.satellites
```

---

**Last Updated:** October 21, 2025  
**Version:** 2.0 - Complete Feature Set
