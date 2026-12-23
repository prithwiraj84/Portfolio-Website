"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { clock } from "./materials";

/** Dust that lives in a box around the camera and wraps, so it is always there and never respawns. */
export function Dust() {
  const tier = useStore((s) => s.tier);
  const count = tier === "high" ? 900 : tier === "mid" ? 450 : 160;
  const { gl } = useThree();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3), r = new Float32Array(count);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) { p.set([rnd() * 40, rnd() * 22, rnd() * 40], i * 3); r[i] = rnd(); }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("aR", new THREE.BufferAttribute(r, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }, [count]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: clock, uGain: { value: 1 }, uDpr: { value: 1 } },
    vertexShader: `attribute float aR; uniform float uTime,uDpr; varying float vA;
      void main(){ vec3 box=vec3(40.,22.,40.);
        vec3 q=position+vec3(sin(uTime*.11+aR*40.)*.9, uTime*(.05+.12*aR), cos(uTime*.09+aR*70.)*.9);
        q=mod(q-cameraPosition+box*.5,box)-box*.5+cameraPosition;
        vec4 mv=viewMatrix*vec4(q,1.); float d=-mv.z;
        vA=smoothstep(.6,3.,d)*smoothstep(20.,8.,d)*(.25+.75*aR);
        gl_PointSize=uDpr*(1.+2.2*aR*aR)*clamp(9./d,.6,3.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uGain; varying float vA;
      void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.05,r)*vA*uGain; if(a<.003)discard; gl_FragColor=vec4(vec3(1.,.9,.76)*a*.5,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  useEffect(() => { mat.uniforms.uDpr.value = gl.getPixelRatio(); }, [gl, mat]);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => () => { mat.dispose(); }, [mat]);
  useFrame(() => { mat.uniforms.uGain.value = world.intro * Math.max(0, 1 - world.rig.fr * 2.2); });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/** Soft additive card: light spilling through an opening. Faces +Z. */
export function Glow({ size, color, position, gain }: { size: number; color: THREE.Color; position: [number, number, number]; gain: () => number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: color }, uG: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uG; varying vec2 v; void main(){ float r=length(v); float a=exp(-r*r*5.5)*smoothstep(1.,.55,r); gl_FragColor=vec4(uC*a*uG,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [color]);
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => { mat.uniforms.uG.value = gain(); if (ref.current) ref.current.visible = mat.uniforms.uG.value > 0.002; });
  return <mesh ref={ref} position={position} material={mat}><planeGeometry args={[size, size]} /></mesh>;
}

/** Volumetric beam: an open cone shaded by view angle, height falloff and drifting haze. */
export function Beam({ top, bottom, height, position, gain, color, rotation }: { top: number; bottom: number; height: number; position: [number, number, number]; gain: () => number; color: THREE.Color; rotation?: [number, number, number] }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: color }, uG: { value: 0 }, uTime: clock },
    vertexShader: `varying vec3 vN,vV,vW; varying float vH; void main(){ vH=uv.y; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uG,uTime; varying vec3 vN,vV,vW; varying float vH;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);} 
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);} 
      void main(){ float e=pow(abs(dot(normalize(vN),normalize(vV))),2.2); float haze=.55+.6*n(vW*.45+vec3(0.,-uTime*.12,uTime*.05));
        gl_FragColor=vec4(uC*e*haze*smoothstep(0.,.35,vH)*mix(.35,1.,vH)*uG,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [color]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => { mat.uniforms.uG.value = gain(); });
  return <mesh position={position} rotation={rotation} material={mat}><cylinderGeometry args={[top, bottom, height, 48, 1, true]} /></mesh>;
}
