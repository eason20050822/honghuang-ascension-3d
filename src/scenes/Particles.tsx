import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, type InstancedMesh } from 'three'
import type { SceneProps } from '../types/ui'

const trail = 14
const vertex = `
uniform float time, inhale, stars, streams;
varying vec2 coord;
varying vec3 tint;
varying float light, flare;

float hash(float n) {
  n=fract(n*.1031);
  n*=n+33.33;
  return fract(n*(n+n));
}
void main(){
  float i=float(gl_InstanceID);
  vec3 center;
  float size;
  coord=uv*2.-1.;
  flare=0.;
  if(i<stars){
    float y=2.*hash(i+31.)-1.;
    float a=6.283185*hash(i+713.)+time*.003;
    float r=sqrt(1.-y*y);
    center=vec3(r*cos(a),y,r*sin(a))*mix(17.,54.,hash(i+172.));
    center.y+=.34*sin(time*.35+i);
    float seed=hash(i+85.);
    flare=step(.966,seed);
    tint=mix(vec3(.32,.86,1.),vec3(1.6,.92,.35),step(.73,seed));
    light=(.43+.26*sin(time*(.6+seed)+i))*(.6+.4*seed+.4*flare);
    size=.07+.1*seed+.19*flare;
  }else{
    // A head and its tail sample the same spiral at successive ages.
    float id=floor((i-stars)/${trail}.);
    float tail=mod(i-stars,${trail}.)/${trail}.;
    float seed=hash(id+43.);
    float phase=hash(id+91.);
    bool pulse=id>=streams;
    float age=pulse ? (inhale-.19*phase)*(.93+.32*seed)
                    : fract(time*(.12+.067*seed)+phase);
    float p=clamp(age-tail*(pulse ? .095 : .045),0.,1.);
    float a=id*2.39996+p*(pulse ? 2.2 : 4.4)+.17*time;
    float r=.24+(1.-p)*(2.75+seed);
    float y=mix(.24+phase*(pulse ? 2.2 : 1.25),1.04,p);
    center=vec3(r*cos(a),y+.22*sin(a+phase*6.)*(1.-p),r*sin(a));
    tint=mod(id,3.)<1. ? vec3(2.1,1.13,.28) : vec3(.18,1.55,1.08);
    light=smoothstep(0.,.11,p)*(1.-smoothstep(.82,1.,p));
    light*=tail==0. ? 1. : .32*(1.-tail)*(1.-tail);
    size=(tail==0. ? .093 : .056-.025*tail)*(pulse ? 1.2 : 1.);
  }
  vec4 view=modelViewMatrix*vec4(center,1.);
  float depth=max(0.,-view.z);
  light*=smoothstep(1.,3.5,depth);
  view.xy+=coord*clamp(size,depth*.002,depth*.019);
  gl_Position=projectionMatrix*view;
}`

const fragment = `
varying vec2 coord;
varying vec3 tint;
varying float light, flare;
void main(){
  float d=dot(coord,coord);
  float glow=exp(-39.*d)+.19*exp(-5.*d);
  float ray=exp(-24.*min(abs(coord.x),abs(coord.y)));
  glow+=flare*ray*.66*(1.-smoothstep(.0,1.,d));
  gl_FragColor=vec4(tint,min(1.,glow*light));
  #include <colorspace_fragment>
}`

export function Particles({ s, stage, fx }: SceneProps) {
  const mesh = useRef<InstancedMesh>(null!)
  const stars = [420, 720, 1080][s.quality]
  const streams = stage === 0 ? 14 + s.quality * 8 : 0
  const count = stars + streams * trail
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      inhale: { value: 2 },
      stars: { value: stars },
      streams: { value: streams },
    }),
    [stars, streams],
  )
  useFrame(({ clock }) => {
    const age = streams && fx.name === 'breath' ? (Date.now() - fx.stamp) / 1000 : 2
    uniforms.time.value = clock.elapsedTime
    uniforms.inhale.value = age
    mesh.current.count = age < 1.4 ? count + streams * trail : count
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count + streams * trail]} frustumCulled={false}>
      <planeGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        toneMapped={false}
        blending={AdditiveBlending}
        uniforms={uniforms}
        onUpdate={(m) => {
          m.uniforms = uniforms
        }}
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </instancedMesh>
  )
}
