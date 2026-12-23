import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "blender/**", "legacy/**", "next-env.d.ts"] },
  ...next,
  ...ts,
  {
    // The render loop works on mutable three.js objects outside React state by design.
    files: ["src/components/three/**"],
    rules: { "react-hooks/immutability": "off", "react-hooks/refs": "off", "react-hooks/purity": "off" },
  },
];
export default config;
