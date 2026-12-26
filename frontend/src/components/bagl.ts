import type {CircuitOperation} from '../types';

export function compileCircuit(n:number,ops:CircuitOperation[]) {
  const lines=['// Wire zero is the rightmost bit.', 'let r0 = qreg('+n+') in'];
  ops.forEach(({gate},i)=>{
    if (!gate || !['H','X','Z','CX'].includes(gate.gate_name)) throw Error('Unsupported gate');
    lines.push(`let r${i+1} = q${gate.gate_name.toLowerCase()}(r${i}, ${gate.qubits.join(', ')}) in`);
  });
  return [...lines,`qstate(r${ops.length})`].join('\n');
}

export function playground(source:string) {
  const code=btoa(String.fromCharCode(...new TextEncoder().encode(source)))
    .replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const base=location.pathname.startsWith('/quantum/') ? '/bagl/playground/' : 'https://aibrahm.github.io/bagl/playground/';
  return base+'#code='+code;
}

export function runBagl(source:string,signal?:AbortSignal):Promise<string>{
  return new Promise((resolve,reject)=>{
    const worker=new Worker(import.meta.env.BASE_URL+'bagl-runtime/worker.js');
    const cancel=()=>finish('Cancelled');
    const timer=setTimeout(()=>finish('Bagl took too long. Try a shorter circuit.'),10000);
    function finish(error?:string,value?:string) {
      clearTimeout(timer);
      worker.terminate();
      signal?.removeEventListener('abort',cancel);
      if(error || !value) reject(Error(error || 'No result from Bagl'));
      else resolve(value);
    }
    if(signal?.aborted) return cancel();
    signal?.addEventListener('abort',cancel);
    worker.onmessage=({data})=>finish(data.error,data.value);
    worker.onerror=()=>finish('Could not start the Bagl compiler. Reload to try again.');
    worker.postMessage(source);
  });
}
