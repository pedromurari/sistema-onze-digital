// No Windows o export do Next grava `__next.checkout/__PAGE__.txt`, mas o navegador pede `__next.checkout.__PAGE__.txt`
// (404 = o checkout não é baixado antes do clique). Copia para o nome certo depois do build.
import { cpSync, existsSync, readdirSync } from "node:fs";
const d = "out/checkout";
if (existsSync(d)) for (const p of readdirSync(d, { withFileTypes: true })) {
  if (p.isDirectory() && p.name.startsWith("__next.")) for (const f of readdirSync(`${d}/${p.name}`)) if (f.endsWith(".txt")) cpSync(`${d}/${p.name}/${f}`, `${d}/${p.name}.${f}`);
}
