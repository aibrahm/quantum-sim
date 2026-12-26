// Small, deliberately strict OpenQASM 2 subset for the local state-vector engine.
export function parseCircuit(source: string) {
  const lines = source.replace(/\/\/[^\n]*/g, '').split(';').map(s=>s.trim()).filter(Boolean);
  let n = 0;
  const gates: {name:'H'|'X'|'Z'|'CX'; wires:number[]}[] = [];
  for (const line of lines) {
    if (/^(OPENQASM\s+2\.0|include\s+"qelib1.inc")$/.test(line)) continue;
    const reg = /^qreg\s+q\[([23])\]$/.exec(line);
    if (reg && !n) { n = Number(reg[1]); continue; }
    const m = /^(h|x|z|cx)\s+q\[(\d)\](?:\s*,\s*q\[(\d)\])?$/.exec(line);
    if (!m || !n || (m[1]==='cx') !== !!m[3] || gates.length >= 128)
      throw Error('Use qreg q[2] or q[3] and up to 128 h, x, z or cx gates.');
    const wires = m.slice(2).filter(Boolean).map(Number);
    if (wires.some(w=>w>=n) || wires[0]===wires[1]) throw Error('Check the wire numbers.');
    gates.push({name:m[1].toUpperCase() as typeof gates[number]['name'], wires});
  }
  if (!n) throw Error('Declare qreg q[2] or qreg q[3].');
  return {n,gates};
}
