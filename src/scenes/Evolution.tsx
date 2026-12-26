import { memo, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { realm } from '../engine/gameLoop'
import type { SceneProps } from '../types/ui'

const glow = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false } as const
const veil = { ...glow, side: T.DoubleSide, forceSinglePass: true } as const
const common = `
 uniform vec3 cycle;
 #define t cycle.x
 #define era cycle.y
 #define rank cycle.z
 varying vec2 st;
 varying vec4 light;
 const float tau=6.2831853;
 float hash(float x){return fract(sin(x*78.233)*873.431);}
`
const fragment = (body: string) => `
 varying vec2 st;
 varying vec4 light;
 void main(){
   ${body}
   #include <colorspace_fragment>
 }`
const color = fragment('gl_FragColor=light;')

// 灵气在袖外回旋，近身的一段逐渐隐去。
const breath =
  common +
  `
 void main(){
   float id=float(gl_InstanceID), u=uv.x;
   float a=2.0944*id+.52*t+3.8*u;
   float r=1.59-.55*u+.08*sin(3.*a-t);
   float h=.13+1.25*u+.12*sin(a+t*.45);
   vec3 p=vec3(sin(a)*r,h,cos(a)*r*.83);
   p.y+=position.y*.14*sin(u*3.14159);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   float fade=smoothstep(.14,.88,abs(eye.x));
   light=vec4(.18,1.6,1.48,sin(u*3.14159)*fade*(.5+.15*sin(t+id)));
   st=uv;
   gl_Position=projectionMatrix*eye;
 }`
const silk = fragment(`
 float d=abs(st.y*2.-1.);
 gl_FragColor=vec4(light.rgb,light.a*(.27*pow(1.-d,2.)+.73*exp(-92.*d*d)));`)

const pearls =
  common +
  `
 void main(){
   float i=float(gl_InstanceID), a=t*.48+i*tau/5.;
   bool five=era>=2.;
   vec3 tint=i<1.?vec3(.06,1.35,.48):i<2.?vec3(1.7,.12,.03):
     i<3.?vec3(1.55,.85,.09):i<4.?vec3(1.,1.2,1.45):vec3(.06,.38,1.8);
   vec3 p=five?vec3(1.6*sin(a),1.05+.33*sin(2.*a+t*.29),1.02*cos(a)):vec3(0.,1.02,0.);
   float r=(five?.083:rank>=4.?.094:.037)*(1.+.07*sin(t*2.+i));
   if(!five) tint=rank>=4.?vec3(1.8,.76,.08):vec3(.11,1.4,1.26);
   light=vec4(tint,five?1.:rank>=4.?.86:.4);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   #ifdef HALO
     st=position.xy*2.;
     eye.xy+=st*r*4.;
   #else
     st=(normalMatrix*normal).xy;
     eye.xyz+=mat3(modelViewMatrix)*position*r;
   #endif
   gl_Position=projectionMatrix*eye;
 }`
const pearlLight = fragment(`
 float d=length(st-vec2(-.28,.36));
 gl_FragColor=vec4(light.rgb*(.68+pow(length(st),4.))+.86*exp(-13.*d*d),light.a);`)
const haze = fragment(`
 gl_FragColor=vec4(light.rgb,light.a*pow(max(0.,1.-length(st)),3.));`)

// 每朵花三轮八瓣，内轮挺立，外轮向下舒展。
const lotus =
  common +
  `
 void main(){
   float id=float(gl_InstanceID), flower=floor(id/24.)-1.;
   float layer=mod(floor(id/8.),3.), h=uv.y, w=position.x*2.;
   float a=id*tau/8.+layer*.4+t*.24;
   float b=pow(max(0.,sin(h*3.14159)),.65);
   float r=.08+h*(.37+layer*.34)-.13*b+.14*w*w*b;
   float y=h*(1.06-layer*.34)+b*(.07-.12*layer);
   vec2 xz=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(r,w*b*.31);
   vec3 p=vec3(xz.x,y,xz.y)*(.32-.07*abs(flower));
   p+=vec3(flower*.74,2.64-.27*abs(flower)+.045*sin(1.4*t+flower),.08);
   float edge=smoothstep(.75,1.,abs(w))+.24*exp(-50.*w*w);
   light=vec4(mix(vec3(.86,.22,.01),vec3(2.,1.18,.21),h)+edge*vec3(1.,.86,.38),1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`

function seated() {
  const oval = (x: number, y: number, w: number, h: number, d: number, angle = 0) =>
    new T.SphereGeometry(1, 20, 12).scale(w, h, d).rotateZ(angle).translate(x, y, 0)
  const robe = new T.LatheGeometry(
    [
      [0.02, 0],
      [0.45, 0.04],
      [0.49, 0.1],
      [0.23, 0.28],
      [0.16, 0.4],
      [0.22, 0.62],
      [0.08, 0.7],
      [0.07, 0.78],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  )
  return mergeGeometries([
    robe,
    oval(0, 0.84, 0.127, 0.152, 0.124),
    oval(0, 1, 0.074, 0.082, 0.074),
    ...[-1, 1].map((d) => oval(d * 0.29, 0.384, 0.119, 0.33, 0.16, d * 0.44)),
    new T.TorusGeometry(0.245, 0.006, 5, 48).translate(0, 0.84, -0.14),
  ])
}
const soul =
  common +
  `
 vec3 seat(float id){
   if(era<2.)return vec3(0.,.88+.018*sin(t*2.),0.);
   float x=id-1.;
   return vec3(x*2.13,2.6-.94*abs(x)+.076*sin(t*1.3+id),-.51);
 }
 vec3 shade(float id){
   return era<2.?vec3(1.8,1.18,.31):id<1.?vec3(.38,1.21,1.54):
     id<2.?vec3(1.62,1.09,.39):vec3(1.61,.29,.16);
 }`
const avatar =
  soul +
  `
 void main(){
   float id=float(gl_InstanceID);
   vec3 p=seat(id)+position*(era<2.?.34:era<4.?.93:1.1);
   float edge=1.-abs(normalize(normalMatrix*normal).z);
   light=vec4(shade(id),.23+.65*edge*edge);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const clouds =
  soul +
  `
 void main(){
   float i=float(gl_InstanceID), id=floor(i/17.), x=mod(i,17.)/8.-1.;
   vec3 p=seat(id)+vec3(.68*x,.08*sin(i*3.+t)-.04,.14*sin(t*.56+i));
   vec4 eye=modelViewMatrix*vec4(p,1.);
   st=2.*position.xy;
   eye.xy+=st*vec2(.36,.21)*(1.-.62*abs(x));
   light=vec4(shade(id),.32);
   gl_Position=projectionMatrix*eye;
 }`

function Spirits({ u, baby }: { u: Uniforms; baby: boolean }) {
  const geometry = useMemo(seated, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <>
      <instancedMesh args={[geometry, undefined, baby ? 1 : 3]} frustumCulled={false} renderOrder={2}>
        <shaderMaterial {...glow} depthTest={!baby} uniforms={u} vertexShader={avatar} fragmentShader={color} />
      </instancedMesh>
      {!baby && (
        <instancedMesh args={[undefined, undefined, 51]} frustumCulled={false}>
          <planeGeometry />
          <shaderMaterial {...glow} uniforms={u} vertexShader={clouds} fragmentShader={haze} />
        </instancedMesh>
      )}
    </>
  )
}

function runes() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')!
  g.fillStyle = 'white'
  g.font = 'bold 48px KaiTi, STKaiti, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const text =
    '天地玄黄宇宙洪荒日月盈昃辰宿列张乾坤震巽坎离艮兑金木水火土风雷电阴阳造化太虚无极星河璇玑混沌鸿蒙元始道法清静自然神魂灵气万象归一'
  Array.from(text).forEach((c, i) => g.fillText(c, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 32))
  return new T.CanvasTexture(canvas)
}
// 黄金角取样让三千枚道纹在球面上等密度排布。
const scripture =
  common +
  `
 void main(){
   float i=float(gl_InstanceID), y=1.-(i+.5)/1500., r=sqrt(1.-y*y);
   float a=i*2.39996323+t*.12;
   vec3 n=vec3(sin(a)*r,y,cos(a)*r), right=vec3(cos(a),0.,-sin(a));
   vec3 p=n*2.53+vec3(0.,1.43,0.)+.124*(right*position.x+cross(n,right)*position.y);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   float fade=smoothstep(.83,2.04,length(eye.xy));
   light=vec4(mix(vec3(.28,.76,1.52),vec3(1.65,.98,.28),.5+.5*sin(7.*y+t)),fade*.85);
   st=(vec2(mod(i,8.),7.-mod(floor(i/8.),8.))+uv)/8.;
   gl_Position=projectionMatrix*eye;
 }`
const glyph =
  'uniform sampler2D atlas;\n' +
  fragment(`
 gl_FragColor=vec4(light.rgb,light.a*texture2D(atlas,st).a);`)
const galaxy =
  common +
  `
 void main(){
   float i=float(gl_InstanceID), q=hash(i), s=hash(i+983.);
   bool fog=mod(i,13.)<1.;
   float a=t*(.23-.12*q)+q*3.6+mod(i,2.)*3.14159+.35*s;
   float r=2.2+q*2.44;
   vec3 p=vec3(sin(a)*r,1.38+sin(a+.42)*r*.38+(s-.5)*.58,cos(a)*r);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   st=position.xy*2.;
   eye.xy+=st*(fog?.53+.63*s:.027+.048*s);
   vec3 tint=fog?vec3(.45,.14,.9):mix(vec3(.7,.65,2.),vec3(2.,1.48,.58),s);
   light=vec4(tint,smoothstep(.6,1.85,abs(eye.x))*(fog?.092:1.57+.44*sin(3.*t+i)));
   gl_Position=projectionMatrix*eye;
 }`
function Heavens({ u, q }: { u: Uniforms; q: number }) {
  const atlas = useMemo(runes, [])
  useEffect(() => () => atlas.dispose(), [atlas])
  const ink = useMemo(() => ({ ...u, atlas: { value: atlas } }), [u, atlas])
  return (
    <>
      <instancedMesh args={[undefined, undefined, 3000]} frustumCulled={false}>
        <planeGeometry />
        <shaderMaterial {...veil} uniforms={ink} vertexShader={scripture} fragmentShader={glyph} />
      </instancedMesh>
      <instancedMesh args={[undefined, undefined, [640, 1320, 2200][q]]} frustumCulled={false}>
        <planeGeometry />
        <shaderMaterial {...glow} uniforms={u} vertexShader={galaxy} fragmentShader={haze} />
      </instancedMesh>
    </>
  )
}

type Uniforms = { cycle: { value: T.Vector3 } }
const Effects = memo(function Effects({ epoch, r, q }: { epoch: number; r: number; q: number }) {
  const u = useMemo(() => ({ cycle: { value: new T.Vector3(0, epoch, r) } }), [epoch, r])
  useFrame(({ clock }) => {
    u.cycle.value.x = clock.elapsedTime
  })
  const mortal = epoch === 1,
    infant = mortal && r >= 5
  return (
    <group position={[0, 0.055, 0]} scale={1 + Math.max(0, epoch - 4) * 0.08}>
      <instancedMesh args={[undefined, undefined, 3]} frustumCulled={false}>
        <planeGeometry args={[1, 1, 64, 1]} />
        <shaderMaterial {...veil} uniforms={u} vertexShader={breath} fragmentShader={silk} />
      </instancedMesh>
      {epoch <= 2 && !infant && (
        <>
          <instancedMesh args={[undefined, undefined, mortal ? 1 : 5]} frustumCulled={false} renderOrder={2}>
            <sphereGeometry args={[1, 24, 16]} />
            <shaderMaterial
              transparent
              depthWrite={false}
              depthTest={!mortal}
              uniforms={u}
              vertexShader={pearls}
              fragmentShader={pearlLight}
            />
          </instancedMesh>
          <instancedMesh args={[undefined, undefined, mortal ? 1 : 5]} frustumCulled={false} renderOrder={3}>
            <planeGeometry />
            <shaderMaterial
              {...glow}
              depthTest={!mortal}
              uniforms={u}
              defines={{ HALO: 1 }}
              vertexShader={pearls}
              fragmentShader={haze}
            />
          </instancedMesh>
        </>
      )}
      {epoch === 2 && (
        <instancedMesh args={[undefined, undefined, 72]} frustumCulled={false}>
          <planeGeometry args={[1, 1, 8, 12]} />
          <shaderMaterial side={T.DoubleSide} uniforms={u} vertexShader={lotus} fragmentShader={color} />
        </instancedMesh>
      )}
      {(infant || epoch === 3 || epoch === 4) && <Spirits u={u} baby={infant} />}
      {epoch >= 5 && <Heavens u={u} q={q} />}
    </group>
  )
})

export function Evolution({ s }: SceneProps) {
  const { epoch, r } = realm(s)
  return <Effects epoch={epoch} r={r} q={s.quality} />
}
