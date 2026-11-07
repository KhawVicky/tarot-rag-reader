import { Canvas, useFrame } from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const CARD_COUNT = 13;

function drawStar(context: CanvasRenderingContext2D, x: number, y: number, size: number) {
  context.beginPath();
  context.moveTo(x, y - size);
  context.quadraticCurveTo(x + size * 0.16, y - size * 0.16, x + size, y);
  context.quadraticCurveTo(x + size * 0.16, y + size * 0.16, x, y + size);
  context.quadraticCurveTo(x - size * 0.16, y + size * 0.16, x - size, y);
  context.quadraticCurveTo(x - size * 0.16, y - size * 0.16, x, y - size);
  context.fill();
}

function makeCardTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 816;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Card artwork is unavailable");

  const background = context.createLinearGradient(0, 0, 512, 816);
  background.addColorStop(0, "#573334");
  background.addColorStop(0.48, "#362327");
  background.addColorStop(1, "#1d151b");
  context.fillStyle = background;
  context.fillRect(0, 0, 512, 816);

  context.strokeStyle = "#bf9a64";
  context.lineWidth = 4;
  context.strokeRect(22, 22, 468, 772);
  context.globalAlpha = 0.55;
  context.lineWidth = 1.5;
  context.strokeRect(33, 33, 446, 750);
  context.strokeRect(45, 45, 422, 726);

  context.translate(256, 408);
  context.strokeStyle = "#ddbd82";
  context.beginPath();
  context.arc(0, 0, 137, 0, Math.PI * 2);
  context.arc(0, 0, 119, 0, Math.PI * 2);
  context.stroke();
  context.rotate(Math.PI / 4);
  context.strokeRect(-92, -92, 184, 184);
  context.rotate(-Math.PI / 4);
  context.beginPath();
  context.moveTo(0, -174);
  context.lineTo(0, 174);
  context.moveTo(-174, 0);
  context.lineTo(174, 0);
  context.stroke();
  context.globalAlpha = 0.85;
  context.fillStyle = "#dfbf87";
  drawStar(context, 0, 0, 40);
  drawStar(context, 0, -226, 13);
  drawStar(context, 0, 226, 13);
  drawStar(context, -150, -265, 8);
  drawStar(context, 150, 265, 8);
  context.globalAlpha = 0.5;
  context.beginPath();
  context.arc(0, -294, 22, 0, Math.PI * 2);
  context.arc(0, 294, 22, 0, Math.PI * 2);
  context.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function GoldenDust() {
  const material = useRef<THREE.ShaderMaterial>(null);
  const positions = useMemo(() => {
    const result = new Float32Array(58 * 3);
    for (let index = 0; index < 58; index += 1) {
      const angle = index * 2.39996;
      const radius = 0.75 + ((index * 31) % 37) / 13;
      result[index * 3] = Math.cos(angle) * radius;
      result[index * 3 + 1] = Math.sin(angle) * radius * 0.64;
      result[index * 3 + 2] = -0.8 + ((index * 17) % 15) / 10;
    }
    return result;
  }, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying float vOpacity;
          void main() {
            vec3 point = position;
            point.y += sin(uTime * .7 + position.x * 4.0) * .055;
            point.x += cos(uTime * .45 + position.y * 5.0) * .045;
            vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
            gl_Position = projectionMatrix * viewPosition;
            gl_PointSize = (2.2 + 2.0 * abs(sin(position.x * 9.0 + uTime))) * (8.0 / -viewPosition.z);
            vOpacity = .35 + .3 * sin(uTime * .9 + position.y * 8.0);
          }
        `}
        fragmentShader={`
          varying float vOpacity;
          void main() {
            float distanceFromCenter = distance(gl_PointCoord, vec2(.5));
            float glow = smoothstep(.5, .02, distanceFromCenter);
            gl_FragColor = vec4(0.91, 0.69, 0.39, glow * vOpacity);
          }
        `}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function ShufflingDeck({ onComplete }: { onComplete: () => void }) {
  const deck = useRef<THREE.Group>(null);
  const cards = useRef<Array<THREE.Group | null>>([]);
  const texture = useMemo(makeCardTexture, []);
  const geometry = useMemo(() => new RoundedBoxGeometry(1.03, 1.64, 0.035, 3, 0.045), []);
  const faceGeometry = useMemo(() => new THREE.PlaneGeometry(0.99, 1.60), []);
  const edgeMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b99769", metalness: 0.35, roughness: 0.65 }), []);
  const faceMaterial = useMemo(() => new THREE.MeshBasicMaterial({ map: texture }), [texture]);

  useEffect(() => {
    const timeline = gsap.timeline({ onComplete });
    cards.current.forEach((card, index) => {
      if (!card) return;
      const centered = index - (CARD_COUNT - 1) / 2;
      const direction = index % 2 === 0 ? -1 : 1;
      const variation = ((index * 17) % 7 - 3) / 10;
      const stagger = index * 0.012;

      gsap.set(card.position, { x: centered * 0.008, y: -0.26 + index * 0.006, z: index * 0.025 });
      gsap.set(card.rotation, { x: -0.14, y: -0.12, z: centered * 0.006 });
      gsap.set(card.scale, { x: 0.2, y: 0.2, z: 0.2 });

      timeline.to(card.scale, { x: 1, y: 1, z: 1, duration: 0.45, ease: "back.out(1.15)" }, stagger);
      timeline.to(card.position, { x: direction * (0.82 + Math.abs(variation) * 0.35), y: variation * 0.55, z: direction * 0.45 + index * 0.018, duration: 0.62, ease: "power2.inOut" }, 0.45 + stagger);
      timeline.to(card.rotation, { x: direction * 0.28, y: direction * 0.35, z: -direction * (0.34 + variation * 0.2), duration: 0.62, ease: "power2.inOut" }, 0.45 + stagger);
      timeline.to(card.position, { x: -direction * (0.9 + Math.abs(variation) * 0.25), y: 0.12 - variation * 0.7, z: -direction * 0.42 + index * 0.018, duration: 0.7, ease: "sine.inOut" }, 1.08 + stagger);
      timeline.to(card.rotation, { x: -direction * 0.22, y: -direction * 0.32, z: direction * (0.38 - variation * 0.18), duration: 0.7, ease: "sine.inOut" }, 1.08 + stagger);
      timeline.to(card.position, { x: centered * 0.008, y: -0.1 + index * 0.006, z: index * 0.025, duration: 0.48, ease: "power2.inOut" }, 1.82 + stagger);
      timeline.to(card.rotation, { x: -0.12, y: 0.08, z: centered * 0.008, duration: 0.48, ease: "power2.inOut" }, 1.82 + stagger);
      timeline.to(card.position, { x: centered * 0.22, y: -Math.abs(centered) * 0.04, z: index * 0.02, duration: 0.55, ease: "power3.out" }, 2.36 + stagger * 0.6);
      timeline.to(card.rotation, { x: -0.08, y: 0, z: -centered * 0.095, duration: 0.55, ease: "power3.out" }, 2.36 + stagger * 0.6);
    });

    return () => {
      timeline.kill();
    };
  }, [onComplete]);

  useEffect(() => () => {
    geometry.dispose();
    faceGeometry.dispose();
    edgeMaterial.dispose();
    faceMaterial.dispose();
    texture.dispose();
  }, [edgeMaterial, faceGeometry, faceMaterial, geometry, texture]);

  useFrame(({ clock }) => {
    if (deck.current) {
      deck.current.rotation.y = Math.sin(clock.elapsedTime * 0.55) * 0.035;
      deck.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.025;
    }
  });

  return (
    <group ref={deck} dispose={null}>
      {Array.from({ length: CARD_COUNT }, (_, index) => (
        <group key={index} ref={(card) => { cards.current[index] = card; }}>
          <mesh geometry={geometry} material={edgeMaterial} />
          <mesh geometry={faceGeometry} material={faceMaterial} position={[0, 0, 0.019]} />
          <mesh geometry={faceGeometry} material={faceMaterial} position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]} />
        </group>
      ))}
    </group>
  );
}

export default function ShuffleScene({ onComplete }: { onComplete: () => void }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 27 }}
      className="shuffle-canvas"
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <ambientLight intensity={1.4} />
      <directionalLight position={[2, 4, 5]} color="#ffe4b4" intensity={2} />
      <GoldenDust />
      <ShufflingDeck onComplete={onComplete} />
    </Canvas>
  );
}
