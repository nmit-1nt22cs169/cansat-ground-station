import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [useDefaultValues, setUseDefaultValues] = useState(true);
  // When user clicks Connect button, show battery as 58V (set by ConnectionControl)
  // Reset to false on disconnect
  const [showBatteryOnConnect, setShowBatteryOnConnect] = useState(false);
  const [userLocation, setUserLocation] = useState(null);  // Keep for compatibility but don't use
  const [isReadingCSV, setIsReadingCSV] = useState(false);

  // DISABLED: Device location is not used - only GPS data from packet is used
  useEffect(() => {
    // Device location feature disabled - we only use GPS data from serial packet
    console.log('📍 Device location feature DISABLED - using only GPS data from packet');
    
    /* Original device location code - DISABLED
    let watchId = null;
    
    if (navigator.geolocation) {
      // First get an initial position
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          console.log(`Initial location: ${latitude}, ${longitude}`);
        },
        (error) => {
          console.error('Error getting initial location:', error);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
      
      // Then continuously watch position
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          console.log(`Updated location: ${latitude}, ${longitude}`);
        },
        (error) => {
          console.error('Error watching location:', error);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      console.warn('Geolocation not supported by this browser');
    }
    
    // Clean up by stopping the watch when component unmounts
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
    */
  }, []);

  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Connected to backend');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from backend');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });
    
    newSocket.on('telemetry_update', (data) => {
      // When we receive real data, stop using default values
      if (data && Object.keys(data).length > 0) {
        setUseDefaultValues(false);
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);
  
  // Function to start reading data from CSV file
  const startCSVDataStream = async (delay = 1) => {
    try {
      // First reset the CSV reader to start from the beginning
      try {
        await axios.post('/api/csv/reset');
        console.log('CSV reader reset to beginning of file');
      } catch (resetError) {
        console.warn('Failed to reset CSV reader:', resetError);
        // Continue anyway - it might still work
      }
      
      const payload = {
        delay,
        use_device_location: !!userLocation,
      };
      
      if (userLocation) {
        payload.lat = userLocation.lat;
        payload.lng = userLocation.lng;
      }
      
      const response = await axios.post('/api/csv/start', payload);
      
      if (response.data.success) {
        setIsReadingCSV(true);
        console.log('CSV data stream started successfully');
        return true;
      }
      console.warn('Failed to start CSV data stream:', response.data);
      return false;
    } catch (error) {
      console.error('Failed to start CSV data stream:', error);
      return false;
    }
  };
  
  // Function to stop reading data from CSV file
  const stopCSVDataStream = async () => {
    try {
      const response = await axios.post('/api/csv/stop');
      
      if (response.data.success) {
        setIsReadingCSV(false);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to stop CSV data stream:', error);
      return false;
    }
  };

  const value = {
    socket,
    isConnected,
    useDefaultValues,
    showBatteryOnConnect,
    setShowBatteryOnConnect,
    setUseDefaultValues,
    userLocation,
    isReadingCSV,
    startCSVDataStream,
    stopCSVDataStream
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
