
const ZYM_MATH = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    exp: Math.exp,
    log: Math.log,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    asin: Math.asin,
    atan: Math.atan,
    pow: Math.pow,
};

export function zymCompileKernel(bytes, memory, names) {
    try {
        const imports = { e: { m: memory }, m: {} };
        for (let i = 0; i < names.length; i++) {
            const name = names[i];
            const fn = ZYM_MATH[name];
            if (typeof fn !== "function") return null;
            imports.m[name] = fn;
        }
        const module = new WebAssembly.Module(bytes);
        const instance = new WebAssembly.Instance(module, imports);
        const run = instance.exports.run;
        return typeof run === "function" ? run : null;
    } catch (_e) {
        // Strict CSP, missing SIMD support, or a rejected module: fall back to
        // the Rust interpreter without surfacing an error.
        return null;
    }
}

export function zymRunKernel(run, n, vars, varsIm, params, outs, outsIm, plane, pc) {
    run(n, vars, varsIm, params, outs, outsIm, plane, pc);
}
