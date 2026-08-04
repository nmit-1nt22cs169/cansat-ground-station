from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import json
import threading
import time
from datetime import datetime
import logging
from data_processor import TelemetryProcessor
from serial_handler import SerialHandler
from trajectory_predictor import TrajectoryPredictor
from voltage_simulator import VoltageSimulator
from telemetry_analyzer import TelemetryAnalyzer

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config['SECRET_KEY'] = 'ground_station_secret_key'
CORS(app, origins=["http://localhost:3000", "http://localhost:3002", "http://127.0.0.1:3000", "http://127.0.0.1:3002"])
socketio = SocketIO(app, cors_allowed_origins=["http://localhost:3000", "http://localhost:3002", "http://127.0.0.1:3000", "http://127.0.0.1:3002"])

# Initialize components
telemetry_processor = TelemetryProcessor()
serial_handler = SerialHandler()
trajectory_predictor = TrajectoryPredictor()
voltage_simulator = VoltageSimulator()
telemetry_analyzer = TelemetryAnalyzer()

# Real-time serial data only - NO mock data, NO CSV data
logger.info("Ground Station configured for REAL-TIME SERIAL DATA ONLY")

# Global variables for data storage
current_telemetry = {}
telemetry_history = []
is_recording = False
packet_count = 0
data_collection_thread = None
mission_start_time = None  # Track when mission starts to normalize time to 0

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

@app.route('/api/simulate/packet', methods=['POST'])
def simulate_packet():
    """Endpoint for injecting simulated telemetry packets"""
    global current_telemetry, telemetry_history, packet_count, mission_start_time
    
    data = request.get_json()
    raw_packet = data.get('packet')
    
    if raw_packet:
        # Process the packet as if it came from serial
        processed_data = telemetry_processor.process(raw_packet)
        
        if processed_data and processed_data.get('valid', True):
            # Initialize mission start time on first packet
            if mission_start_time is None:
                mission_start_time = processed_data.get('missionTime', 0)
                voltage_simulator.start_mission()  # Start voltage simulation
                logger.info(f"🚀 Mission started! Start time: {mission_start_time}s")
            
            # Normalize mission time to start from 0
            original_time = processed_data.get('missionTime', 0)
            normalized_time = original_time - mission_start_time
            processed_data['missionTime'] = normalized_time
            
            # Add simulated voltage (since no sensor data available)
            voltage_info = voltage_simulator.get_voltage_info(normalized_time)
            processed_data['voltage'] = voltage_info['voltage']
            processed_data['batteryPercentage'] = voltage_info['percentage']
            processed_data['batteryStatus'] = voltage_info['status']
            
            # Use the packet count from the incoming packet (don't override it)
            incoming_packet_count = processed_data.get('packetCount', 0)
            if incoming_packet_count > 0:
                packet_count = incoming_packet_count
            else:
                packet_count += 1
                processed_data['packetCount'] = packet_count
            
            current_telemetry = processed_data
            telemetry_history.append(processed_data)
            
            # Add to analyzer
            telemetry_analyzer.add_packet(processed_data)
            
            if len(telemetry_history) > 1000:
                telemetry_history.pop(0)
            
            # Calculate real-time analysis
            analysis = telemetry_analyzer.calculate_statistics(processed_data, packet_count)
            
            # Emit to connected clients with analysis
            socketio.emit('telemetry_update', {
                'telemetry': processed_data,
                'analysis': analysis
            })
            
            return jsonify({'success': True, 'packetCount': packet_count})
    
    return jsonify({'success': False, 'message': 'Invalid packet'}), 400

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get system statistics"""
    global telemetry_history, packet_count
    
    # Calculate data rate
    now = time.time()
    if telemetry_history and len(telemetry_history) > 10:
        # Calculate how many packets received in last 10 seconds
        recent_timestamps = [p.get('timestamp', 0) for p in telemetry_history[-20:]]
        if len(recent_timestamps) >= 2:
            time_diff = recent_timestamps[-1] - recent_timestamps[0]
            if time_diff > 0:
                data_rate = len(recent_timestamps) / time_diff
            else:
                data_rate = 0
        else:
            data_rate = 0
    else:
        data_rate = 0
        
    stats = {
        'socketConnected': True,
        'serialConnected': serial_handler.is_connected(),
        'timestamp': int(now),
        'dataRate': data_rate,
        'packetCount': packet_count,
        'historyCount': len(telemetry_history) if telemetry_history else 0,
        'lastPacketTime': telemetry_history[-1].get('timestamp') if telemetry_history and len(telemetry_history) > 0 else None
    }
    
    return jsonify(stats)

@app.route('/api/telemetry/current', methods=['GET'])
def get_current_telemetry():
    """Get current telemetry data"""
    return jsonify(current_telemetry)

@app.route('/api/telemetry/history', methods=['GET'])
def get_telemetry_history():
    """Get telemetry history"""
    limit = request.args.get('limit', 100, type=int)
    return jsonify(telemetry_history[-limit:])



@app.route('/api/ports', methods=['GET'])
def get_available_ports():
    """Get list of available serial ports"""
    ports = serial_handler.get_available_ports()
    return jsonify(ports)

@app.route('/api/connect', methods=['POST'])
def connect_serial():
    """Connect to serial port"""
    global mission_start_time
    
    data = request.get_json()
    port = data.get('port')
    baudrate = data.get('baudrate', 115200)
    
    if not port:
        return jsonify({'success': False, 'error': 'No port specified'}), 400
    
    try:
        # Reset mission start time on new connection
        mission_start_time = None
        voltage_simulator.reset()  # Reset voltage simulator
        logger.info("🔄 Mission timer reset - time will start from 0 on first packet")
        
        success = serial_handler.connect(port, baudrate)
        if success:
            # Start data collection thread
            start_data_collection()
            return jsonify({'success': True, 'message': f'Connected to {port} at {baudrate} baud'})
        else:
            return jsonify({'success': False, 'error': 'Failed to connect to port'}), 400
    except Exception as e:
        error_message = str(e)
        logger.error(f"❌ Connection error: {error_message}")
        return jsonify({'success': False, 'error': error_message}), 400

@app.route('/api/disconnect', methods=['POST'])
def disconnect_serial():
    """Disconnect from serial port"""
    try:
        serial_handler.disconnect()
        return jsonify({'success': True, 'message': 'Disconnected'})
    except Exception as e:
        logger.error(f"Disconnection error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/recording/start', methods=['POST'])
def start_recording():
    """Start data recording"""
    global is_recording
    is_recording = True
    return jsonify({'success': True, 'message': 'Recording started'})

@app.route('/api/recording/stop', methods=['POST'])
def stop_recording():
    """Stop data recording"""
    global is_recording
    is_recording = False
    return jsonify({'success': True, 'message': 'Recording stopped'})



@app.route('/api/prediction/trajectory', methods=['POST'])
def predict_trajectory():
    """Predict trajectory based on current telemetry"""
    try:
        if not current_telemetry:
            return jsonify({'success': False, 'message': 'No telemetry data available'}), 400
        
        prediction = trajectory_predictor.predict_landing(current_telemetry)
        return jsonify({'success': True, 'prediction': prediction})
    except Exception as e:
        logger.error(f"Trajectory prediction error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    logger.info('Client connected')
    emit('status', {'message': 'Connected to Ground Station'})
    
    # Send current telemetry if available
    if current_telemetry:
        logger.info("Sending current telemetry to newly connected client")
        emit('telemetry_update', current_telemetry)
    
    # Send recent history for graph population
    if len(telemetry_history) > 0:
        recent_history = telemetry_history[-20:]  # Send last 20 records
        logger.info(f"Sending {len(recent_history)} history records to newly connected client")
        emit('telemetry_batch', {
            'data': recent_history,
            'totalPackets': len(telemetry_history)
        })

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    logger.info('Client disconnected')
    
@socketio.on('request_current_data')
def handle_data_request():
    """Handle client request for current data"""
    logger.info('Client requested current data')
    
    # Send current telemetry if available
    if current_telemetry:
        logger.info("Sending current telemetry on request")
        emit('telemetry_update', current_telemetry)
    
    # Send recent history for graph population
    if len(telemetry_history) > 0:
        recent_history = telemetry_history[-20:]  # Send last 20 records
        logger.info(f"Sending {len(recent_history)} history records on request")
        emit('telemetry_batch', {
            'data': recent_history,
            'totalPackets': len(telemetry_history)
        })

def start_data_collection():
    """Start real-time data collection thread from serial port"""
    global data_collection_thread
    
    def collect_data():
        global current_telemetry, telemetry_history, is_recording, packet_count, mission_start_time
        
        logger.info("Starting real-time serial data collection...")
        
        while serial_handler.is_connected():
            try:
                # Read data from serial port
                raw_data = serial_handler.read_data()
                if raw_data:
                    logger.info(f"Raw serial data received: {raw_data}")
                    
                    # Process telemetry data using the processor
                    processed_data = telemetry_processor.process(raw_data)
                    
                    if processed_data:
                        # Initialize mission start time on first packet
                        if mission_start_time is None:
                            mission_start_time = processed_data.get('missionTime', 0)
                            voltage_simulator.start_mission()  # Start voltage simulation
                            logger.info(f"🚀 Mission started! Start time: {mission_start_time}s")
                        
                        # Normalize mission time to start from 0
                        original_time = processed_data.get('missionTime', 0)
                        normalized_time = original_time - mission_start_time
                        processed_data['missionTime'] = normalized_time
                        
                        # Add simulated voltage (since no sensor data available)
                        voltage_info = voltage_simulator.get_voltage_info(normalized_time)
                        processed_data['voltage'] = voltage_info['voltage']
                        processed_data['batteryPercentage'] = voltage_info['percentage']
                        processed_data['batteryStatus'] = voltage_info['status']
                        
                        # Use the packet count from the incoming packet (don't override it)
                        incoming_packet_count = processed_data.get('packetCount', 0)
                        if incoming_packet_count > 0:
                            packet_count = incoming_packet_count
                        else:
                            packet_count += 1
                            processed_data['packetCount'] = packet_count
                        
                        # Check if packet is valid or corrupted
                        if processed_data.get('valid', True):
                            # Update current telemetry for valid packets only
                            current_telemetry = processed_data
                            
                            # Add to analyzer
                            telemetry_analyzer.add_packet(processed_data)
                            
                            # Always add to history for display (even if not recording to file)
                            telemetry_history.append(processed_data)
                            # Keep only last 1000 records
                            if len(telemetry_history) > 1000:
                                telemetry_history.pop(0)
                            
                            # Calculate real-time analysis
                            analysis = telemetry_analyzer.calculate_statistics(processed_data, packet_count)
                            
                            # Log received data
                            logger.info(f"✅ Packet #{packet_count}: alt={processed_data.get('altitude')}, temp={processed_data.get('temperature')}")
                            
                            # Emit valid packet to connected clients with analysis
                            socketio.emit('telemetry_update', {
                                'telemetry': processed_data,
                                'analysis': analysis
                            })
                            
                            # Emit raw packet info for export tracking
                            socketio.emit('raw_packet', {
                                'raw': raw_data,
                                'timestamp': datetime.now().isoformat(),
                                'valid': True,
                                'packetCount': packet_count
                            })
                        else:
                            # Corrupted packet - notify frontend but don't add to telemetry
                            error_msg = processed_data.get('error', 'Unknown error')
                            logger.warning(f"❌ CORRUPTED PACKET DROPPED: {error_msg}")
                            
                            # Emit corrupted packet notification to terminal
                            socketio.emit('packet_error', {
                                'raw': raw_data[:100],  # Truncate for display
                                'timestamp': datetime.now().isoformat(),
                                'error': error_msg,
                                'valid': False
                            })
                            
                            # Emit to terminal log
                            socketio.emit('terminal_log', {
                                'time': datetime.now().strftime('%H:%M:%S'),
                                'message': f'Corrupted packet dropped: {error_msg}',
                                'type': 'error'
                            })
                    else:
                        logger.warning(f"Failed to process serial data: {raw_data}")
                        socketio.emit('terminal_log', {
                            'time': datetime.now().strftime('%H:%M:%S'),
                            'message': f'Failed to process packet: {raw_data[:50]}',
                            'type': 'warning'
                        })
                
                time.sleep(0.1)  # 10Hz update rate
                
            except Exception as e:
                logger.error(f"Data collection error: {e}")
                time.sleep(1)
        
        logger.info("Serial data collection stopped")
    
    # Start collection thread
    data_collection_thread = threading.Thread(target=collect_data, daemon=True)
    data_collection_thread.start()
    logger.info("Data collection thread started")

@app.route('/api/connection/status', methods=['GET'])
def check_connection_status():
    """Check serial connection status"""
    status = {
        'serialConnected': serial_handler.is_connected(),
        'current_telemetry_available': current_telemetry is not None and len(current_telemetry) > 0,
        'packet_count': packet_count,
        'history_count': len(telemetry_history),
        'server_time': datetime.now().isoformat()
    }
    
    return jsonify(status)

if __name__ == '__main__':
    logger.info("Starting Ground Station Backend...")
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
