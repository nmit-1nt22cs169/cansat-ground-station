import React, { useRef, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Stage, PerspectiveCamera } from '@react-three/drei';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import * as THREE from 'three';

// Component to load and display the STL model
const STLModel = ({ modelPath, orientation }) => {
  const meshRef = useRef();
  const groupRef = useRef();
  const geometry = useLoader(STLLoader, modelPath);

  // Apply orientation from telemetry data
  useFrame(() => {
    if (meshRef.current && orientation) {
      // Convert orientation to radians (telemetry gives degrees)
      const pitch = (orientation.pitch || 0) * (Math.PI / 180);
      const roll = (orientation.roll || 0) * (Math.PI / 180);
      const yaw = (orientation.yaw || 0) * (Math.PI / 180);

      // Base rotation to make model stand upright + telemetry rotations
      // X-axis (pitch), Y-axis (yaw), Z-axis (roll)
      meshRef.current.rotation.x = -Math.PI / 2 + pitch;
      meshRef.current.rotation.y = yaw;
      meshRef.current.rotation.z = roll;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <mesh ref={meshRef} geometry={geometry} scale={0.007}>
        <meshStandardMaterial
          color="#d87a50"
          metalness={0.3}
          roughness={0.4}
          envMapIntensity={0.5}
        />
      </mesh>
    </group>
  );
};

// Fallback loading component
const LoadingFallback = () => (
  <mesh>
    <boxGeometry args={[1, 2, 1]} />
    <meshStandardMaterial color="#d87a50" wireframe />
  </mesh>
);

// Main 3D CanSat Model Component
const CanSat3DModel = ({ telemetryData, orientation, isConnected = false }) => {
  // Path to STL file in public folder - loads and displays as-is without modification
  const modelPath = '/cansat-model.stl';
  
  // Extract orientation from telemetryData if not provided directly
  // Gyroscope gives rotation rates, we use them as orientation angles
  const finalOrientation = orientation || {
    pitch: telemetryData?.gyroscope?.x || telemetryData?.orientation?.pitch || telemetryData?.pitch || 0,
    roll: telemetryData?.gyroscope?.y || telemetryData?.orientation?.roll || telemetryData?.roll || 0,
    yaw: telemetryData?.gyroscope?.z || telemetryData?.orientation?.yaw || telemetryData?.yaw || 0
  };
  
  // Debug: Log orientation data (remove in production)
  useEffect(() => {
    if (telemetryData && (finalOrientation.pitch !== 0 || finalOrientation.roll !== 0 || finalOrientation.yaw !== 0)) {
      console.log('3D Model Orientation:', finalOrientation, 'Raw telemetry:', telemetryData);
    }
  }, [telemetryData?.gyroscope?.x, telemetryData?.gyroscope?.y, telemetryData?.gyroscope?.z]);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows
        camera={{ position: [3, 2.5, 4], fov: 50 }}
        style={{ background: 'transparent' }}
      >
        <PerspectiveCamera makeDefault position={[3, 2.5, 4]} fov={50} />
        
        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[10, 10, 5]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-10, -10, -5]} intensity={0.6} />
        <hemisphereLight intensity={0.4} groundColor="#444444" />

        {/* 3D Model */}
        <Suspense fallback={<LoadingFallback />}>
          <STLModel modelPath={modelPath} orientation={finalOrientation} />
        </Suspense>

        {/* Controls */}
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          enableRotate={true}
          minDistance={2.5}
          maxDistance={12}
          autoRotate={false}
          autoRotateSpeed={0.5}
          target={[0, 0, 0]}
        />

        {/* Grid helper for reference - centered at origin */}
        <gridHelper args={[8, 16, '#00ffff', '#333333']} position={[0, 0, 0]} />
        <axesHelper args={[1.5]} position={[0, 0, 0]} />
      </Canvas>

      {/* Status Indicator Overlay */}
      <div
        style={{
          position: 'absolute',
          top: '10px',
          right: '10px',
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          background: isConnected ? '#4CAF50' : '#f44336',
          boxShadow: `0 0 12px ${isConnected ? '#4CAF50' : '#f44336'}`,
          animation: 'pulse 2s infinite',
        }}
      />
    </div>
  );
};

export default CanSat3DModel;
