#!/usr/bin/env python3
"""Test packet processing"""

from data_processor import TelemetryProcessor

# Create processor
processor = TelemetryProcessor()

# Test packet in the format the simulator sends
test_packet = (
    "2024-ASI-CANSAT-067,"  # Team ID
    "0,"                     # Mission time (seconds)
    "1,"                     # Packet count
    "1000.00,"              # Altitude
    "101.32,"               # Pressure
    "25.00,"                # Temperature
    "7.40,"                 # Voltage
    "14:25:30,"             # GPS time
    "1000.00,"              # GPS altitude
    "12.971600,"            # GPS latitude
    "77.594600,"            # GPS longitude
    "8,"                    # GPS satellites
    "1.234,"                # Accel X
    "-0.567,"               # Accel Y
    "-9.812,"               # Accel Z
    "5.432,"                # Gyro X
    "-2.345,"               # Gyro Y
    "10.123,"               # Gyro Z
    "DESCENT,"              # Flight state
    "NOT_DEPLOYED"          # Parachute state
)

print("Testing packet format:")
print(f"Packet: {test_packet}")
print(f"Fields: {len(test_packet.split(','))}")
print()

result = processor.process(test_packet)

if result:
    print("✅ Packet processed successfully!")
    print(f"Valid: {result.get('valid', False)}")
    print(f"Team ID: {result.get('teamId')}")
    print(f"Packet Count: {result.get('packetCount')}")
    print(f"Altitude: {result.get('altitude')}")
    print(f"Flight State: {result.get('flightState')}")
    print(f"Parachute State: {result.get('parachuteState')}")
else:
    print("❌ Failed to process packet")
