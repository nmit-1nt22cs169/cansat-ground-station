#!/usr/bin/env python3
"""
Socket-based Telemetry Simulator
Sends simulated CanSat data directly through Socket.IO without requiring serial ports
"""

import time
import random
import math
from datetime import datetime
from flask import Flask
from flask_socketio import SocketIO, emit
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

class SocketTelemetrySimulator:
    def __init__(self):
        self.time_start = time.time()
        self.packet_count = 0
        self.altitude = 1000.0
        self.velocity_z = -10.0
        self.lat_base = 12.9716  # Bangalore coordinates
        self.lon_base = 77.5946
        self.team_id = "2024ASI-CANSAT-067"
        self.flight_states = ["BOOT", "IDLE", "LAUNCH_DETECT", "ASCENT", "DESCENT", "RECOVERY"]
        self.current_state_index = 4  # Start in DESCENT
        
        # Orientation
        self.pitch = 0.0
        self.roll = 0.0
        self.yaw = 0.0
        
    def generate_packet(self):
        """Generate a realistic telemetry packet"""
        elapsed_time = time.time() - self.time_start
        self.packet_count += 1
        
        # Update altitude with physics
        dt = 1.0
        self.velocity_z += -9.81 * dt  # Gravity
        drag = 0.1 * self.velocity_z * abs(self.velocity_z)
        self.velocity_z += drag * dt
        self.altitude += self.velocity_z * dt
        
        if self.altitude < 0:
            self.altitude = 0
            self.velocity_z = 0
            self.current_state_index = 5  # RECOVERY
        
        # Parachute deployment
        if self.altitude < 500 and self.current_state_index == 4:
            self.velocity_z *= 0.3  # Parachute slows descent
        
        # GPS drift based on wind
        lat_drift = random.uniform(-0.0001, 0.0001)
        lon_drift = random.uniform(-0.0001, 0.0001)
        gps_lat = self.lat_base + lat_drift
        gps_lon = self.lon_base + lon_drift
        
        # Orientation (slight random motion)
        self.pitch += random.uniform(-2, 2)
        self.roll += random.uniform(-2, 2)
        self.yaw += random.uniform(-5, 5)
        self.pitch = max(-180, min(180, self.pitch))
        self.roll = max(-180, min(180, self.roll))
        self.yaw = (self.yaw + 180) % 360 - 180
        
        # Pressure (from altitude)
        pressure = 101.325 * math.exp(-self.altitude / 8500)  # kPa
        
        # Temperature (decreases with altitude)
        temperature = 25.0 - (self.altitude / 150.0) + random.uniform(-2, 2)
        
        # Battery voltage (slowly decreasing)
        voltage = 7.4 - (elapsed_time / 600.0) * 0.5 + random.uniform(-0.05, 0.05)
        voltage = max(6.0, voltage)
        
        # GPS satellites
        gps_sats = random.randint(6, 12)
        
        # Accelerometer and gyroscope
        accel = f"{random.uniform(-2, 2):.2f},{random.uniform(-2, 2):.2f},{random.uniform(-12, -8):.2f}"
        gyro = f"{self.pitch:.2f},{self.roll:.2f},{self.yaw:.2f}"
        
        # Mission time
        mission_time = time.strftime('%H:%M:%S', time.gmtime(elapsed_time))
        
        # GPS time
        gps_time = datetime.now().strftime('%H:%M:%S')
        
        # Flight state
        state = self.flight_states[self.current_state_index]
        
        # Build packet string in correct format:
        # TEAM_ID,MISSION_TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,
        # GPS_TIME,GPS_ALT,GPS_LAT,GPS_LON,GPS_SATS,
        # ACCEL_X,ACCEL_Y,ACCEL_Z,GYRO_X,GYRO_Y,GYRO_Z,STATE,OPTIONAL
        packet = (
            f"{self.team_id},"
            f"{mission_time},"
            f"{self.packet_count},"
            f"{self.altitude:.2f},"
            f"{pressure:.2f},"
            f"{temperature:.2f},"
            f"{voltage:.2f},"
            f"{gps_time},"
            f"{self.altitude:.2f},"
            f"{gps_lat:.6f},"
            f"{gps_lon:.6f},"
            f"{gps_sats},"
            f"{accel},"
            f"{gyro},"
            f"{state},"
            f"OK"
        )
        
        return packet
    
    def run(self):
        """Start sending simulated data"""
        print("=" * 60)
        print("🚀 Socket-Based Telemetry Simulator Started")
        print("=" * 60)
        print(f"Team ID: {self.team_id}")
        print(f"Starting altitude: {self.altitude:.2f}m")
        print(f"Socket.IO server: http://localhost:5000")
        print("=" * 60)
        print("\nSending telemetry packets every 1 second...")
        print("Press Ctrl+C to stop\n")
        
        @socketio.on('connect')
        def handle_connect():
            print(f"✅ Client connected")
        
        @socketio.on('disconnect')
        def handle_disconnect():
            print(f"❌ Client disconnected")
        
        def background_simulation():
            while True:
                packet = self.generate_packet()
                
                # Parse packet into structured data
                # Format: TEAM_ID,MISSION_TIME,PACKET_COUNT,ALT,PRESSURE,TEMP,VOLTAGE,
                # GPS_TIME,GPS_ALT,GPS_LAT,GPS_LON,GPS_SATS,
                # ACCEL_X,ACCEL_Y,ACCEL_Z,GYRO_X,GYRO_Y,GYRO_Z,STATE,OPTIONAL
                fields = packet.split(',')
                telemetry_data = {
                    'teamId': fields[0],
                    'missionTime': fields[1],
                    'packetCount': int(fields[2]),
                    'altitude': float(fields[3]),
                    'pressure': float(fields[4]),
                    'temperature': float(fields[5]),
                    'voltage': float(fields[6]),
                    'gpsTime': fields[7],
                    'gpsAltitude': float(fields[8]),
                    'gpsLatitude': float(fields[9]),
                    'gpsLongitude': float(fields[10]),
                    'gpsSatellites': int(fields[11]),
                    'accelX': float(fields[12]),
                    'accelY': float(fields[13]),
                    'accelZ': float(fields[14]),
                    'gyroX': float(fields[15]),
                    'gyroY': float(fields[16]),
                    'gyroZ': float(fields[17]),
                    'pitch': float(fields[15]),  # Use gyro X as pitch
                    'roll': float(fields[16]),   # Use gyro Y as roll
                    'yaw': float(fields[17]),    # Use gyro Z as yaw
                    'flightState': fields[18],
                    'timestamp': datetime.now().isoformat(),
                    'raw': packet
                }
                
                # Emit to all connected clients with correct event name
                socketio.emit('telemetry_update', telemetry_data)
                
                print(f"📡 Packet #{self.packet_count}: ALT={self.altitude:.1f}m, "
                      f"TEMP={telemetry_data['TEMPERATURE']:.1f}°C, STATE={telemetry_data['STATE']}")
                
                time.sleep(1)
        
        # Start background simulation
        socketio.start_background_task(background_simulation)
        
        # Run Flask-SocketIO server on port 5000 (same as main backend)
        socketio.run(app, host='0.0.0.0', port=5000, debug=False)

if __name__ == '__main__':
    try:
        simulator = SocketTelemetrySimulator()
        simulator.run()
    except KeyboardInterrupt:
        print("\n\n🛑 Simulation stopped by user")
    except Exception as e:
        print(f"\n❌ Error: {e}")
