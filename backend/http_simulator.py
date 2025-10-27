#!/usr/bin/env python3
"""
HTTP-based Telemetry Simulator
Sends simulated CanSat data directly to backend API without requiring serial ports
"""

import time
import random
import math
import requests
from datetime import datetime

class HTTPTelemetrySimulator:
    def __init__(self, backend_url='http://localhost:5000'):
        self.backend_url = backend_url
        self.time_start = time.time()
        self.packet_count = 0
        self.altitude = 1000.0
        self.velocity_z = -10.0
        self.lat_base = 12.9716  # Bangalore coordinates
        self.lon_base = 77.5946
        self.team_id = "2024-ASI-CANSAT-067"
        self.flight_states = ["PREFLIGHT", "LAUNCH", "ASCENT", "DESCENT", "LANDING", "LANDED"]
        self.mission_states = ["STANDBY", "ACTIVE", "RECOVERY", "COMPLETE"]
        self.parachute_states = ["NOT_DEPLOYED", "DEPLOYED"]
        self.current_state_index = 3  # Start in DESCENT
        self.mission_state_index = 1  # ACTIVE
        self.parachute_deployed = False
        
        # Orientation
        self.pitch = 0.0
        self.roll = 0.0
        self.yaw = 0.0
        self.gyro_spin_rate = 0.0
        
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
            self.current_state_index = 5  # LANDED
            self.mission_state_index = 2  # RECOVERY
        
        # Parachute deployment at 500m
        if self.altitude < 500 and not self.parachute_deployed:
            self.velocity_z *= 0.3  # Parachute slows descent
            self.parachute_deployed = True
            self.current_state_index = 4  # LANDING
        
        # Update mission state based on altitude
        if self.altitude < 100:
            self.mission_state_index = 2  # RECOVERY
        elif self.altitude == 0:
            self.mission_state_index = 3  # COMPLETE
        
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
        
        # Gyro spin rate
        self.gyro_spin_rate = random.uniform(-50, 50)
        
        # Pressure (from altitude)
        pressure = 101.325 * math.exp(-self.altitude / 8500)  # kPa
        
        # Temperature (decreases with altitude)
        temperature = 25.0 - (self.altitude / 150.0) + random.uniform(-2, 2)
        
        # Battery voltage (slowly decreasing)
        voltage = 7.4 - (elapsed_time / 600.0) * 0.5 + random.uniform(-0.05, 0.05)
        voltage = max(6.0, voltage)
        
        # GPS satellites
        gps_sats = random.randint(6, 12)
        
        # Accelerometer (m/s²)
        accel_x = random.uniform(-2, 2)
        accel_y = random.uniform(-2, 2)
        accel_z = random.uniform(-12, -8)
        
        # Gyroscope (°/s)
        gyro_x = random.uniform(-10, 10)
        gyro_y = random.uniform(-10, 10)
        gyro_z = random.uniform(-10, 10)
        
        # Mission time in seconds (starting from 0)
        mission_time_seconds = int(elapsed_time)
        
        # GPS time
        gps_time = datetime.now().strftime('%H:%M:%S')
        
        # Flight state
        flight_state = self.flight_states[self.current_state_index]
        mission_state = self.mission_states[self.mission_state_index]
        parachute_state = self.parachute_states[1 if self.parachute_deployed else 0]
        
        # Build packet string - Backend expects OLD format with separate fields:
        # TEAM_ID,MISSION_TIME,PACKET_COUNT,ALTITUDE,PRESSURE,TEMP,VOLTAGE,
        # GPS_TIME,GPS_ALTITUDE,GPS_LATITUDE,GPS_LONGITUDE,GPS_SATS,
        # ACCEL_X,ACCEL_Y,ACCEL_Z,GYRO_X,GYRO_Y,GYRO_Z,FLIGHT_STATE,OPTIONAL
        packet = (
            f"{self.team_id},"
            f"{mission_time_seconds},"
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
            f"{accel_x:.3f},"
            f"{accel_y:.3f},"
            f"{accel_z:.3f},"
            f"{gyro_x:.3f},"
            f"{gyro_y:.3f},"
            f"{gyro_z:.3f},"
            f"{flight_state},"
            f"{parachute_state}"
        )
        
        return packet, temperature, flight_state, parachute_state
    
    def run(self):
        """Start sending simulated data via HTTP"""
        print("=" * 60)
        print("🚀 HTTP-Based Telemetry Simulator Started")
        print("=" * 60)
        print(f"Team ID: {self.team_id}")
        print(f"Starting altitude: {self.altitude:.2f}m")
        print(f"Backend API: {self.backend_url}/api/simulate/packet")
        print("=" * 60)
        print("\nSending telemetry packets every 1 second...")
        print("Press Ctrl+C to stop\n")
        
        try:
            while True:
                packet, temperature, flight_state, parachute_state = self.generate_packet()
                
                # Debug: Print first packet to see format
                if self.packet_count == 1:
                    print(f"\n📋 Sample packet format:")
                    print(f"{packet}\n")
                
                # Send packet to backend API
                try:
                    response = requests.post(
                        f"{self.backend_url}/api/simulate/packet",
                        json={'packet': packet},
                        timeout=2
                    )
                    
                    if response.status_code == 200:
                        print(f"📡 Packet #{self.packet_count}: ALT={self.altitude:.1f}m, "
                              f"TEMP={temperature:.1f}°C, STATE={flight_state}, CHUTE={parachute_state}")
                    else:
                        print(f"❌ Failed to send packet: {response.status_code}")
                        if self.packet_count <= 3:  # Print error details for first 3 packets
                            print(f"   Response: {response.text}")
                            print(f"   Packet: {packet[:150]}...")
                        
                except requests.exceptions.RequestException as e:
                    print(f"⚠️  Connection error: {e}")
                
                time.sleep(1)
                
        except KeyboardInterrupt:
            print("\n\n🛑 Simulation stopped by user")
        except Exception as e:
            print(f"\n❌ Error: {e}")

if __name__ == '__main__':
    simulator = HTTPTelemetrySimulator()
    simulator.run()
