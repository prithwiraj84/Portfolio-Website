"use client";
import { Bloom, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useFrame } from "@react-three/fiber";
import { BlendFunction, ToneMappingMode, type VignetteEffect } from "postprocessing";
import { useRef } from "react";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";

/**
 * Post chain for everything but the low tier. Multisampling smooths geometry edges. Strong GPUs add
 * SMAA for the very bright ones, which alias again when tone mapping compresses them; on integrated
 * graphics it costs 5 ms a frame for a difference that is hard to see.
 */
export function Effects({ flat, aa }: { flat: boolean; aa: number }) {
  const high = useStore((s) => s.tier === "high");
  const vignette = useRef<VignetteEffect>(null);
  // The ivory room is evenly lit: no darkened corners in there
  useFrame(() => { if (vignette.current) vignette.current.darkness = 0.46 * Math.max(0, 1 - world.rig.fr * 1.25); });
  if (flat) return null;
  return (
    <EffectComposer multisampling={aa} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={2.2} luminanceSmoothing={0.4} intensity={high ? 0.7 : 0.6} radius={high ? 0.78 : 0.72} levels={high ? 8 : 6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {high ? <SMAA /> : <></>}
      <Vignette ref={vignette} eskil={false} offset={0.28} darkness={0.46} />
      {high ? <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.13} /> : <></>}
    </EffectComposer>
  );
}
