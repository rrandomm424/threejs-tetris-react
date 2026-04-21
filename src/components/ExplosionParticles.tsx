import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, AdditiveBlending, BufferGeometry, PointsMaterial } from 'three';

interface ExplosionParticlesProps {
  position: [number, number, number];
  color: string;
  onComplete: () => void;
  active: boolean;
}

interface ParticleData {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  life: number;
  maxLife: number;
  size: number;
}

const ExplosionParticles: React.FC<ExplosionParticlesProps> = ({ position, color, onComplete, active }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const particlesRef = useRef<ParticleData[]>([]);
  const geometryRef = useRef<BufferGeometry | null>(null);
  const isActiveRef = useRef(false);
  const hasCompletedRef = useRef(false);
  const [renderKey, setRenderKey] = useState(0);

  const particleCount = 60;

  useEffect(() => {
    if (active && !isActiveRef.current && !hasCompletedRef.current) {
      isActiveRef.current = true;
      
      const particles: ParticleData[] = [];
      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 2;
        const phi = Math.random() * Math.PI;
        
        const speed = 0.15 + Math.random() * 0.25;
        const life = 0.5 + Math.random() * 0.8;
        
        particles.push({
          position: {
            x: position[0] + radius * Math.sin(phi) * Math.cos(angle),
            y: position[1] + radius * Math.cos(phi),
            z: position[2] + radius * Math.sin(phi) * Math.sin(angle)
          },
          velocity: {
            x: speed * Math.sin(phi) * Math.cos(angle),
            y: speed * Math.cos(phi) + 0.1,
            z: speed * Math.sin(phi) * Math.sin(angle)
          },
          life: life,
          maxLife: life,
          size: 0.08 + Math.random() * 0.08
        });
      }
      
      particlesRef.current = particles;
      setRenderKey(prev => prev + 1);
    }
  }, [active, position, color]);

  useFrame((state, delta) => {
    if (!isActiveRef.current || !pointsRef.current || !geometryRef.current) return;
    
    const positions = geometryRef.current.attributes.position?.array as Float32Array;
    const colors = geometryRef.current.attributes.color?.array as Float32Array;
    const sizes = geometryRef.current.attributes.size?.array as Float32Array;
    
    if (!positions || !colors || !sizes) return;
    
    const baseColor = new Color(color);
    let allDead = true;
    
    for (let i = 0; i < particleCount; i++) {
      const particle = particlesRef.current[i];
      
      if (particle.life > 0) {
        allDead = false;
        
        particle.velocity.y -= 0.015;
        particle.position.x += particle.velocity.x;
        particle.position.y += particle.velocity.y;
        particle.position.z += particle.velocity.z;
        particle.life -= delta;
        
        positions[i * 3] = particle.position.x;
        positions[i * 3 + 1] = particle.position.y;
        positions[i * 3 + 2] = particle.position.z;
        
        const lifeRatio = Math.max(0, particle.life / particle.maxLife);
        const brightness = 0.3 + lifeRatio * 0.7;
        
        colors[i * 3] = baseColor.r * brightness;
        colors[i * 3 + 1] = baseColor.g * brightness;
        colors[i * 3 + 2] = baseColor.b * brightness;
        
        sizes[i] = particle.size * lifeRatio;
      }
    }
    
    geometryRef.current.attributes.position.needsUpdate = true;
    geometryRef.current.attributes.color.needsUpdate = true;
    geometryRef.current.attributes.size.needsUpdate = true;
    
    if (allDead && isActiveRef.current && !hasCompletedRef.current) {
      isActiveRef.current = false;
      hasCompletedRef.current = true;
      setTimeout(() => {
        onComplete();
      }, 50);
    }
  });

  if (!active && !isActiveRef.current) return null;

  const createGeometry = () => {
    const geometry = new BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    const baseColor = new Color(color);
    
    for (let i = 0; i < particleCount; i++) {
      const particle = particlesRef.current[i];
      if (particle) {
        positions[i * 3] = particle.position.x;
        positions[i * 3 + 1] = particle.position.y;
        positions[i * 3 + 2] = particle.position.z;
        
        colors[i * 3] = baseColor.r;
        colors[i * 3 + 1] = baseColor.g;
        colors[i * 3 + 2] = baseColor.b;
        
        sizes[i] = particle.size;
      }
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    geometryRef.current = geometry;
    return geometry;
  };

  return (
    <points ref={pointsRef} key={renderKey}>
      <bufferGeometry attach="geometry" {...{ geometry: createGeometry() }} />
      <pointsMaterial
        size={0.15}
        vertexColors
        blending={AdditiveBlending}
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
};

export default ExplosionParticles;
