# CanSat Ground Station Telemetry Interface

<div align="center">

![CanSat](https://img.shields.io/badge/CanSat-2025-blue)
![Python](https://img.shields.io/badge/Python-3.8+-green)
![React](https://img.shields.io/badge/React-18.2-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)

**Real-time Telemetry Monitoring System for CanSat Competition**

[Features](#features) • [Installation](#installation) • [Usage](#usage) • [Documentation](#documentation)

</div>

---

## 🚀 Overview

A comprehensive Ground Station software for monitoring and analyzing CanSat telemetry data in real-time. Built with React (frontend) and Flask (backend), featuring 3D visualization, GPS tracking, and advanced data analysis.

**Team ID:** 2024-ASI-CANSAT-067  
**Mission:** NMIT SAT-M1  
**Competition:** CanSat 2025

---

## ✨ Features

### 📊 Dashboard
- **Real-time Telemetry Display** - Live sensor data updates
- **3D CanSat Model** - Interactive 3D visualization with orientation tracking
- **GPS Map Integration** - Live flight path with Google Maps export
- **Quick Stats** - Altitude, Temperature, Pressure, Voltage
- **Terminal Log** - Real-time event logging with download capability

### 📈 Flight Data Analysis
- **12 Comprehensive Charts**
  - Altitude vs Time
  - Flight Software State
  - GNSS Trajectory & Altitude
  - Accelerometer Data (X, Y, Z + Magnitude)
  - Packet Count Tracking
  - And more...
- **Data Export** - Excel/CSV format (CanSat competition compliant)
- **Chart Export** - Save individual charts as images

### 🔬 System Analysis
- **Packet Statistics** - Success rate, data rate, lost packets
- **Anomaly Detection** - Temperature, pressure, voltage alerts
- **Landing Prediction** - Estimated landing time and coordinates
- **Trajectory Analysis** - Real-time descent rate calculation

### 🛰️ GPS & Navigation
- **Dual Altitude Tracking** - Sensor + GNSS altitude comparison
- **Google Maps Integration** - One-click URL copy for current position
- **Flight Path Visualization** - Complete trajectory mapping
- **Satellite Count** - GNSS signal quality monitoring

---

## 🖥️ System Architecture

```
Ground Station/
├── backend/                 # Flask API Server
│   ├── app.py              # Main application
│   ├── serial_handler.py   # Serial communication
│   ├── data_processor.py   # Telemetry processing
│   ├── voltage_simulator.py # Battery simulation
│   ├── telemetry_analyzer.py # Data analysis
│   └── requirements.txt    # Python dependencies
│
├── frontend/               # React Application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # Socket context
│   │   └── App.js         # Main app
│   ├── public/
│   │   └── cansat-model.stl # 3D model file
│   └── package.json       # Node dependencies
│
└── README.md
```

---

## 📋 Prerequisites

- **Python** 3.8 or higher
- **Node.js** 14.x or higher
- **npm** 6.x or higher
- **Serial Port** (COM8 at 9600 baud by default)

---

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/cansat-ground-station.git
cd cansat-ground-station
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

---

## 🚀 Usage

### Option 1: Run Separately

**Terminal 1 - Backend:**
```bash
cd backend
python app.py
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

### Option 2: Windows Batch Files

```bash
# Start backend only
start.bat

# Start both backend and frontend
setup.bat
```

### Access the Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000

---

## 📡 Serial Configuration

Default settings:
- **Port:** COM8
- **Baud Rate:** 9600

Change via the Connection Control panel in the UI or modify defaults in:
- `frontend/src/components/ConnectionControl.js`
- `frontend/src/App.js`

---

## 📦 Data Format

### Telemetry Packet Structure
```
TEAM_ID,MISSION_TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,
GPS_LAT,GPS_LON,GPS_TIME,GPS_ALT,GPS_SATS,ACCEL_X,ACCEL_Y,ACCEL_Z,
GYRO_SPIN,FLIGHT_STATE,MISSION_STATE,PARACHUTE_STATE
```

See `PACKET_FORMAT_REFERENCE.md` for detailed specifications.

---

## 🎯 Key Technologies

### Backend
- Flask 2.3.3 - Web framework
- Flask-SocketIO 5.3.6 - WebSocket support
- PySerial 3.5 - Serial communication
- Pandas 2.0.3 - Data processing
- NumPy 1.24.3 - Numerical operations

### Frontend
- React 18.2.0 - UI framework
- Recharts 2.7.2 - Data visualization
- React Three Fiber 8.13.0 - 3D rendering
- Leaflet 1.9.4 - Map integration
- Socket.IO Client 4.7.2 - Real-time updates
- XLSX 0.18.5 - Excel export

---

## 📚 Documentation

- [Installation Guide](INSTALLATION_GUIDE.md) - Detailed setup instructions
- [Quick Start](QUICK_START.md) - Get started quickly
- [Serial Connection Guide](SERIAL_CONNECTION_GUIDE.md) - Serial port setup
- [Packet Format Reference](PACKET_FORMAT_REFERENCE.md) - Data structure
- [Implementation Summary](IMPLEMENTATION_SUMMARY_v2.md) - Technical details

---

## 🎨 UI Screenshots

### Dashboard
- Real-time telemetry monitoring
- 3D CanSat visualization
- GPS tracking map
- Live terminal logs

### Flight Data
- 12 comprehensive charts
- Excel/CSV export
- Individual chart image export
- Sensor vs GNSS altitude comparison

### Analysis
- System performance metrics
- Packet statistics
- Anomaly detection
- Landing prediction

---

## 🔄 Features Implemented

✅ Real-time serial data reception  
✅ WebSocket communication  
✅ 3D CanSat model visualization  
✅ GPS mapping with Google Maps integration  
✅ Voltage simulation (7.9V → 3.5V over 2 hours)  
✅ Telemetry analysis and anomaly detection  
✅ Landing prediction algorithm  
✅ Data export (Excel/CSV)  
✅ Chart image export  
✅ Download terminal logs  
✅ Auto-start mission timer on connect  

---

## 🛠️ Troubleshooting

### Backend Issues
```bash
# Check Python version
python --version

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

### Frontend Issues
```bash
# Clear cache and reinstall
npm cache clean --force
rm -rf node_modules
npm install
```

### Port Conflicts
- Backend uses port **5000**
- Frontend uses port **3000**
- Ensure these ports are available

---

## 🤝 Contributing

This is a competition project. For collaboration:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 👥 Team

**2024-ASI-CANSAT-067**  
NMIT SAT-M1 Mission  
CanSat Competition 2025

---

## 🙏 Acknowledgments

- CanSat Competition Organizers
- NMIT Aerospace Department
- Open-source community for libraries and tools

---

<div align="center">

**Made with ❤️ for CanSat 2025**

[⬆ Back to Top](#cansat-ground-station-telemetry-interface)

</div>
