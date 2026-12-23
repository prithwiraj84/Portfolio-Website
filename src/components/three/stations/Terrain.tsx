"use client";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { landClasses } from "@/lib/content";
import { smooth, world } from "@/lib/journey";
import { useStore } from "@/lib/store";
import { clock } from "../materials";
import { damp, useAsset, useStationFrame } from "../util";

/**
 * Research. A sensor head sweeps modelled relief; behind the scan line the ground is
 * resolved into six land-cover classes on a raster grid, and the classes shift with the
 * selected epoch. The terrain and its classes are illustrative, and captioned so.
 */
export function Terrain() {
  const low = useStore((s) => s.tier === "low");
  const u = useMemo(() => ({ uScan: { value: -20 }, uEpoch: { value: 0 }, uTime: clock, uPal: { value: landClasses.map((c) => new THREE.Color(c.color)) } }), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: 0x73777b, metalness: 0.72, roughness: 0.5, vertexColors: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; varying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position; vO=normal;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vP; varying vec3 vO; uniform float uScan,uEpoch,uTime; uniform vec3 uPal[6];
          float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);} 
          float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} `)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 cell=floor(vP.xz*5.5)/5.5; float e=uEpoch/7.;
          float hgt=vP.y+dot(vP.xz,vP.xz)*.0024; float slope=1.-clamp(vO.y,0.,1.);
          float rx=3.2*sin(-cell.y*.19+.6)+1.3*sin(-cell.y*.47)-2.; float rd=abs(cell.x-rx);
          float a=n1(cell*.42+3.), b=n1(cell*1.5+9.), c=n1(cell*.23+21.);
          vec2 city=cell-vec2(3.4,2.2); float urb=length(city*vec2(1.,1.25))+2.6*a+1.2*b;
          float urb2=length(cell-vec2(-7.4,-3.2))+2.2*b+1.6*a;
          int k=0;
          if(hgt>.62||slope>.34) k = b>.36?5:0;
          else if(rd<2.9+1.6*a) k = b>mix(.30,.46,e)?3:0;
          else k = a>mix(.34,.52,e)?0:(c>.5?5:3);
          if(rd<.95+.5*b) k=4;
          if(hgt<.022&&rd<.62) k=1;
          if((urb<mix(1.9,6.3,e*e*.55+e*.45)||urb2<mix(1.2,3.9,e))&&hgt<.7&&k!=1&&h1(cell)<.86) k=2;
          vec3 cls=uPal[0]; if(k==1)cls=uPal[1]; else if(k==2)cls=uPal[2]; else if(k==3)cls=uPal[3]; else if(k==4)cls=uPal[4]; else if(k==5)cls=uPal[5];
          vec2 g=abs(fract(vP.xz*5.5)-.5); float grid=smoothstep(.5,.44,max(g.x,g.y));
          float seen=step(vP.z,uScan); float near=exp(-abs(vP.z-uScan)*1.6);
           float iso=1.-smoothstep(0.,fwidth(hgt*7.)*1.4,abs(fract(hgt*7.+.5)-.5));
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.+iso*.9), cls*vColor.rgb*(.62+.38*grid)*(.86+.28*h1(cell+3.))*.62, seen*.96);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,k==1?.12:.82,seen);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,k==1?.3:.05,seen);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(.12,.66,.8)*(near*near*near*.5+smoothstep(.05,.0,abs(vP.z-uScan))*5.);");
    };
    m.customProgramCacheKey = () => "terrain";
    return m;
  }, [u]);
  const relief = useAsset(low ? "terrain_lo" : "terrain", useMemo(() => ({ GRAPHITE: mat }), [mat]));
  const optic = useAsset("optic");
  const g = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const beam = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: clock },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float uTime; varying vec2 v; void main(){ float r=.6+.4*sin(v.x*90.+uTime*3.); gl_FragColor=vec4(vec3(.12,.62,.75)*(.05+.22*pow(1.-v.y,2.))*r*smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), []);
  const fan = useMemo(() => {
    const b = new THREE.BufferGeometry();
    const W = 13, H = 3.9;
    b.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.2, 0, 0, 0.2, 0, 0, W, -H, 0, -W, -H, 0]), 3));
    b.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2));
    b.setIndex([0, 1, 2, 0, 2, 3]);
    return b;
  }, []);
  useEffect(() => () => { mat.dispose(); beam.dispose(); fan.dispose(); }, [mat, beam, fan]);
  useStationFrame(g, (t, dt) => {
    const p = world.p.research;
    const scan = -17 + 34 * smooth(p, -0.05, 0.62);
    u.uScan.value = scan;
    u.uEpoch.value = damp(u.uEpoch.value, useStore.getState().epoch, 3.5, dt);
    if (head.current) {
      head.current.position.set(1.6, 4.3 + Math.sin(t * 0.6) * 0.05, scan);
      head.current.visible = scan < 9.5;
    }
    optic.n.wheel.rotation.y = optic.n.filters.rotation.y = Math.round(p * 14) * (Math.PI / 3) * 0.5 + t * 0.05;
  });
  return (
    <group ref={g}>
      <primitive object={relief.root} />
      <group ref={head}>
        <primitive object={optic.root} scale={0.62} />
        <mesh geometry={fan} material={beam} position={[0, -0.5, 0]} />
      </group>
    </group>
  );
}
