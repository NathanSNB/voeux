import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Sparkles } from '@react-three/drei'
import * as THREE from 'three'

export type EnvelopeStep = 'seal' | 'flap' | 'letter' | 'pulled'

// Nombre de clics sur le sceau avant qu'il ne cède.
export const SEAL_CLICKS = 4

// Fissures qui apparaissent sur le sceau à chaque clic.
const CRACKS = [
  { x: -0.17, y: 0.11, r: 0.9, len: 0.2 },
  { x: 0.17, y: -0.04, r: -0.7, len: 0.19 },
  { x: -0.02, y: -0.21, r: 0.25, len: 0.18 },
]

type SceneProps = {
  step: EnvelopeStep
  onSeal: () => void
  onSealHit?: (clicksLeft: number) => void
  onFlap: () => void
  onLetter: () => void
}

const W = 3.5
const H = 2.35
const D = 0.16
const FRONT = D / 2
const FLAP_LEN = H * 0.66
const SEAL_Y = H / 2 - FLAP_LEN + 0.05
const SEAL_Z = FRONT + 0.055
const MAX_SHARDS = 10

type Shard = {
  p: THREE.Vector3
  v: THREE.Vector3
  r: THREE.Euler
  rv: THREE.Vector3
  life: number
}

let cachedGradient: THREE.DataTexture | null = null
function gradientMap() {
  if (!cachedGradient) {
    const data = new Uint8Array([96, 172, 255])
    cachedGradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    cachedGradient.minFilter = THREE.NearestFilter
    cachedGradient.magFilter = THREE.NearestFilter
    cachedGradient.needsUpdate = true
  }
  return cachedGradient
}

function triGeometry(pts: [number, number][]) {
  const shape = new THREE.Shape()
  shape.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1])
  shape.closePath()
  return new THREE.ShapeGeometry(shape)
}

const LETTER_LINES = [
  { y: 0.47, x: 0, w: 1.5, h: 0.15, color: '#d7263d' },
  { y: 0.16, x: 0, w: 2.2, h: 0.05, color: '#e2d3ba' },
  { y: -0.09, x: -0.1, w: 2.0, h: 0.05, color: '#e2d3ba' },
  { y: -0.34, x: 0, w: 2.2, h: 0.05, color: '#e2d3ba' },
  { y: -0.59, x: -0.35, w: 1.5, h: 0.05, color: '#e2d3ba' },
]

function Envelope({ step, onSeal, onSealHit, onFlap, onLetter }: SceneProps) {
  const [sealHits, setSealHits] = useState(0)
  const gm = gradientMap()
  const root = useRef<THREE.Group>(null!)
  const flapRef = useRef<THREE.Group>(null!)
  const flapMesh = useRef<THREE.Mesh>(null!)
  const sealRef = useRef<THREE.Group>(null!)
  const ringRef = useRef<THREE.Mesh>(null!)
  const letterRef = useRef<THREE.Group>(null!)
  const shardRefs = useRef<(THREE.Mesh | null)[]>([])
  const letterMats = useRef<THREE.Material[]>([])
  const [hover, setHover] = useState<'seal' | 'flap' | 'letter' | null>(null)

  const geos = useMemo(
    () => ({
      bottom: triGeometry([
        [-W / 2 + 0.16, -H / 2 + 0.09],
        [W / 2 - 0.16, -H / 2 + 0.09],
        [0, 0.38],
      ]),
      left: triGeometry([
        [-W / 2 + 0.1, H / 2 - 0.2],
        [-W / 2 + 0.1, -H / 2 + 0.14],
        [-0.45, 0.18],
      ]),
      right: triGeometry([
        [W / 2 - 0.1, H / 2 - 0.2],
        [W / 2 - 0.1, -H / 2 + 0.14],
        [0.45, 0.18],
      ]),
      flap: triGeometry([
        [-W / 2 + 0.05, 0],
        [W / 2 - 0.05, 0],
        [0, -FLAP_LEN],
      ]),
      shard: new THREE.IcosahedronGeometry(0.075, 0),
    }),
    [],
  )

  const anim = useRef({
    broken: false,
    sealT: 0,
    hitT: 9,
    flapKick: 0,
    letterY: 0.02,
    letterZ: FRONT + 0.03,
    letterS: 1,
    pulledT: 0,
    shards: [] as Shard[],
  })

  useEffect(() => {
    const active =
      (step === 'seal' && hover === 'seal') ||
      (step === 'flap' && hover === 'flap') ||
      (step === 'letter' && hover === 'letter')
    document.body.style.cursor = active ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hover, step])

  const breakSeal = () => {
    if (step !== 'seal') return
    const a = anim.current
    if (a.broken) return
    a.broken = true
    a.sealT = 0
    a.flapKick = 0.32
    a.shards = []
    for (let i = 0; i < MAX_SHARDS; i++) {
      const ang = (i / MAX_SHARDS) * Math.PI * 2 + Math.random() * 0.5
      const speed = 1.1 + Math.random() * 1.6
      a.shards.push({
        p: new THREE.Vector3(
          Math.random() * 0.24 - 0.12,
          SEAL_Y + Math.random() * 0.24 - 0.12,
          SEAL_Z + 0.05 + Math.random() * 0.06,
        ),
        v: new THREE.Vector3(
          Math.cos(ang) * speed,
          Math.sin(ang) * speed + 1.0,
          0.9 + Math.random() * 1.3,
        ),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0),
        rv: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ),
        life: 0.55 + Math.random() * 0.35,
      })
    }
    setHover(null)
    onSeal()
  }

  const hitSeal = () => {
    if (step !== 'seal') return
    const a = anim.current
    if (a.broken) return
    a.hitT = 0
    const next = sealHits + 1
    if (next >= SEAL_CLICKS) {
      breakSeal()
      return
    }
    setSealHits(next)
    onSealHit?.(SEAL_CLICKS - next)
  }

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const a = anim.current

    // Floating + tilt toward pointer
    const g = root.current
    const targetRotY =
      state.pointer.x * 0.28 + (step === 'pulled' ? Math.sin(t * 6) * 0.03 : 0)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetRotY, 4, dt)
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -state.pointer.y * 0.16, 4, dt)
    g.position.y = Math.sin(t * 1.3) * 0.07
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, step === 'pulled' ? 0.94 : 1, 5, dt))

    // Flap
    const flapTarget = step === 'seal' ? 0 : 2.42
    const flap = flapRef.current
    flap.rotation.x = THREE.MathUtils.damp(flap.rotation.x, flapTarget + a.flapKick, 6, dt)
    a.flapKick = THREE.MathUtils.damp(a.flapKick, 0, 5, dt)
    const flapHover = step === 'flap' && hover === 'flap' ? 1.035 : 1
    flapMesh.current.scale.setScalar(
      THREE.MathUtils.damp(flapMesh.current.scale.x, flapHover, 10, dt),
    )

    // Seal
    const seal = sealRef.current
    if (!a.broken) {
      a.hitT += dt
      const pulse = 1 + Math.sin(t * 3.2) * 0.035
      const hov = step === 'seal' && hover === 'seal' ? 1.12 : 1
      // Secousse après chaque clic : le sceau tremble et s'écrase un peu.
      const wob = Math.max(0, 1 - a.hitT / 0.4)
      seal.visible = true
      seal.scale.setScalar(pulse * hov * (1 - 0.15 * wob))
      seal.position.set(Math.sin(a.hitT * 62) * 0.05 * wob, SEAL_Y, SEAL_Z)
      seal.rotation.set(0, 0, Math.sin(t * 1.1) * 0.07 + Math.sin(a.hitT * 50) * 0.24 * wob)
    } else {
      a.sealT += dt
      const tt = a.sealT
      seal.position.set(tt * 1.6, SEAL_Y + tt * 2.4 - tt * tt * 2.6, SEAL_Z + tt * 1.2)
      seal.rotation.z += dt * 7
      seal.rotation.x += dt * 4
      const sc = Math.max(0, 1 - tt * 1.8)
      seal.scale.setScalar(sc)
      if (sc <= 0) seal.visible = false
    }

    // Pulsing ring around the seal
    const ring = ringRef.current
    const ringOn = step === 'seal' && !a.broken
    ring.visible = ringOn
    if (ringOn) {
      const phase = (t * 0.9) % 1
      ring.scale.setScalar(1 + phase * 0.75)
      ;(ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.55
    }

    // Wax shards
    for (let i = 0; i < MAX_SHARDS; i++) {
      const mesh = shardRefs.current[i]
      if (!mesh) continue
      const sh = a.shards[i]
      if (!sh || sh.life <= 0) {
        mesh.visible = false
        continue
      }
      sh.life -= dt
      sh.v.y -= 5.5 * dt
      sh.p.addScaledVector(sh.v, dt)
      sh.r.x += sh.rv.x * dt
      sh.r.y += sh.rv.y * dt
      sh.r.z += sh.rv.z * dt
      mesh.visible = true
      mesh.position.copy(sh.p)
      mesh.rotation.copy(sh.r)
      mesh.scale.setScalar(Math.min(1, sh.life * 2.2))
    }

    // Letter
    const L = letterRef.current
    const showLetter = step === 'letter' || step === 'pulled'
    L.visible = showLetter
    if (showLetter) {
      if (step === 'letter') {
        a.letterY = THREE.MathUtils.damp(a.letterY, 0.66, 5, dt)
        a.letterZ = THREE.MathUtils.damp(a.letterZ, FRONT + 0.03, 5, dt)
        a.letterS = THREE.MathUtils.damp(a.letterS, 1, 6, dt)
        a.pulledT = 0
      } else {
        a.pulledT += dt
        a.letterY = THREE.MathUtils.damp(a.letterY, 1.85, 7, dt)
        a.letterZ = THREE.MathUtils.damp(a.letterZ, 2.6, 7, dt)
        a.letterS = THREE.MathUtils.damp(a.letterS, 1.75, 7, dt)
      }
      const hov = step === 'letter' && hover === 'letter' ? 1.035 : 1
      L.position.set(Math.sin(t * 1.2) * 0.03, a.letterY, a.letterZ)
      L.rotation.z = step === 'letter' ? Math.sin(t * 1.6) * 0.025 - 0.03 : 0
      L.rotation.x = step === 'pulled' ? -0.12 : 0
      L.scale.setScalar(a.letterS * hov)
      const opacity =
        step === 'pulled' ? THREE.MathUtils.clamp(1 - (a.pulledT - 0.25) / 0.35, 0, 1) : 1
      for (const m of letterMats.current) if (m) m.opacity = opacity
    }
  })

  return (
    <group ref={root}>
      {/* Envelope body */}
      <RoundedBox
        args={[W, H, D]}
        radius={0.09}
        smoothness={4}
        onClick={(e) => {
          e.stopPropagation()
          if (step === 'flap') onFlap()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (step === 'flap') setHover('flap')
        }}
        onPointerOut={() => setHover((h) => (h === 'flap' ? null : h))}
      >
        <meshToonMaterial color="#f7e7c6" gradientMap={gm} />
      </RoundedBox>

      {/* Folds */}
      <mesh geometry={geos.bottom} position={[0, 0, FRONT + 0.004]}>
        <meshToonMaterial color="#eed9ae" gradientMap={gm} />
      </mesh>
      <mesh geometry={geos.left} position={[0, 0, FRONT + 0.002]}>
        <meshToonMaterial color="#f3e1bd" gradientMap={gm} />
      </mesh>
      <mesh geometry={geos.right} position={[0, 0, FRONT + 0.002]}>
        <meshToonMaterial color="#f3e1bd" gradientMap={gm} />
      </mesh>

      {/* Flap */}
      <group ref={flapRef} position={[0, H / 2, FRONT + 0.008]}>
        <mesh
          ref={flapMesh}
          geometry={geos.flap}
          onClick={(e) => {
            e.stopPropagation()
            if (step === 'flap') onFlap()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            if (step === 'flap') setHover('flap')
          }}
          onPointerOut={() => setHover((h) => (h === 'flap' ? null : h))}
        >
          <meshToonMaterial color="#fbf0d8" gradientMap={gm} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* The letter inside */}
      <group ref={letterRef} visible={false}>
        <RoundedBox
          args={[2.8, 1.8, 0.035]}
          radius={0.05}
          smoothness={3}
          onClick={(e) => {
            e.stopPropagation()
            if (step === 'letter') onLetter()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            if (step === 'letter') setHover('letter')
          }}
          onPointerOut={() => setHover((h) => (h === 'letter' ? null : h))}
        >
          <meshToonMaterial
            ref={(m) => {
              if (m) letterMats.current[0] = m
            }}
            color="#fffaf1"
            gradientMap={gm}
            transparent
          />
        </RoundedBox>
        {LETTER_LINES.map((line, i) => (
          <mesh key={i} position={[line.x, line.y, 0.023]}>
            <planeGeometry args={[line.w, line.h]} />
            <meshBasicMaterial
              ref={(m) => {
                if (m) letterMats.current[i + 1] = m
              }}
              color={line.color}
              transparent
            />
          </mesh>
        ))}
      </group>

      {/* Wax seal */}
      <group
        ref={sealRef}
        position={[0, SEAL_Y, SEAL_Z]}
        onClick={(e) => {
          e.stopPropagation()
          hitSeal()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (step === 'seal') setHover('seal')
        }}
        onPointerOut={() => setHover((h) => (h === 'seal' ? null : h))}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.32, 0.07, 40]} />
          <meshToonMaterial color="#d7263d" gradientMap={gm} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <torusGeometry args={[0.215, 0.032, 12, 40]} />
          <meshToonMaterial color="#b51d33" gradientMap={gm} />
        </mesh>
        {CRACKS.map((c, i) => (
          <mesh
            key={i}
            position={[c.x, c.y, 0.036]}
            rotation={[0, 0, c.r]}
            visible={sealHits > i}
          >
            <boxGeometry args={[c.len, 0.045, 0.016]} />
            <meshBasicMaterial color="#4a0710" />
          </mesh>
        ))}
      </group>

      {/* Pulsing hint ring */}
      <mesh ref={ringRef} position={[0, SEAL_Y, SEAL_Z + 0.03]} visible={false}>
        <torusGeometry args={[0.36, 0.018, 10, 48]} />
        <meshBasicMaterial color="#ffd166" transparent opacity={0.5} depthWrite={false} />
      </mesh>

      {/* Wax shards */}
      {Array.from({ length: MAX_SHARDS }).map((_, i) => (
        <mesh
          key={i}
          geometry={geos.shard}
          visible={false}
          ref={(m) => {
            shardRefs.current[i] = m
          }}
        >
          <meshToonMaterial color={i % 2 ? '#d7263d' : '#b51d33'} gradientMap={gm} />
        </mesh>
      ))}
    </group>
  )
}

function Fit({ children }: { children: ReactNode }) {
  const { viewport } = useThree()
  const scale = Math.min(1.1, viewport.width / 4.6, viewport.height / 4.6)
  return <group scale={scale}>{children}</group>
}

export function EnvelopeScene(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.1, 6.6], fov: 36 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[2.5, 4, 6]} intensity={1.7} color="#fff3d6" />
      <directionalLight position={[-4, -2, 3]} intensity={0.45} color="#b98bff" />
      <Fit>
        <mesh position={[0, 0, -1.2]}>
          <circleGeometry args={[2.6, 48]} />
          <meshBasicMaterial color="#ff9d5c" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        <Envelope {...props} />
        <Sparkles
          count={70}
          scale={[9, 6, 3]}
          position={[0, 0, -1.6]}
          size={2.4}
          speed={0.35}
          color="#ffe3a3"
          opacity={0.8}
        />
      </Fit>
    </Canvas>
  )
}
