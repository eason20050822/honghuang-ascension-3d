import { memo } from 'react'
import { treasures } from '../data'
import * as T from 'three'

/** All relics use the same pivot and radius for battle and tribulation. */
export const Relic = memo(function Relic({ id }: { id: number }) {
  const [, , color, shape, style] = treasures[id] || treasures[0]
  const gold = '#ffdb84'
  const width = 0.92 + 0.07 * (id % 5),
    n = 4 + (id % 7)
  const metal = <meshStandardMaterial color={gold} emissive="#98531e" roughness={0.23} metalness={0.55} />
  const gem = (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={0.72}
      metalness={0.47}
      roughness={0.28}
      flatShading
    />
  )
  const glow = <meshBasicMaterial color={new T.Color(color).multiplyScalar(2.7)} toneMapped={false} />
  const ring = (r: number, y: number, w = 0.012) => (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r, w, 6, 48]} />
      {metal}
    </mesh>
  )
  return (
    <group scale={[width, 1, width]}>
      {shape === 'sword' ? (
        <>
          <mesh position={[0, 0.24, 0]} scale={[0.119, 0.685, 0.064]}>
            <octahedronGeometry />
            {gem}
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <cylinderGeometry args={[0.036, 0.043, 0.58, 8]} />
            {metal}
          </mesh>
          <mesh position={[0, -0.263, 0]} scale={[0.32, 0.063, 0.08]}>
            <octahedronGeometry />
            {metal}
          </mesh>
          <mesh position={[0, -0.743, 0]}>
            <octahedronGeometry args={[0.073]} />
            {glow}
          </mesh>
        </>
      ) : shape === 'bell' ? (
        <>
          <mesh>
            <cylinderGeometry args={[0.237, 0.46, 0.962, 24]} />
            {gem}
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <sphereGeometry args={[0.24, 18, 12]} />
            {metal}
          </mesh>
          {ring(0.477, -0.47, 0.043)}
          {ring(0.416, -0.264, 0.024)}
          {ring(0.289, 0.299, 0.019)}
          <mesh position={[0, -0.485, 0]}>
            <sphereGeometry args={[0.117]} />
            {metal}
          </mesh>
        </>
      ) : shape === 'disc' ? (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.631, 0.631, 0.048, 64]} />
            {gem}
          </mesh>
          {ring(0.653, 0, 0.04)}
          {ring(0.497, 0.04)}
          {[1, -1].map((d) => (
            <group key={d} rotation={[0, d === 1 ? 0 : Math.PI, 0]}>
              <mesh position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.469, 0.469, 0.015, 32, 1, false, 0, Math.PI]} />
                <meshBasicMaterial color={d === 1 ? '#fffbe0' : '#041123'} />
              </mesh>
              <mesh position={[0, 0.05, 0.233]}>
                <cylinderGeometry args={[0.234, 0.234, 0.015, 32]} />
                <meshBasicMaterial color={d === 1 ? '#fffbe0' : '#041123'} />
              </mesh>
              <mesh position={[0, 0.067, 0.233]}>
                <cylinderGeometry args={[0.05, 0.05, 0.015, 12]} />
                <meshBasicMaterial color={d !== 1 ? '#fffbe0' : '#041123'} />
              </mesh>
            </group>
          ))}
        </group>
      ) : shape === 'pagoda' ? (
        <>
          <mesh>
            <cylinderGeometry args={[0.1, 0.25, 1.3, 6]} />
            {gem}
          </mesh>
          {Array.from({ length: 5 }, (_, i) => (
            <mesh key={i} position={[0, i * 0.25 - 0.43, 0]}>
              <coneGeometry args={[0.51 - i * 0.068, 0.25, 6]} />
              {metal}
            </mesh>
          ))}
        </>
      ) : shape === 'axe' ? (
        <>
          <mesh rotation={[0, 0, -0.4]}>
            <cylinderGeometry args={[0.04, 0.048, 1.55, n]} />
            {metal}
          </mesh>
          <mesh position={[0.16, 0.414, 0]} rotation={[0, 0, -0.4]} scale={[0.62, 0.321, 0.104]}>
            <dodecahedronGeometry />
            {gem}
          </mesh>
        </>
      ) : shape === 'lotus' ? (
        <>
          {Array.from({ length: n + 3 }, (_, i) => (
            <group key={i} rotation={[0, (i * 2 * Math.PI) / (n + 3), 0]}>
              <mesh rotation={[1.04, 0, 0]} position={[0, 0, 0.28]} scale={[0.135, 0.44, 0.1]}>
                <octahedronGeometry args={[1, 1]} />
                {gem}
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.125, 0]}>
            <icosahedronGeometry args={[0.189, 1]} />
            {glow}
          </mesh>
          {ring(0.315, -0.16, 0.04)}
        </>
      ) : shape === 'scroll' ? (
        <>
          <mesh>
            <boxGeometry args={[0.77, 0.98, 0.038]} />
            {gem}
          </mesh>
          {[-1, 1].map((i) => (
            <mesh key={i} position={[0, i * 0.496, 0]} rotation={[0, 0, 1.571]}>
              <cylinderGeometry args={[0.064, 0.064, 1.04, 12]} />
              {metal}
            </mesh>
          ))}
          <mesh>
            <torusGeometry args={[0.218, 0.033, 5, 12]} />
            {glow}
          </mesh>
        </>
      ) : (
        <>
          <mesh>
            <icosahedronGeometry args={[0.437, 2]} />
            {gem}
          </mesh>
          {ring(0.614, 0, 0.024)}
          <group rotation={[0.95, 0.3, 0.32]}>{ring(0.695, 0, 0.018)}</group>
        </>
      )}
      <group rotation={[Math.PI * 0.22, style * 0.45, 0.37]}>{ring(0.76, 0, 0.006)}</group>
    </group>
  )
})
