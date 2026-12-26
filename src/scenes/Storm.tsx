import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import type { SceneProps } from '../types/ui'
import { worn } from '../engine/gameLoop'
import { Relic } from './Relic'

// The eye of the storm stays on the lightning's origin as the view orbits.
const skyVertex = `
varying vec2 p;
void main(){
  vec4 eye=projectionMatrix*modelViewMatrix*vec4(0.,4.18,0.,1.);
  gl_Position=vec4(position.xy,0.,1.);
  p=(position.xy*eye.w-eye.xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
}`
const sky = `
varying vec2 p;
uniform vec4 phase;
float hash(vec2 v){
  vec3 q=fract(v.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 v){
  vec2 i=floor(v),f=fract(v);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 q=p*vec2(.28,1.);
  float r=length(q);
  vec3 col=vec3(.006,.003,.025);
  float shade=.24+.39*smoothstep(.65,3.9,length(p+vec2(0.,2.25)));
  if(r<1.8){
    float a=2.5*r-phase.x*1.65;
    q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    float n=.54*noise(4.*q)+.29*noise(9.*q)+.17*noise(21.*q);
    float mist=1.-smoothstep(.42,1.75,r+.48*n);
    float curl=smoothstep(.35,.8,n)*mist;
    col+=vec3(.19,.09,.42)*curl*(.63+phase.y);
    col+=vec3(.91,.59,1.5)*exp(-r*5.)*(.38+phase.y);
    shade=mix(shade,.96,mist);
  }
  gl_FragColor=vec4(col,shade*phase.w);
  #include <colorspace_fragment>
}`

// Each fork begins at a vertex on the same jagged spine.
const boltVertex = `
uniform vec4 phase;
varying vec2 v;
float jitter(float i){
  return fract(sin(i*72.41+floor(phase.x*17.)*33.7)*473.17)-.5;
}
float trunk(float h){
  return (jitter(h*32.)*.32+sin(h*13.+floor(phase.x*7.))*.23)*sin(h*3.14159);
}
void main(){
  float side=float(gl_InstanceID)-2.;
  float h=uv.y, x=trunk(h), y=mix(4.18,2.73,h);
  if(side!=0.){
    float root=abs(side)==1. ? .5 : .25;
    x=mix(trunk(root),sign(side)*(.62+abs(side)*.94),h)
      +(.39*jitter(h*32.+side*47.)+.18*sin(14.*h))*sin(h*3.14159);
    y=mix(4.18-1.45*root,abs(side)==1. ? 1.56 : 2.38,h);
  }
  v=vec2(position.x,abs(side));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x+position.x*.53,y,0.,1.);
}`
const bolt = `
uniform vec4 phase;
varying vec2 v;
void main(){
  float x=abs(v.x), w=max(.018,fwidth(v.x)*.55);
  float core=1.-smoothstep(.0,w+.036/(1.+v.y),x);
  vec3 c=vec3(.57,.17,2.4)*exp(-x*7.)+vec3(3.8,2.6,.64)*core;
  gl_FragColor=vec4(c,phase.y/(1.+.56*v.y));
  #include <colorspace_fragment>
}`
const shieldVertex = `
varying vec3 local;
varying float facing;
void main(){
  local=position;
  vec4 eye=modelViewMatrix*vec4(position,1.);
  facing=dot(normalize(normalMatrix*normal),normalize(-eye.xyz));
  gl_Position=projectionMatrix*eye;
}`
const shield = `
uniform vec4 phase;
varying vec3 local;
varying float facing;
void main(){
  float rim=pow(1.-clamp(facing,0.,1.),3.);
  float a=atan(local.x,local.z)+phase.x;
  float petal=abs(local.y-.32-.23*cos(8.*a));
  float front=abs(local.y-1.+phase.z*4.);
  vec3 col=vec3(.15,1.4,1.3)*rim*(.7+phase.y);
  col+=vec3(2.2,1.25,.29)*(.45*exp(-petal*95.)+exp(-front*13.));
  gl_FragColor=vec4(col,phase.w);
  #include <colorspace_fragment>
}`

const glow = { transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending } as const

export function Storm({ s, fx }: SceneProps) {
  const root = useRef<T.Group>(null!)
  const relic = useRef<T.Group>(null!)
  const bolts = useRef<T.InstancedMesh>(null!)
  const sparks = useRef<T.InstancedMesh>(null!)
  const wave = useRef<T.Mesh<T.RingGeometry, T.MeshBasicMaterial>>(null!)
  const uniforms = useMemo(() => ({ phase: { value: new T.Vector4() } }), [])
  const spark = useMemo(() => new T.Object3D(), [])
  const count = 48 + 48 * s.quality
  useFrame(({ camera }) => {
    const t = (Date.now() - fx.stamp) * 0.001
    root.current.visible = t >= 0 && t < 2.5
    if (!root.current.visible) return
    const smooth = T.MathUtils.smoothstep
    const lift = smooth(t, 0, 0.42),
      fade = 1 - smooth(t, 1.64, 2.5)
    const dt = t - (t >= 1.4 ? 1.4 : t >= 0.91 ? 0.91 : 0.42)
    const flash = dt < 0 ? 0 : Math.exp(-dt * 6.5) * (1 + 0.27 * Math.sin(dt * 58))
    uniforms.phase.value.set(t, flash, dt, lift * fade)
    bolts.current.visible = flash > 0.025
    bolts.current.rotation.y = Math.atan2(camera.position.x, camera.position.z)
    relic.current.position.set(0.96 * (1 - lift), 1.16 + lift * 1.57 + 0.05 * Math.sin(9 * t), 0.35 * (1 - lift))
    relic.current.rotation.set(0.14, t * 4, 0.13 * Math.sin(6 * t))
    relic.current.scale.setScalar(0.91 * smooth(t, 0, 0.23) * fade)
    const release = smooth(t, 1.4, 2.5)
    wave.current.visible = release > 0
    wave.current.scale.setScalar(0.36 + 5.3 * Math.sqrt(release))
    wave.current.material.opacity = 1 - release
    sparks.current.visible = dt >= 0
    if (dt < 0) return
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        speed = 1.7 + 2.6 * Math.sin(i * 13) ** 2
      const d = dt * speed,
        size = 0.017 * fade * (0.6 + 0.4 * Math.cos(i * 8 + t * 23))
      const vy = 1.25 + 1.85 * Math.sin(i * 7)
      spark.position.set(d * Math.sin(a), 2.73 + dt * (vy - 6 * dt), d * Math.cos(a))
      spark.rotation.set(0, a, 0)
      spark.rotateX(Math.atan2(speed, vy - 12 * dt))
      spark.scale.set(size, size * 5, size)
      spark.updateMatrix()
      sparks.current.setMatrixAt(i, spark.matrix)
    }
    sparks.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group ref={root}>
      <mesh renderOrder={2} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
          vertexShader={skyVertex}
          fragmentShader={sky}
        />
      </mesh>
      <group ref={relic}>
        <Relic id={worn(s)[0]?.id ?? 0} />
      </group>
      <instancedMesh ref={bolts} args={[undefined, undefined, 5]} frustumCulled={false} renderOrder={4}>
        <planeGeometry args={[1, 1, 1, 32]} />
        <shaderMaterial
          {...glow}
          uniforms={uniforms}
          side={T.DoubleSide}
          forceSinglePass
          vertexShader={boltVertex}
          fragmentShader={bolt}
        />
      </instancedMesh>
      <mesh position={[0, 1.14, 0]} scale={1.59} renderOrder={3}>
        <sphereGeometry args={[1, 52, 32]} />
        <shaderMaterial {...glow} uniforms={uniforms} vertexShader={shieldVertex} fragmentShader={shield} />
      </mesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, count]} frustumCulled={false} renderOrder={4}>
        <octahedronGeometry />
        <meshBasicMaterial {...glow} color={[3.4, 1.81, 0.55]} />
      </instancedMesh>
      <mesh ref={wave} position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <ringGeometry args={[0.977, 1, 128]} />
        <meshBasicMaterial {...glow} color={[2.8, 1.74, 0.63]} side={T.DoubleSide} />
      </mesh>
    </group>
  )
}
