
export function zym_expr_ptrs(arr) {
    const n = arr.length >>> 0;
    const out = new Uint32Array(n);
    if (n === 0) return out;
    const first = arr[0];
    if (first === null || first === undefined) return out;
    const proto = Object.getPrototypeOf(first);
    if (proto === null || !proto.constructor || proto.constructor.name !== 'ZymExpr') {
        return out;
    }
    for (let i = 0; i < n; i++) {
        const v = arr[i];
        if (v === null || v === undefined) return out;
        // Same class/prototype => same generated wrapper class.
        if (Object.getPrototypeOf(v) !== proto) return out;
        const p = v.__wbg_ptr;
        if (typeof p !== 'number' || p <= 0 || (p & 3) !== 0) return out;
        out[i] = p;
    }
    return out;
}
