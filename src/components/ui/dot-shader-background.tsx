'use client'

import { useMemo, useEffect, useCallback } from 'react'
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { shaderMaterial, useTrailTexture } from '@react-three/drei'
import * as THREE from 'three'

const DotMaterial = shaderMaterial(
  {
    time: 0,
    resolution: new THREE.Vector2(),
    dotColor: new THREE.Color('#FFFFFF'),
    bgColor: new THREE.Color('#0a0a1a'),
    mouseTrail: null,
    mousePos: new THREE.Vector2(0.5, 0.5),
    render: 0,
    rotation: 0,
    gridSize: 50,
    dotOpacity: 0.08
  },
  /* glsl */ `
    void main() {
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  /* glsl */ `
    uniform float time;
    uniform int render;
    uniform vec2 resolution;
    uniform vec3 dotColor;
    uniform vec3 bgColor;
    uniform sampler2D mouseTrail;
    uniform vec2 mousePos;
    uniform float rotation;
    uniform float gridSize;
    uniform float dotOpacity;

    vec2 rotate(vec2 uv, float angle) {
        float s = sin(angle);
        float c = cos(angle);
        mat2 rotationMatrix = mat2(c, -s, s, c);
        return rotationMatrix * (uv - 0.5) + 0.5;
    }

    vec2 coverUv(vec2 uv) {
      vec2 s = resolution.xy / max(resolution.x, resolution.y);
      vec2 newUv = (uv - 0.5) * s + 0.5;
      return clamp(newUv, 0.0, 1.0);
    }

    float sdfCircle(vec2 p, float r) {
        return length(p - 0.5) - r;
    }

    void main() {
      vec2 screenUv = gl_FragCoord.xy / resolution;
      vec2 uv = coverUv(screenUv);

      vec2 rotatedUv = rotate(uv, rotation);

      // Create a grid - responsive gridSize based on resolution
      float responsiveGrid = gridSize * min(resolution.x, resolution.y) / 1000.0;
      responsiveGrid = clamp(responsiveGrid, 30.0, 120.0);
      
      vec2 gridUv = fract(rotatedUv * responsiveGrid);
      vec2 gridUvCenterInScreenCoords = rotate((floor(rotatedUv * responsiveGrid) + 0.5) / responsiveGrid, -rotation);

      // Calculate distance from the center of each cell
      float baseDot = sdfCircle(gridUv, 0.25);

      // Full screen coverage - remove masking for full page effect
      float screenMask = 1.0;
      
      // Mouse proximity effect
      float mouseDist = length(uv - mousePos);
      float mouseGlow = smoothstep(0.4, 0.0, mouseDist);
      
      // Animated wave from center
      float waveTime = time * 1.5;
      float wave = sin(length(uv - 0.5) * 15.0 - waveTime) * 0.5 + 0.5;
      
      // Mouse trail effect
      float mouseInfluence = texture2D(mouseTrail, gridUvCenterInScreenCoords).r;
      
      // Combined scale influence from mouse trail and proximity
      float scaleInfluence = max(mouseInfluence * 0.8, mouseGlow * 0.6) + wave * 0.15;

      // Dynamic dot size based on position and mouse
      float baseDotSize = 0.15 + wave * 0.05;
      float dotSize = baseDotSize * (1.0 + scaleInfluence * 0.8);

      float sdfDot = sdfCircle(gridUv, dotSize);
      float smoothDot = smoothstep(0.02, 0.0, sdfDot);

      // Opacity influenced by mouse proximity and trail
      float opacityInfluence = max(mouseInfluence * 40.0, mouseGlow * 3.0) + wave * 0.3;

      // Create glow effect around dots near mouse
      float glowRadius = dotSize + 0.1;
      float glow = smoothstep(glowRadius, dotSize, length(gridUv - 0.5)) * mouseGlow * 0.5;

      // Mix background color with dot color
      vec3 dotWithGlow = dotColor * (1.0 + glow);
      vec3 composition = mix(bgColor, dotWithGlow, smoothDot * dotOpacity * (1.0 + opacityInfluence) + glow * 0.3);

      gl_FragColor = vec4(composition, 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
)

function Scene() {
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)
  
  const rotation = 0
  const gridSize = 80

  const themeColors = {
    dotColor: '#f59e0b', // amber-500 for brand consistency
    bgColor: '#0a0a1a',
    dotOpacity: 0.12
  }

  const [trail, onMove] = useTrailTexture({
    size: 512,
    radius: 0.15,
    maxAge: 500,
    interpolate: 1,
    ease: function easeInOutCirc(x: number) {
      return x < 0.5 ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2 : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2
    }
  })

  const dotMaterial = useMemo(() => {
    const mat = new DotMaterial()
    mat.uniforms.dotColor.value.setHex(parseInt(themeColors.dotColor.replace('#', ''), 16))
    mat.uniforms.bgColor.value.setHex(parseInt(themeColors.bgColor.replace('#', ''), 16))
    mat.uniforms.dotOpacity.value = themeColors.dotOpacity
    return mat
  }, [])

  useFrame((state) => {
    dotMaterial.uniforms.time.value = state.clock.elapsedTime
  })

  const handlePointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    onMove(e)
    // Update mouse position uniform for glow effect
    const x = (e.uv?.x ?? 0.5)
    const y = (e.uv?.y ?? 0.5)
    dotMaterial.uniforms.mousePos.value.set(x, y)
  }, [onMove, dotMaterial])

  const scale = Math.max(viewport.width, viewport.height) / 2

  return (
    <mesh scale={[scale * 2, scale * 2, 1]} onPointerMove={handlePointerMove}>
      <planeGeometry />
      <primitive
        object={dotMaterial}
        attach="material"
        resolution={[size.width * viewport.dpr, size.height * viewport.dpr]}
        mouseTrail={trail}
        rotation={rotation}
        gridSize={gridSize}
      />
    </mesh>
  )
}

export const DotScreenShader = () => {
  return (
    <div className="fixed inset-0 w-full h-full" style={{ zIndex: -1 }}>
      <Canvas
        className="w-full h-full"
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
      >
        <Scene />
      </Canvas>
    </div>
  )
}

export default DotScreenShader
