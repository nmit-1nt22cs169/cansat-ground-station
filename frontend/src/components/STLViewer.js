import React, { useRef, useEffect, Suspense } from 'react';
import { Canvas, useLoader, useFrame } from '@react-three/fiber';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

function STLModel({ url, pitch = 0, roll = 0, yaw = 0 }) {
  const meshRef = useRef();
  const geometry = useLoader(STLLoader, url);

  // Update rotation based on telemetry data
  useFrame(() => {
    if (meshRef.current) {
      // Convert degrees to radians and apply rotations
      meshRef.current.rotation.x = THREE.MathUtils.degToRad(-pitch);
      meshRef.current.rotation.y = THREE.MathUtils.degToRad(yaw);
      meshRef.current.rotation.z = THREE.MathUtils.degToRad(roll);
    }
  });

  // Center and scale the geometry
  useEffect(() => {
    if (geometry) {
      geometry.center();
      geometry.computeVertexNormals();
    }
  }, [geometry]);

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        color="#ff6b35"
        metalness={0.3}
        roughness={0.4}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <directionalLight position={[-10, -10, -5]} intensity={0.5} />
      <pointLight position={[0, 0, 10]} intensity={0.3} />
    </>
  );
}

function STLViewer({ stlPath, pitch = 0, roll = 0, yaw = 0 }) {
  return (
    <div style={{ width: '100%', height: '100%', background: 'transparent' }}>
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 150]} />
        <Lights />
        <Suspense fallback={null}>
          <STLModel url={stlPath} pitch={pitch} roll={roll} yaw={yaw} />
        </Suspense>
        <OrbitControls 
          enableZoom={true}
          enablePan={true}
          enableRotate={true}
          minDistance={50}
          maxDistance={300}
        />
        <gridHelper args={[200, 20, '#444444', '#222222']} />
      </Canvas>
    </div>
  );
}

export default STLViewer;
