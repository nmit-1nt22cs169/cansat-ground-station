#!/usr/bin/env python3
"""
Ground Station Test Data Generator
Generates simulated telemetry data for testing the ground station software
"""

import serial
import time
import json
import random
import math
from datetime import datetime

class TelemetrySimulator:
    def __init__(self, port='COM3', baudrate=9600):
        self.port = port
        self.baudrate = baudrate
        self.connection = None
        
        # Simulation parameters for CanSat competition
        self.time_start = time.time()
        self.packet_count = 0
        self.altitude = 1000.0  # Starting altitude in meters
        self.velocity_z = -10.0  # Initial vertical velocity (falling)
        self.lat_base = 40.7128  # Base latitude (NYC)
        self.lon_base = -74.0060  # Base longitude (NYC)
        self.team_id = "2024ASI-CANSAT-067"  # NMIT team ID
        self.flight_states = ["BOOT", "IDLE", "LAUNCH_DETECT", "ASCENT", "DESCENT", "RECOVERY"]
        self.current_state_index = 4  # Start in DESCENT phase
        
    def connect(self):
        """Connect to virtual serial port"""
        try:
            self.connection = serial.Serial(self.port, self.baudrate, timeout=1)
            print(f"Connected to {self.port} at {self.baudrate} baud")
            return True
        except Exception as e:
            print(f"Failed to connect: {e}")
            return False
    
    def generate_telemetry(self):
        """Generate simulated telemetry data in CanSat competition format"""
        current_time = time.time()
        elapsed = current_time - self.time_start
        self.packet_count += 1
        
        # Simulate descent
        self.altitude = max(0, 1000 - 5 * elapsed)  # Descending at 5 m/s
        self.velocity_z = -5.0 + random.uniform(-1, 1)  # Add some noise
        
        # Simulate GPS coordinates changing
        lat_offset = random.uniform(-0.001, 0.001)
        lon_offset = random.uniform(-0.001, 0.001)
        
        # Simulate environmental conditions
        pressure = 1013.25 * math.exp(-self.altitude / 8400)  # Barometric formula
        temperature = 15.0 - (self.altitude / 1000) * 6.5 + random.uniform(-2, 2)  # Temperature lapse rate
        voltage = 3.7 + random.uniform(-0.2, 0.1)  # Battery voltage simulation
        
        # Simulate accelerometer data (with vibrations and rotation)
        accel_x = random.uniform(-2, 2)  # Lateral acceleration
        accel_y = random.uniform(-2, 2)  # Lateral acceleration  
        accel_z = -9.81 + random.uniform(-1, 1)  # Gravity + noise
        
        # Simulate gyro spin rate
        gyro_spin = random.uniform(-30, 30)  # Degrees per second
        
        # GNSS data
        gnss_lat = self.lat_base + lat_offset
        gnss_lon = self.lon_base + lon_offset
        gnss_alt = self.altitude + random.uniform(-5, 5)  # GNSS altitude with error
        gnss_sats = random.randint(8, 12)  # Number of satellites
        gnss_time = elapsed
        
        # Flight state simulation
        if self.altitude > 800:
            flight_state = "DESCENT"
        elif self.altitude > 100:
            flight_state = "PARACHUTE_DEPLOYED"
        elif self.altitude > 10:
            flight_state = "FINAL_DESCENT"
        else:
            flight_state = "RECOVERY"
        
        # Optional mission data
        optional_data = f"TEMP_SENSOR:{temperature:.1f},HUMIDITY:{random.randint(30,80)}"
        
        # Format according to CanSat competition specification:
        # <TEAM ID>,<TIME STAMPING>,<PACKET COUNT>,<ALTITUDE>,<PRESSURE>,<TEMP>,<VOLTAGE>,
        # <GNSS LATITUDE>,<GNSS LONGITUDE>,<GNSS TIME>,<GNSS ALTITUDE>,<GNSS SATS>,
        # <ACCELEROMETER DATA>,<GYRO SPIN RATE>,<FLIGHT SOFTWARE STATE>,<OPTIONAL DATA>
        
        telemetry_csv = (
            f"{self.team_id},"           # Team ID
            f"{elapsed:.1f},"            # Time stamping (seconds)
            f"{self.packet_count},"      # Packet count
            f"{self.altitude:.1f},"      # Altitude (0.1m precision)
            f"{pressure:.0f},"           # Pressure (1 pascal)
            f"{temperature:.1f},"        # Temperature (0.1°C)
            f"{voltage:.2f},"            # Voltage (0.01V)
            f"{gnss_lat:.4f},"          # GNSS Latitude (0.0001 degrees)
            f"{gnss_lon:.4f},"          # GNSS Longitude (0.0001 degrees) 
            f"{gnss_time:.1f},"         # GNSS Time (seconds)
            f"{gnss_alt:.1f},"          # GNSS Altitude (0.1m)
            f"{gnss_sats},"             # GNSS Satellites
            f"{accel_x:.2f};{accel_y:.2f};{accel_z:.2f},"  # Accelerometer data
            f"{gyro_spin:.1f},"         # Gyro spin rate (deg/s)
            f"{flight_state},"          # Flight software state
            f"{optional_data}"          # Optional data
        )
        
        return telemetry_csv
    
    def send_telemetry(self):
        """Send telemetry data over serial connection"""
        if not self.connection:
            print("No connection established")
            return False
            
        try:
            data = self.generate_telemetry()
            self.connection.write((data + '\n').encode())
            print(f"Sent: {data}")
            return True
        except Exception as e:
            print(f"Error sending data: {e}")
            return False
    
    def run_simulation(self, duration=300, interval=1.0):
        """Run telemetry simulation for specified duration"""
        if not self.connect():
            return
            
        print(f"Starting CanSat telemetry simulation for {duration} seconds...")
        print("Format: TEAM_ID,TIME,PACKET_COUNT,ALT,PRESSURE,TEMP,VOLTAGE,GPS_LAT,GPS_LON,GPS_TIME,GPS_ALT,GPS_SATS,ACCEL,GYRO,STATE,OPTIONAL")
        
        start_time = time.time()
        try:
            while time.time() - start_time < duration:
                self.send_telemetry()
                time.sleep(interval)
        except KeyboardInterrupt:
            print("\nSimulation stopped by user")
        finally:
            if self.connection:
                self.connection.close()
                print("Connection closed")

if __name__ == "__main__":
    # Create and run simulator
    simulator = TelemetrySimulator()
    simulator.run_simulation(duration=600, interval=1.0)  # 10 minutes, 1 Hz
        """Run the telemetry simulation"""
        print(f"Starting telemetry simulation in {format} format...")
        print("Press Ctrl+C to stop")
        
        try:
            while True:
                telemetry = self.generate_telemetry()
                
                if format == 'json':
                    self.send_telemetry_json(telemetry)
                elif format == 'csv':
                    self.send_telemetry_csv(telemetry)
                
                # Print to console for debugging
                print(f"Alt: {telemetry['gps']['altitude']:.1f}m, "
                      f"Lat: {telemetry['gps']['latitude']:.6f}, "
                      f"Lon: {telemetry['gps']['longitude']:.6f}, "
                      f"Press: {telemetry['pressure']:.1f}hPa")
                
                time.sleep(interval)
                
        except KeyboardInterrupt:
            print("\nSimulation stopped")
        finally:
            if self.connection:
                self.connection.close()

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='CanSat Ground Station Telemetry Simulator')
    parser.add_argument('--port', default='COM3', help='Serial port (default: COM3)')
    parser.add_argument('--baudrate', type=int, default=9600, help='Baud rate (default: 9600)')
    parser.add_argument('--format', choices=['json', 'csv'], default='json', help='Data format (default: json)')
    parser.add_argument('--interval', type=float, default=0.5, help='Update interval in seconds (default: 0.5)')
    
    args = parser.parse_args()
    
    simulator = TelemetrySimulator(args.port, args.baudrate)
    if simulator.connect():
        simulator.run_simulation(args.format, args.interval)
    else:
        print("Failed to start simulator")
