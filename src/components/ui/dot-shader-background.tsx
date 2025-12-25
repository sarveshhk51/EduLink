'use client'

import { useCallback, useMemo, useEffect, useState } from 'react'
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { shaderMaterial, useTrailTexture } from '@react-three/drei'
import * as THREE from 'three'

type DotScreenShaderProps = {
  /**
   * Use fixed positioning (full viewport) or absolute (fill nearest relative parent).
   * Default: true (fixed)
   */
  fixed?: boolean
  className?: string
}

const DotMaterial = shaderMaterial(
  {
    time: 0,
    resolution: new THREE.Vector2(),
    dotColor: new THREE.Color('white'),
    bgColor: new THREE.Color('black'),
    mouseTrail: null,
    mousePos: new THREE.Vector2(0.5, 0.5),
    rotation: 0,
    gridSize: 80,
    dotOpacity: 0.12,
  },
  /* glsl */ `
    void main() {
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  /* glsl */ `
    uniform float time;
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
      mat2 m = mat2(c, -s, s, c);
      return m * (uv - 0.5) + 0.5;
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

      // Responsive grid density based on viewport resolution
      float responsiveGrid = gridSize * min(resolution.x, resolution.y) / 1000.0;
      responsiveGrid = clamp(responsiveGrid, 40.0, 140.0);

      vec2 cellUv = fract(rotatedUv * responsiveGrid);
      vec2 cellCenterUv = rotate((floor(rotatedUv * responsiveGrid) + 0.5) / responsiveGrid, -rotation);

      // Animated wave
      float wave = sin(length(uv - 0.5) * 14.0 - time * 1.6) * 0.5 + 0.5;

      // Trail + mouse proximity
      float trail = texture2D(mouseTrail, cellCenterUv).r;
      float mouseDist = length(uv - mousePos);
      float mouseProx = smoothstep(0.55, 0.0, mouseDist);

      float influence = max(trail * 0.9, mouseProx * 0.7) + wave * 0.12;

      float dotSize = (0.14 + wave * 0.05) * (1.0 + influence * 0.9);
      float sdf = sdfCircle(cellUv, dotSize);
      float dot = smoothstep(0.02, 0.0, sdf);

      float glow = smoothstep(dotSize + 0.10, dotSize, length(cellUv - 0.5)) * mouseProx * 0.55;

      float opacityBoost = 1.0 + max(trail * 35.0, mouseProx * 2.8) + wave * 0.25;

      vec3 dcol = dotColor * (1.0 + glow);
      vec3 col = mix(bgColor, dcol, dot * dotOpacity * opacityBoost + glow * 0.25);

      gl_FragColor = vec4(col, 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
)

function Scene() {
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)

  const [trail, onMove] = useTrailTexture({
    size: 512,
    radius: 0.15,
    maxAge: 520,
    interpolate: 1,
    ease: function easeInOutCirc(x: number) {
      return x < 0.5
        ? (1 - Math.sqrt(1 - Math.pow(2 * x, 2))) / 2
        : (Math.sqrt(1 - Math.pow(-2 * x + 2, 2)) + 1) / 2
    },
  })

  const mat = useMemo(() => new DotMaterial(), [])

  // Pull colors from the design system (HSL CSS variables)
  useEffect(() => {
    const root = document.documentElement
    const style = getComputedStyle(root)

    const primary = style.getPropertyValue('--primary').trim() // e.g. "45 93% 58%"
    const background = style.getPropertyValue('--background').trim() // e.g. "222 47% 11%"

    const toThreeHsl = (token: string) => {
      const [h, s, l] = token.split(/\s+/)
      if (!h || !s || !l) return null
      return `hsl(${h}, ${s}, ${l})`
    }

    const primaryHsl = toThreeHsl(primary)
    const bgHsl = toThreeHsl(background)

    if (primaryHsl) mat.uniforms.dotColor.value = new THREE.Color(primaryHsl)
    if (bgHsl) mat.uniforms.bgColor.value = new THREE.Color(bgHsl)

    // slightly stronger on auth pages
    mat.uniforms.dotOpacity.value = 0.14
  }, [mat])

  useFrame((state) => {
    mat.uniforms.time.value = state.clock.elapsedTime
  })

  const handlePointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      onMove(e)
      const x = e.uv?.x ?? 0.5
      const y = e.uv?.y ?? 0.5
      mat.uniforms.mousePos.value.set(x, y)
    },
    [onMove, mat]
  )

  const scale = Math.max(viewport.width, viewport.height) / 2

  return (
    <mesh scale={[scale * 2, scale * 2, 1]} onPointerMove={handlePointerMove}>
      <planeGeometry />
      <primitive
        object={mat}
        attach="material"
        resolution={[size.width * viewport.dpr, size.height * viewport.dpr]}
        mouseTrail={trail}
        rotation={0}
        gridSize={80}
      />
    </mesh>
  )
}

export const DotScreenShader = ({ fixed = true, className }: DotScreenShaderProps) => {
  const [eventSource, setEventSource] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setEventSource(document.body)
  }, [])

  return (
    <div
      className={className}
      style={{
        position: fixed ? 'fixed' : 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        overflow: 'hidden',
      }}
    >
      <Canvas
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%',
          pointerEvents: 'auto' 
        }}
        eventSource={eventSource ?? undefined}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        dpr={[1, 2]}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
      >
        <Scene />
      </Canvas>
    </div>
  )
}

export default DotScreenShader
