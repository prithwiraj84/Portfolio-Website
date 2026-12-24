/**
 * blender/export/*.glb  ->  public/models/*.glb
 * Meshopt compression with quantised normals / UVs / AO. Positions stay float (snapped
 * to a ~0.5 mm grid so they compress) because quantising them would rewrite node
 * transforms, and the runtime animates those nodes directly.
 */
import { readdirSync, statSync } from "node:fs";
import { Logger, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const only = process.argv.slice(2);
const files = readdirSync("blender/export").filter((f) => f.endsWith(".glb") && (!only.length || only.some((o) => f === `${o}.glb`)));
const kb = (p) => Math.round(statSync(p).size / 1024);
let total = 0;

await Promise.all(files.map(async (f) => {
  const doc = await io.read(`blender/export/${f}`);
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  await doc.transform(
    dedup(), weld(),
    prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }),
    reorder({ encoder: MeshoptEncoder, target: "size" }),
    quantize({ pattern: /^(NORMAL|TEXCOORD_0|COLOR_0)$/, quantizeNormal: 12, quantizeTexcoord: 12, quantizeColor: 8 }),
  );
  const G = 2048;
  for (const acc of doc.getRoot().listAccessors()) {
    const used = acc.listParents().some((p) => p.propertyType === "Primitive" && p.getAttribute("POSITION") === acc);
    if (!used) continue;
    const a = acc.getArray();
    for (let i = 0; i < a.length; i++) a[i] = Math.round(a[i] * G) / G;
    acc.setArray(a);
  }
  // Not FILTER: it squeezes normals to 8 bits, which smears reflections on polished metal
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(`public/models/${f}`, doc);
  const out = kb(`public/models/${f}`);
  total += out;
  console.log(f.padEnd(20), `${kb(`blender/export/${f}`)} KB -> ${out} KB`);
}));
console.log("total", total, "KB");
