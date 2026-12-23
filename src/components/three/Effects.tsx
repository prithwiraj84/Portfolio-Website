"use client";
import { Bloom, EffectComposer, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useFrame } from "@react-three/fiber";
import { BlendFunction, ToneMappingMode, type VignetteEffect } from "postprocessing";
import { useRef } from "react";
import { world } from "@/lib/journey";
import { useStore } from "@/lib/store";

/** Conditional post chain: full on capable GPUs, trimmed on mid, absent on low. */
export function Effects({ degraded }: { degraded: boolean }) {
  const tier = useStore((s) => s.tier);
  const vignette = useRef<VignetteEffect>(null);
  // The ivory room is evenly lit: no darkened corners in there
  useFrame(() => { if (vignette.current) vignette.current.darkness = 0.46 * Math.max(0, 1 - world.rig.fr * 1.25); });
  if (tier === "low" || degraded) return null;
  if (tier === "mid")
    return (
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom mipmapBlur luminanceThreshold={2.2} luminanceSmoothing={0.4} intensity={0.55} radius={0.7} levels={6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <SMAA />
      </EffectComposer>
    );
  return (
    <EffectComposer multisampling={2} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={2.2} luminanceSmoothing={0.4} intensity={0.7} radius={0.78} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette ref={vignette} eskil={false} offset={0.28} darkness={0.46} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.13} />
    </EffectComposer>
  );
}
