/* @ts-self-types="./zym_wasm.d.ts" */
import { zymCompileKernel } from './snippets/zym-wasm-7e0828b84627a9b9/inline1.js';
import * as import1 from "./snippets/zym-wasm-7e0828b84627a9b9/inline0.js"
import * as import2 from "./snippets/zym-wasm-7e0828b84627a9b9/inline1.js"


/**
 * `(expression, status)` returned by `cancelWithStatus()`.
 */
export class ZymCancelResult {
    static __wrap(ptr) {
        const obj = Object.create(ZymCancelResult.prototype);
        obj.__wbg_ptr = ptr;
        ZymCancelResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymCancelResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymcancelresult_free(ptr, 0);
    }
    /**
     * @returns {ZymExpr}
     */
    get expr() {
        const ret = wasm.zymcancelresult_expr(this.__wbg_ptr);
        return ZymExpr.__wrap(ret);
    }
    /**
     * @returns {string}
     */
    get status() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymcancelresult_status(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) ZymCancelResult.prototype[Symbol.dispose] = ZymCancelResult.prototype.free;

/**
 * A compiled multi-output numerical program.
 *
 * Immutable after compilation: one instance can back any number of sweep
 * sessions with different parameter vectors.
 */
export class ZymCompiledProgram {
    static __wrap(ptr) {
        const obj = Object.create(ZymCompiledProgram.prototype);
        obj.__wbg_ptr = ptr;
        ZymCompiledProgramFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymCompiledProgramFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymcompiledprogram_free(ptr, 0);
    }
    /**
     * Pins an interleaved `complex128` layout for repeated parameter sweeps.
     * @param {number} n_pts
     * @returns {ZymSweepSession}
     */
    createComplexSession(n_pts) {
        const ret = wasm.zymcompiledprogram_createComplexSession(this.__wbg_ptr, n_pts);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymSweepSession.__wrap(ret[0]);
    }
    /**
     * Pins a split real/imaginary layout for repeated parameter sweeps.
     * @param {number} n_pts
     * @returns {ZymSweepSession}
     */
    createComplexSoaSession(n_pts) {
        const ret = wasm.zymcompiledprogram_createComplexSoaSession(this.__wbg_ptr, n_pts);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymSweepSession.__wrap(ret[0]);
    }
    /**
     * Pins a real input/output layout for repeated parameter sweeps.
     * @param {number} n_pts
     * @returns {ZymSweepSession}
     */
    createRealSession(n_pts) {
        const ret = wasm.zymcompiledprogram_createRealSession(this.__wbg_ptr, n_pts);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymSweepSession.__wrap(ret[0]);
    }
    /**
     * Emits the standalone micro-JIT module for `mode`.
     *
     * `mode` is `"real"`, `"complex_soa"` or `"complex_aos"`; `simd` defaults
     * to the build's `simd128` target feature. Throws when the programme uses
     * an opcode the requested mode cannot compile (the session falls back to
     * the interpreter in that case).
     * @param {string} mode
     * @param {boolean | null} [simd]
     * @returns {Uint8Array}
     */
    emitWasm(mode, simd) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcompiledprogram_emitWasm(this.__wbg_ptr, ptr0, len0, isLikeNone(simd) ? 0xFFFFFF : simd ? 1 : 0);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v2;
    }
    /**
     * WGSL source for the WebGPU path (`precision` is `"f32"` or `"f64"`).
     * @param {string | null} [precision]
     * @returns {string}
     */
    emitWgsl(precision) {
        let deferred3_0;
        let deferred3_1;
        try {
            var ptr0 = isLikeNone(precision) ? 0 : passStringToWasm0(precision, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len0 = WASM_VECTOR_LEN;
            const ret = wasm.zymcompiledprogram_emitWgsl(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * One-shot `complex128` evaluation over interleaved planes
     * (`[re0, im0, re1, im1, ...]`), returning `K` interleaved output planes.
     * @param {Float64Array | number[]} vars_interleaved
     * @param {number} n_pts
     * @param {Float64Array | number[] | null} [params]
     * @returns {Float64Array}
     */
    evalComplex(vars_interleaved, n_pts, params) {
        const val3 = +n_pts;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF64ToWasm0(vars_interleaved, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(params) ? 0 : passArrayF64ToWasm0(params, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        const ret = wasm.zymcompiledprogram_evalComplex(this.__wbg_ptr, ptr0, len0, val3, ptr1, len1);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v4 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v4;
    }
    /**
     * One-shot `float64` evaluation.
     *
     * `varsFlat` is column-major (`vars[v * nPts + p]`); the result is
     * `outputs[k * nPts + p]`. This copies both sides in and out of Wasm --
     * use a session for repeated sweeps.
     * @param {Float64Array | number[]} vars_flat
     * @param {number} n_pts
     * @param {Float64Array | number[] | null} [params]
     * @returns {Float64Array}
     */
    evalReal(vars_flat, n_pts, params) {
        const val3 = +n_pts;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF64ToWasm0(vars_flat, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(params) ? 0 : passArrayF64ToWasm0(params, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        const ret = wasm.zymcompiledprogram_evalReal(this.__wbg_ptr, ptr0, len0, val3, ptr1, len1);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v4 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
        return v4;
    }
    /**
     * Whether the programme reads per-sweep parameters.
     * @returns {boolean}
     */
    get hasParams() {
        const ret = wasm.zymcompiledprogram_hasParams(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Number of flattened three-address instructions.
     * @returns {number}
     */
    get numInstructions() {
        const ret = wasm.zymcompiledprogram_numInstructions(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of fused outputs (`K`).
     * @returns {number}
     */
    get numOutputs() {
        const ret = wasm.zymcompiledprogram_numOutputs(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of per-sweep scalar parameters.
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymcompiledprogram_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of per-point vector inputs.
     * @returns {number}
     */
    get numVars() {
        const ret = wasm.zymcompiledprogram_numVars(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * One-call multi-corner × multi-frequency complex SoA sweep.
     *
     * `s_re` / `s_im` are the shared frequency columns (the programme must
     * read exactly one vector input); `param_grid` is corner-major
     * `n_corners * numParams`; every output is `n_corners * n_freq`.
     * Returns `[re_out0, im_out0, re_out1, ...]`.
     * @param {Float64Array} s_re
     * @param {Float64Array} s_im
     * @param {Float64Array} param_grid
     * @param {number} n_corners
     * @returns {Array<any>}
     */
    sweepParamGrid(s_re, s_im, param_grid, n_corners) {
        const ret = wasm.zymcompiledprogram_sweepParamGrid(this.__wbg_ptr, s_re, s_im, param_grid, n_corners);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Diagnostics string.
     * @returns {string}
     */
    toString() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymcompiledprogram_toString(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Structured WebGPU descriptor:
     *
     * ```text
     * { shader, precision, workgroupSize, numVars, numParams, numOutputs,
     *   hasParams, bindings: { inputs: 0, outputs: 1, meta: 2, params: 3|null } }
     * ```
     * @param {string | null} [precision]
     * @returns {any}
     */
    wgslDescriptor(precision) {
        var ptr0 = isLikeNone(precision) ? 0 : passStringToWasm0(precision, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcompiledprogram_wgslDescriptor(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymCompiledProgram.prototype[Symbol.dispose] = ZymCompiledProgram.prototype.free;

/**
 * An isolated expression universe.
 *
 * ```js
 * const ctx = new zym.ZymContext();
 * const [x, y] = ctx.symbols("x y");
 * assert(ctx.parse("x + y").equals(x.add(y)));
 * ```
 */
export class ZymContext {
    static __wrap(ptr) {
        const obj = Object.create(ZymContext.prototype);
        obj.__wbg_ptr = ptr;
        ZymContextFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymContextFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymcontext_free(ptr, 0);
    }
    /**
     * Declares `sym` positive for subsequent simplification.
     *
     * Must be called before the symbol is first created in this context:
     * symbol attributes are immutable once registered.
     * @param {string} sym
     */
    assumePositive(sym) {
        const ptr0 = passStringToWasm0(sym, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_assumePositive(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Declares `sym` real for subsequent simplification.
     * @param {string} sym
     */
    assumeReal(sym) {
        const ptr0 = passStringToWasm0(sym, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_assumeReal(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Exact leading-order (or `orderKeep`-corrected) asymptotic truncation.
     *
     * `weights` is an array of `[symbol, integer]` pairs.
     * @param {ZymExpr} expr
     * @param {Array<any>} weights
     * @param {number | null} [order_keep]
     * @param {boolean | null} [fold_parallel]
     * @returns {ZymExpr}
     */
    asymptoticDominant(expr, weights, order_keep, fold_parallel) {
        _assertClass(expr, ZymExpr);
        const ret = wasm.zymcontext_asymptoticDominant(this.__wbg_ptr, expr.__wbg_ptr, weights, isLikeNone(order_keep) ? Number.MAX_SAFE_INTEGER : (order_keep) >>> 0, isLikeNone(fold_parallel) ? 0xFFFFFF : fold_parallel ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Interns an arbitrary-precision decimal/scientific literal.
     * @param {string} s
     * @param {number} dps
     * @returns {ZymExpr}
     */
    bigFloat(s, dps) {
        const val2 = +dps;
        const ptr0 = passStringToWasm0(s, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_bigFloat(this.__wbg_ptr, ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Forgets every requested assumption.
     */
    clearAssumptions() {
        wasm.zymcontext_clearAssumptions(this.__wbg_ptr);
    }
    /**
     * Batch-compiles expressions sharing `(vars, params)` with one shared
     * skeleton cache.
     *
     * Returns one `ZymCompiledProgram` per input expression, in order.
     * Available in the `circuit-lite` bundle: it never touches `zym-groebner`
     * or `zym-calculus`.
     * @param {Array<any>} exprs
     * @param {Array<any>} vars
     * @param {Array<any>} params
     * @returns {Array<any>}
     */
    compileBatch(exprs, vars, params) {
        const ret = wasm.zymcontext_compileBatch(this.__wbg_ptr, exprs, vars, params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Interns an inexact `f64` leaf.
     * @param {number} x
     * @returns {ZymExpr}
     */
    floatVal(x) {
        const ret = wasm.zymcontext_floatVal(this.__wbg_ptr, x);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Returns a fresh symbol named `prefix + n` that cannot collide with any
     * symbol already registered in this context.
     * @param {string} prefix
     * @returns {ZymExpr}
     */
    freshSymbol(prefix) {
        const ptr0 = passStringToWasm0(prefix, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_freshSymbol(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Wraps a context-local raw expression id produced by `ZymExpr.rawId()`.
     *
     * The id is validated against this context's base region before use, so a
     * forged or out-of-range number is a clean `JsError`, never an
     * out-of-bounds arena access.
     * @param {number} id
     * @returns {ZymExpr}
     */
    fromRawId(id) {
        const ret = wasm.zymcontext_fromRawId(this.__wbg_ptr, id);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Deep-copies an expression (from any context) into this one.
     * @param {ZymExpr} expr
     * @returns {ZymExpr}
     */
    importExpr(expr) {
        _assertClass(expr, ZymExpr);
        const ret = wasm.zymcontext_importExpr(this.__wbg_ptr, expr.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Interns an exact integer from a decimal string / JS number / BigInt.
     * @param {any} value
     * @returns {ZymExpr}
     */
    integer(value) {
        const ret = wasm.zymcontext_integer(this.__wbg_ptr, value);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Creates an isolated expression universe.
     *
     * `shards` is the arena shard count (default 8, clamped to `1..=64`).
     * @param {number | null} [shards]
     */
    constructor(shards) {
        const ret = wasm.zymcontext_new(isLikeNone(shards) ? Number.MAX_SAFE_INTEGER : (shards) >>> 0);
        this.__wbg_ptr = ret;
        ZymContextFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * `ctx.parallel([a, b, ...])`: `a || b = 1 / (1/a + 1/b)`.
     * @param {Array<any>} exprs
     * @returns {ZymExpr}
     */
    parallel(exprs) {
        const ret = wasm.zymcontext_parallel(this.__wbg_ptr, exprs);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Parses LaTeX inside this context.
     * @param {string} text
     * @param {boolean | null} [split_multichar_vars]
     * @returns {ZymExpr}
     */
    parseLatex(text, split_multichar_vars) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_parseLatex(this.__wbg_ptr, ptr0, len0, isLikeNone(split_multichar_vars) ? 0xFFFFFF : split_multichar_vars ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Parses infix text inside this context.
     *
     * `circuit` enables `||` as the parallel operator; `implicitMul` enables
     * `2x` / `(x+1)(x-1)` juxtaposition.
     * @param {string} text
     * @param {boolean | null} [circuit]
     * @param {boolean | null} [implicit_mul]
     * @returns {ZymExpr}
     */
    parse(text, circuit, implicit_mul) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_parse(this.__wbg_ptr, ptr0, len0, isLikeNone(circuit) ? 0xFFFFFF : circuit ? 1 : 0, isLikeNone(implicit_mul) ? 0xFFFFFF : implicit_mul ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Interns the exact rational `num / den`.
     * @param {any} num
     * @param {any} den
     * @returns {ZymExpr}
     */
    rational(num, den) {
        const ret = wasm.zymcontext_rational(this.__wbg_ptr, num, den);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Error-bounded simplification after generation.
     *
     * Returns `{ expr, report }`; `extraCorners` is optional.
     * @param {ZymExpr} expr
     * @param {ZymExpr} freq_var
     * @param {Array<any>} params
     * @param {Float64Array} nominal
     * @param {Float64Array} omegas
     * @param {number | null | undefined} max_mag_err_db
     * @param {number | null | undefined} max_phase_err_deg
     * @param {any} extra_corners
     * @param {boolean | null} [fold_parallel]
     * @param {boolean | null} [cancel_common]
     * @returns {any}
     */
    sagSimplify(expr, freq_var, params, nominal, omegas, max_mag_err_db, max_phase_err_deg, extra_corners, fold_parallel, cancel_common) {
        _assertClass(expr, ZymExpr);
        _assertClass(freq_var, ZymExpr);
        const ret = wasm.zymcontext_sagSimplify(this.__wbg_ptr, expr.__wbg_ptr, freq_var.__wbg_ptr, params, nominal, omegas, !isLikeNone(max_mag_err_db), isLikeNone(max_mag_err_db) ? 0 : max_mag_err_db, !isLikeNone(max_phase_err_deg), isLikeNone(max_phase_err_deg) ? 0 : max_phase_err_deg, extra_corners, isLikeNone(fold_parallel) ? 0xFFFFFF : fold_parallel ? 1 : 0, isLikeNone(cancel_common) ? 0xFFFFFF : cancel_common ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Batch-simplifies context-local raw ids, returning raw ids.
     *
     * This is the zero-wrapper fast path for large batches: no `ZymExpr`
     * object is created per input or output. Every id is bounds-checked in
     * Rust first; ids are only meaningful in the context that produced them.
     * @param {Uint32Array | number[]} ids
     * @returns {Uint32Array}
     */
    simplifyExprIds(ids) {
        const ptr0 = passArray32ToWasm0(ids, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_simplifyExprIds(this.__wbg_ptr, ptr0, len0);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v2 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * DM-decomposed parametric solve with non-degeneracy conditions.
     *
     * Returns one `[assignments, nonDegeneracy]` pair per branch, where
     * `assignments` is an array of `[variable, value]` expression pairs.
     * Available in the `circuit-lite` bundle: it never touches
     * `zym-groebner` or `zym-calculus`.
     * @param {Array<any>} eqs
     * @param {Array<any>} vars
     * @returns {any}
     */
    solveParametricGuarded(eqs, vars) {
        const ret = wasm.zymcontext_solveParametricGuarded(this.__wbg_ptr, eqs, vars);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Solves a parametric (possibly nonlinear) system by triangular
     * elimination.
     *
     * Returns one array of `[variable, value]` expression pairs per branch.
     * Available in the `circuit-lite` bundle: it never touches `zym-groebner`
     * or `zym-calculus`.
     * @param {Array<any>} eqs
     * @param {Array<any>} vars
     * @returns {any}
     */
    solveParametric(eqs, vars) {
        const ret = wasm.zymcontext_solveParametric(this.__wbg_ptr, eqs, vars);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Lightweight accounting used by the zero-leak audits.
     * @returns {any}
     */
    stats() {
        const ret = wasm.zymcontext_stats(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Registers one symbol.
     * @param {string} name
     * @returns {ZymExpr}
     */
    symbol(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_symbol(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `ctx.symbols("x y")` → `[x, y]` (always an array in JavaScript).
     * @param {string} names
     * @returns {ZymExpr[]}
     */
    symbols(names) {
        const ptr0 = passStringToWasm0(names, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcontext_symbols(this.__wbg_ptr, ptr0, len0);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v2 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v2;
    }
    /**
     * Diagnostics string, e.g. `<ZymContext #3>`.
     * @returns {string}
     */
    toString() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymcontext_toString(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) ZymContext.prototype[Symbol.dispose] = ZymContext.prototype.free;

/**
 * A compiled O(1) coupled DC→AC total-derivative adjoint plan.
 */
export class ZymCoupledDcAcAdjointPlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymCoupledDcAcAdjointPlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymCoupledDcAcAdjointPlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymCoupledDcAcAdjointPlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymcoupleddcacadjointplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get numNodes() {
        const ret = wasm.zymcoupleddcacadjointplan_numNodes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymcoupleddcacadjointplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numProbes() {
        const ret = wasm.zymcoupleddcacadjointplan_numProbes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymcoupleddcacadjointplan_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * Fused Bode loss + VJP: returns `{ losses, dc, acRe, acIm, paramGrads }`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} omegas
     * @param {string} kind
     * @param {Float64Array} targets_re
     * @param {Float64Array | null | undefined} targets_im
     * @param {Float64Array | null | undefined} weights
     * @param {number} gmin
     * @returns {object}
     */
    solveBodeMseVjp(corners, n_corners, omegas, kind, targets_re, targets_im, weights, gmin) {
        const val2 = +n_corners;
        const val3 = +gmin;
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymcoupleddcacadjointplan_solveBodeMseVjp(this.__wbg_ptr, corners, val2, omegas, ptr0, len0, targets_re, isLikeNone(targets_im) ? 0 : addToExternrefTable0(targets_im), isLikeNone(weights) ? 0 : addToExternrefTable0(weights), val3);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Full total Jacobian: returns `{ dc, acRe, acIm, sensRe, sensIm, magSens }`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} omegas
     * @param {boolean} magnitude
     * @param {number} gmin
     * @returns {object}
     */
    solveSensitivities(corners, n_corners, omegas, magnitude, gmin) {
        const ret = wasm.zymcoupleddcacadjointplan_solveSensitivities(this.__wbg_ptr, corners, n_corners, omegas, magnitude, gmin);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Coupled VJP: returns `{ dc, acRe, acIm, paramGrads }`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} omegas
     * @param {Float64Array} ac_cotangents_re
     * @param {Float64Array} ac_cotangents_im
     * @param {Float64Array | null | undefined} dc_cotangents
     * @param {number} gmin
     * @returns {object}
     */
    solveVjp(corners, n_corners, omegas, ac_cotangents_re, ac_cotangents_im, dc_cotangents, gmin) {
        const val1 = +n_corners;
        const val2 = +gmin;
        const ret = wasm.zymcoupleddcacadjointplan_solveVjp(this.__wbg_ptr, corners, val1, omegas, ac_cotangents_re, ac_cotangents_im, isLikeNone(dc_cotangents) ? 0 : addToExternrefTable0(dc_cotangents), val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymCoupledDcAcAdjointPlan.prototype[Symbol.dispose] = ZymCoupledDcAcAdjointPlan.prototype.free;

/**
 * A symbolic expression bound to its [`crate::ZymContext`].
 */
export class ZymExpr {
    static __wrap(ptr) {
        const obj = Object.create(ZymExpr.prototype);
        obj.__wbg_ptr = ptr;
        ZymExprFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymExprFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymexpr_free(ptr, 0);
    }
    /**
     * `self + other`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    add(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_add(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Partial fractions in `var`.
     * @param {ZymExpr} _var
     * @returns {ZymExpr}
     */
    apart(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_apart(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Flattened `[numerator, denominator]` with exact cancellation.
     * @returns {ZymExpr[]}
     */
    asNumerDenomFlat() {
        const ret = wasm.zymexpr_asNumerDenomFlat(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Exact `[numerator, denominator]` decimal strings for rationals.
     * @returns {string[] | undefined}
     */
    asRational() {
        const ret = wasm.zymexpr_asRational(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v1;
        if (ret[0] !== 0) {
            v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        }
        return v1;
    }
    /**
     * Splits into `[real, imaginary]` parts.
     * @returns {ZymExpr[]}
     */
    asRealImag() {
        const ret = wasm.zymexpr_asRealImag(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Exact cancellation that bypasses the guards.
     * @returns {ZymExpr}
     */
    cancelExact() {
        const ret = wasm.zymexpr_cancelExact(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `cancel()` plus the observable guard status.
     * @returns {ZymCancelResult}
     */
    cancelWithStatus() {
        const ret = wasm.zymexpr_cancelWithStatus(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymCancelResult.__wrap(ret[0]);
    }
    /**
     * Cancel common factors in a rational expression.
     * @returns {ZymExpr}
     */
    cancel() {
        const ret = wasm.zymexpr_cancel(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Group terms by powers of `var`.
     * @param {ZymExpr} _var
     * @returns {ZymExpr}
     */
    collect(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_collect(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Symbolic complex conjugate.
     * @returns {ZymExpr}
     */
    conjugate() {
        const ret = wasm.zymexpr_conjugate(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * The context that owns this expression.
     * @returns {ZymContext}
     */
    get context() {
        const ret = wasm.zymexpr_context(this.__wbg_ptr);
        return ZymContext.__wrap(ret);
    }
    /**
     * `order`-th derivative with respect to `var` (default 1).
     * @param {ZymExpr} _var
     * @param {number | null} [order]
     * @returns {ZymExpr}
     */
    diff(_var, order) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_diff(this.__wbg_ptr, _var.__wbg_ptr, isLikeNone(order) ? Number.MAX_SAFE_INTEGER : (order) >>> 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `self / other`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    div(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_div(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Canonical structural equality (same context, same hash-consed id).
     * @param {ZymExpr} other
     * @returns {boolean}
     */
    equals(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_equals(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Arbitrary-precision evaluation at `dps` decimal digits.
     * @param {number} dps
     * @param {boolean | null} [chop]
     * @returns {ZymExpr}
     */
    evalfMp(dps, chop) {
        const ret = wasm.zymexpr_evalfMp(this.__wbg_ptr, dps, isLikeNone(chop) ? 0xFFFFFF : chop ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Expand logarithms of products/quotients.
     * @param {boolean | null} [force]
     * @returns {ZymExpr}
     */
    expandLog(force) {
        const ret = wasm.zymexpr_expandLog(this.__wbg_ptr, isLikeNone(force) ? 0xFFFFFF : force ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Expands `Parallel` into the rational `N / D` form.
     * @param {boolean | null} [cancel]
     * @returns {ZymExpr}
     */
    expandParallel(cancel) {
        const ret = wasm.zymexpr_expandParallel(this.__wbg_ptr, isLikeNone(cancel) ? 0xFFFFFF : cancel ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Expand trigonometric angle sums and small integer multiples.
     * @returns {ZymExpr}
     */
    expandTrig() {
        const ret = wasm.zymexpr_expandTrig(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Distribute products over sums.
     * @returns {ZymExpr}
     */
    expand() {
        const ret = wasm.zymexpr_expand(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Exact irreducible factorization `(unit, factors)`.
     * @returns {ZymFactor[]}
     */
    factorList() {
        const ret = wasm.zymexpr_factorList(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Factor a polynomial expression.
     * @returns {ZymExpr}
     */
    factor() {
        const ret = wasm.zymexpr_factor(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Folds nested `parallel(a, b || c)` into one native `Parallel` node.
     * @returns {ZymExpr}
     */
    foldParallel() {
        const ret = wasm.zymexpr_foldParallel(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Symbols occurring in this expression.
     * @returns {ZymExpr[]}
     */
    freeSymbols() {
        const ret = wasm.zymexpr_freeSymbols(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Fu's trigonometric simplifier.
     * @returns {ZymExpr}
     */
    fu() {
        const ret = wasm.zymexpr_fu(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Content hash of the root node, as a JavaScript `BigInt`.
     * @returns {bigint}
     */
    hash64() {
        const ret = wasm.zymexpr_hash64(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Symbolic imaginary part.
     * @returns {ZymExpr}
     */
    im() {
        const ret = wasm.zymexpr_im(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Antiderivative, or the definite integral when both bounds are given.
     * @param {ZymExpr} _var
     * @param {any} lo
     * @param {any} hi
     * @returns {ZymExpr}
     */
    integrate(_var, lo, hi) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_integrate(this.__wbg_ptr, _var.__wbg_ptr, lo, hi);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `true` when structurally zero or zero after `ratNormal()`.
     * @returns {boolean}
     */
    isZeroSymbolic() {
        const ret = wasm.zymexpr_isZeroSymbolic(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * One-sided (`"+"` / `"-"`) or two-sided (`"+-"`, default) limit.
     * @param {ZymExpr} _var
     * @param {any} x0
     * @param {string | null} [dir]
     * @returns {ZymExpr}
     */
    limit(_var, x0, dir) {
        _assertClass(_var, ZymExpr);
        var ptr0 = isLikeNone(dir) ? 0 : passStringToWasm0(dir, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymexpr_limit(this.__wbg_ptr, _var.__wbg_ptr, x0, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Combine logarithms.
     * @param {boolean | null} [force]
     * @returns {ZymExpr}
     */
    logcombine(force) {
        const ret = wasm.zymexpr_logcombine(this.__wbg_ptr, isLikeNone(force) ? 0xFFFFFF : force ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `self * other`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    mul(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_mul(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `-self`.
     * @returns {ZymExpr}
     */
    neg() {
        const ret = wasm.zymexpr_neg(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Snap floating-point leaves to nearby exact values.
     * @param {number | null} [tol]
     * @returns {ZymExpr}
     */
    nsimplify(tol) {
        const ret = wasm.zymexpr_nsimplify(this.__wbg_ptr, !isLikeNone(tol), isLikeNone(tol) ? 0 : tol);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `self || other`: `1 / (1/self + 1/other)`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    parallel(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_parallel(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Descending polynomial coefficients in `var`.
     * @param {ZymExpr} _var
     * @returns {ZymExpr[]}
     */
    polyCoeffs(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_polyCoeffs(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * `self ** other`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    pow(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_pow(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Denest nested powers.
     * @param {boolean | null} [force]
     * @returns {ZymExpr}
     */
    powdenest(force) {
        const ret = wasm.zymexpr_powdenest(this.__wbg_ptr, isLikeNone(force) ? 0xFFFFFF : force ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Combine powers with the same base.
     * @param {boolean | null} [force]
     * @returns {ZymExpr}
     */
    powsimp(force) {
        const ret = wasm.zymexpr_powsimp(this.__wbg_ptr, isLikeNone(force) ? 0xFFFFFF : force ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Rationalise denominators with radicals.
     * @returns {ZymExpr}
     */
    radsimp() {
        const ret = wasm.zymexpr_radsimp(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Idempotent rational normal form.
     * @returns {ZymExpr}
     */
    ratNormal() {
        const ret = wasm.zymexpr_ratNormal(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * The context-local numeric id behind this handle.
     *
     * Pair with [`crate::ZymContext::from_raw_id`] and
     * [`crate::ZymContext::simplify_expr_ids`] to process large batches
     * without allocating one JS wrapper per expression. Ids are only valid
     * for the context that produced them.
     * @returns {number}
     */
    rawId() {
        const ret = wasm.zymexpr_rawId(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Symbolic real part.
     * @returns {ZymExpr}
     */
    re() {
        const ret = wasm.zymexpr_re(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Refine using the context's assumptions.
     * @returns {ZymExpr}
     */
    refine() {
        const ret = wasm.zymexpr_refine(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Numerically evaluates a `RootOf` node.
     * @param {number} dps
     * @returns {ZymExpr}
     */
    rootApprox(dps) {
        const ret = wasm.zymexpr_rootApprox(this.__wbg_ptr, dps);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `[poly, var, index]` for a `RootOf` node.
     * @returns {ZymRootOfParts | undefined}
     */
    rootOfParts() {
        const ret = wasm.zymexpr_rootOfParts(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] === 0 ? undefined : ZymRootOfParts.__wrap(ret[0]);
    }
    /**
     * Builds `RootOf(poly, var, index)`.
     * @param {ZymExpr} poly
     * @param {ZymExpr} _var
     * @param {number} index
     * @returns {ZymExpr}
     */
    static rootOf(poly, _var, index) {
        _assertClass(poly, ZymExpr);
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_rootOf(poly.__wbg_ptr, _var.__wbg_ptr, index);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * All roots in `var`, aggregated with multiplicity.
     * @param {ZymExpr} _var
     * @returns {ZymFactor[]}
     */
    rootsWithMultiplicity(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_rootsWithMultiplicity(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Expansion through `(var - point)^degree`, without `O(...)`.
     * @param {ZymExpr} _var
     * @param {any} x0
     * @param {number | null} [degree]
     * @returns {ZymExpr}
     */
    seriesTerms(_var, x0, degree) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_seriesTerms(this.__wbg_ptr, _var.__wbg_ptr, x0, isLikeNone(degree) ? Number.MAX_SAFE_INTEGER : (degree) >>> 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Taylor expansion around `x0` (default `0`) up to `order` (default 6).
     * @param {ZymExpr} _var
     * @param {any} x0
     * @param {number | null} [order]
     * @returns {ZymExpr}
     */
    series(_var, x0, order) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_series(this.__wbg_ptr, _var.__wbg_ptr, x0, isLikeNone(order) ? Number.MAX_SAFE_INTEGER : (order) >>> 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Stage-1 monotonic normalisation (`zym_rules::simplify_fast`).
     * @returns {ZymExpr}
     */
    simplifyFast() {
        const ret = wasm.zymexpr_simplifyFast(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Full simplifier (`zym_rules::simplify`).
     * @returns {ZymExpr}
     */
    simplify() {
        const ret = wasm.zymexpr_simplify(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Solutions of `self = 0` for `var`.
     * @param {ZymExpr} _var
     * @returns {ZymExpr[]}
     */
    solve(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_solve(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Denest nested square roots.
     * @returns {ZymExpr}
     */
    sqrtdenest() {
        const ret = wasm.zymexpr_sqrtdenest(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * `self - other`.
     * @param {ZymExpr} other
     * @returns {ZymExpr}
     */
    sub(other) {
        _assertClass(other, ZymExpr);
        const ret = wasm.zymexpr_sub(this.__wbg_ptr, other.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Simultaneous substitution: `subs([x, y], [1, z])`.
     * @param {Array<any>} vars
     * @param {Array<any>} vals
     * @returns {ZymExpr}
     */
    subs(vars, vals) {
        const ret = wasm.zymexpr_subs(this.__wbg_ptr, vars, vals);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Closed form of `sum(self, var = lo..hi)`.
     * @param {ZymExpr} _var
     * @param {any} lo
     * @param {any} hi
     * @returns {ZymExpr}
     */
    summation(_var, lo, hi) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymexpr_summation(this.__wbg_ptr, _var.__wbg_ptr, lo, hi);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Compact infix text (no cosmetic spaces around `+`, `-`, `,`).
     * @returns {string}
     */
    toInfixCompact() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymexpr_toInfixCompact(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Infix text; `circuit` prints `ExtKind::Parallel` as `a || b`.
     * @param {boolean | null} [circuit]
     * @param {boolean | null} [canonical]
     * @returns {string}
     */
    toInfix(circuit, canonical) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymexpr_toInfix(this.__wbg_ptr, isLikeNone(circuit) ? 0xFFFFFF : circuit ? 1 : 0, isLikeNone(canonical) ? 0xFFFFFF : canonical ? 1 : 0);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * LaTeX text (always `\parallel` for parallel nodes).
     * @param {boolean | null} [canonical]
     * @returns {string}
     */
    toLatex(canonical) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymexpr_toLatex(this.__wbg_ptr, isLikeNone(canonical) ? 0xFFFFFF : canonical ? 1 : 0);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Infix text (same as `toInfix(false, false)`).
     * @returns {string}
     */
    toString() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymexpr_toString(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Combine a sum of fractions over a common denominator.
     * @returns {ZymExpr}
     */
    together() {
        const ret = wasm.zymexpr_together(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Trigonometric simplification.
     * @returns {ZymExpr}
     */
    trigsimp() {
        const ret = wasm.zymexpr_trigsimp(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Exact structural replacement (`Basic.xreplace`) of `from` by `to`.
     * @param {ZymExpr} from
     * @param {ZymExpr} to
     * @returns {ZymExpr}
     */
    xreplace(from, to) {
        _assertClass(from, ZymExpr);
        _assertClass(to, ZymExpr);
        const ret = wasm.zymexpr_xreplace(this.__wbg_ptr, from.__wbg_ptr, to.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
}
if (Symbol.dispose) ZymExpr.prototype[Symbol.dispose] = ZymExpr.prototype.free;

/**
 * One `(factor/root, multiplicity)` pair.
 */
export class ZymFactor {
    static __wrap(ptr) {
        const obj = Object.create(ZymFactor.prototype);
        obj.__wbg_ptr = ptr;
        ZymFactorFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymFactorFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymfactor_free(ptr, 0);
    }
    /**
     * @returns {ZymExpr}
     */
    get factor() {
        const ret = wasm.zymfactor_factor(this.__wbg_ptr);
        return ZymExpr.__wrap(ret);
    }
    /**
     * @returns {number}
     */
    get multiplicity() {
        const ret = wasm.zymfactor_multiplicity(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymFactor.prototype[Symbol.dispose] = ZymFactor.prototype.free;

/**
 * The `Zym` + Rust-canonical-name (`HarmonicBalancePlan`) spelling of
 * [`ZymHbPlan`].
 */
export class ZymHarmonicBalancePlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymHarmonicBalancePlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymHarmonicBalancePlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymHarmonicBalancePlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymharmonicbalanceplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get fill() {
        const ret = wasm.zymharmonicbalanceplan_fill(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get fundamental() {
        const ret = wasm.zymharmonicbalanceplan_fundamental(this.__wbg_ptr);
        return ret;
    }
    /**
     * Harmonic magnitude in dBm across `rLoad` ohms (default 50).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {number} harmonic
     * @param {number | null} [r_load]
     * @returns {number}
     */
    harmonicDbm(spectrum, probe, harmonic, r_load) {
        const ret = wasm.zymharmonicbalanceplan_harmonicDbm(this.__wbg_ptr, spectrum, probe, harmonic, !isLikeNone(r_load), isLikeNone(r_load) ? 0 : r_load);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * Magnitude and phase (radians) of `harmonic` of MNA unknown `probe`:
     * `[magnitude, phase]`.
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {number} harmonic
     * @returns {Array<any>}
     */
    harmonicMagPhase(spectrum, probe, harmonic) {
        const ret = wasm.zymharmonicbalanceplan_harmonicMagPhase(this.__wbg_ptr, spectrum, probe, harmonic);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @returns {boolean}
     */
    get isMatrixFree() {
        const ret = wasm.zymharmonicbalanceplan_isMatrixFree(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    get lanes() {
        const ret = wasm.zymharmonicbalanceplan_lanes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * `"direct_sparse"` or `"gmres"` (`"auto"` resolves at compile time).
     * @returns {string}
     */
    get linearSolver() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymharmonicbalanceplan_linearSolver(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get numCharges() {
        const ret = wasm.zymharmonicbalanceplan_numCharges(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numDevices() {
        const ret = wasm.zymharmonicbalanceplan_numDevices(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numHarmonics() {
        const ret = wasm.zymharmonicbalanceplan_numHarmonics(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymharmonicbalanceplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numSamples() {
        const ret = wasm.zymharmonicbalanceplan_numSamples(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numWaveforms() {
        const ret = wasm.zymharmonicbalanceplan_numWaveforms(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymharmonicbalanceplan_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * Reconstructs one period of `probe` into `out` (`numSamples` values).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {Float64Array} out
     */
    reconstructWaveformInto(spectrum, probe, out) {
        const ret = wasm.zymharmonicbalanceplan_reconstructWaveformInto(this.__wbg_ptr, spectrum, probe, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Reconstructs one period of `probe` (`numSamples` values).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @returns {Float64Array}
     */
    reconstructWaveform(spectrum, probe) {
        const ret = wasm.zymharmonicbalanceplan_reconstructWaveform(this.__wbg_ptr, spectrum, probe);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `||R(X; p)||_inf` of one spectrum.
     * @param {Float64Array} spectrum
     * @param {Float64Array} params
     * @returns {number}
     */
    residualInfNorm(spectrum, params) {
        const ret = wasm.zymharmonicbalanceplan_residualInfNorm(this.__wbg_ptr, spectrum, params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * Writes the Harmonic Balance residual `R(X; p)` of one spectrum into
     * `out` (`solutionLen` values).
     * @param {Float64Array} spectrum
     * @param {Float64Array} params
     * @param {Float64Array} out
     */
    residualInto(spectrum, params, out) {
        const ret = wasm.zymharmonicbalanceplan_residualInto(this.__wbg_ptr, spectrum, params, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Writes the `numSamples` sample times of one period into `out`.
     * @param {Float64Array} out
     */
    sampleTimesInto(out) {
        const ret = wasm.zymharmonicbalanceplan_sampleTimesInto(this.__wbg_ptr, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Sample times `m / (M f0)` of one period.
     * @returns {Float64Array}
     */
    sampleTimes() {
        const ret = wasm.zymharmonicbalanceplan_sampleTimes(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get slots() {
        const ret = wasm.zymharmonicbalanceplan_slots(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Values per corner in a solution, `N * K`.
     * @returns {number}
     */
    get solutionLen() {
        const ret = wasm.zymharmonicbalanceplan_solutionLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Zero-copy batch solve: `corners` (`nCorners * numParams`) and `out`
     * (`nCorners * solutionLen`) are caller-owned `Float64Array`s. Returns
     * `[converged, failed, fallbackCases, blocks, iterations, residuals,
     * convergedMask, maxResidual, avgIterations]`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveBatchInto(corners, n_corners, out) {
        const ret = wasm.zymharmonicbalanceplan_solveBatchInto(this.__wbg_ptr, corners, n_corners, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact full probe Jacobian `dX_probe / dp` into caller-owned arrays
     * (zero copy). `outProbes` is `nCorners * probes.length * spectrumLen`;
     * `outSensitivities` is `[corner][probe * spectrumLen][param]`. The
     * corner count is inferred from `outProbes.length`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} out_probes
     * @param {Float64Array} out_sensitivities
     * @returns {Array<any>}
     */
    solveBatchSensitivitiesInto(corners, probes, out_probes, out_sensitivities) {
        const ret = wasm.zymharmonicbalanceplan_solveBatchSensitivitiesInto(this.__wbg_ptr, corners, probes, out_probes, out_sensitivities);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating full probe Jacobian. Returns
     * `[probes, sensitivities, converged, failed]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @returns {Array<any>}
     */
    solveBatchSensitivities(corners, probes) {
        const ret = wasm.zymharmonicbalanceplan_solveBatchSensitivities(this.__wbg_ptr, corners, probes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact frequency-domain adjoint VJP into caller-owned arrays (zero
     * copy). `probes` lists MNA unknowns, `dLoss` is
     * `nCorners * (probes.length * spectrumLen)` cotangents in the packed
     * `[c0, c1, s1, ..., cH, sH]` order; `outProbes` receives the probe
     * spectra and `outParamGrads` the gradients
     * (`nCorners * numParams`). The corner count is inferred from
     * `corners`. Returns the status array (per-corner arrays empty; a corner
     * that did not converge gets NaN rows).
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} d_loss
     * @param {Float64Array} out_probes
     * @param {Float64Array} out_param_grads
     * @returns {Array<any>}
     */
    solveBatchVjpInto(corners, probes, d_loss, out_probes, out_param_grads) {
        const ret = wasm.zymharmonicbalanceplan_solveBatchVjpInto(this.__wbg_ptr, corners, probes, d_loss, out_probes, out_param_grads);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating adjoint VJP. Returns
     * `[probes, paramGrads, converged, failed]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} d_loss
     * @returns {Array<any>}
     */
    solveBatchVjp(corners, probes, d_loss) {
        const ret = wasm.zymharmonicbalanceplan_solveBatchVjp(this.__wbg_ptr, corners, probes, d_loss);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating batch solve. Returns
     * `[solutions, converged, failed, fallbackCases, blocks, iterations,
     * residuals, convergedMask, maxResidual, avgIterations]`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @returns {Array<any>}
     */
    solveBatch(corners, n_corners) {
        const ret = wasm.zymharmonicbalanceplan_solveBatch(this.__wbg_ptr, corners, n_corners);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Zero-copy single solve into `out` (`solutionLen` values). Returns the
     * status array of [`ZymHarmonicBalancePlan::solve_batch_into`].
     * @param {Float64Array} params
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveSingleInto(params, out) {
        const ret = wasm.zymharmonicbalanceplan_solveSingleInto(this.__wbg_ptr, params, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Solves one periodic steady state and returns its dense spectrum
     * (`solutionLen` values).
     * @param {Float64Array} params
     * @returns {Float64Array}
     */
    solveSingle(params) {
        const ret = wasm.zymharmonicbalanceplan_solveSingle(this.__wbg_ptr, params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Warm-started 1-D RF sweep into a caller-owned `out`
     * (`sweepValues.length * solutionLen`). Returns the status array of
     * [`ZymHarmonicBalancePlan::solve_batch_into`].
     * @param {number} param_index
     * @param {Float64Array} sweep_values
     * @param {Float64Array} base_params
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveSweepInto(param_index, sweep_values, base_params, out) {
        const ret = wasm.zymharmonicbalanceplan_solveSweepInto(this.__wbg_ptr, param_index, sweep_values, base_params, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating warm-started RF sweep. Returns
     * `[solutions, ...status]`.
     * @param {number} param_index
     * @param {Float64Array} sweep_values
     * @param {Float64Array} base_params
     * @returns {Array<any>}
     */
    solveSweep(param_index, sweep_values, base_params) {
        const ret = wasm.zymharmonicbalanceplan_solveSweep(this.__wbg_ptr, param_index, sweep_values, base_params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Real coefficients per unknown, `K = 2H + 1`.
     * @returns {number}
     */
    get spectrumLen() {
        const ret = wasm.zymharmonicbalanceplan_spectrumLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Total harmonic distortion of MNA unknown `probe` (NaN without a
     * fundamental).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @returns {number}
     */
    thd(spectrum, probe) {
        const ret = wasm.zymharmonicbalanceplan_thd(this.__wbg_ptr, spectrum, probe);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * @returns {number}
     */
    get timeStep() {
        const ret = wasm.zymharmonicbalanceplan_timeStep(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get unknowns() {
        const ret = wasm.zymharmonicbalanceplan_unknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymHarmonicBalancePlan.prototype[Symbol.dispose] = ZymHarmonicBalancePlan.prototype.free;

/**
 * A compiled Harmonic Balance (periodic steady state) plan.
 *
 * Batch C9's canonical Wasm name. `ZymHarmonicBalancePlan` is the same class
 * under the `Zym` + Rust-canonical-name spelling the rest of the surface
 * follows; both share one generated API (see `hb_plan_api!`).
 */
export class ZymHbPlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymHbPlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymHbPlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymHbPlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymhbplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get fill() {
        const ret = wasm.zymhbplan_fill(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get fundamental() {
        const ret = wasm.zymhbplan_fundamental(this.__wbg_ptr);
        return ret;
    }
    /**
     * Harmonic magnitude in dBm across `rLoad` ohms (default 50).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {number} harmonic
     * @param {number | null} [r_load]
     * @returns {number}
     */
    harmonicDbm(spectrum, probe, harmonic, r_load) {
        const ret = wasm.zymhbplan_harmonicDbm(this.__wbg_ptr, spectrum, probe, harmonic, !isLikeNone(r_load), isLikeNone(r_load) ? 0 : r_load);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * Magnitude and phase (radians) of `harmonic` of MNA unknown `probe`:
     * `[magnitude, phase]`.
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {number} harmonic
     * @returns {Array<any>}
     */
    harmonicMagPhase(spectrum, probe, harmonic) {
        const ret = wasm.zymhbplan_harmonicMagPhase(this.__wbg_ptr, spectrum, probe, harmonic);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @returns {boolean}
     */
    get isMatrixFree() {
        const ret = wasm.zymhbplan_isMatrixFree(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    get lanes() {
        const ret = wasm.zymhbplan_lanes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * `"direct_sparse"` or `"gmres"` (`"auto"` resolves at compile time).
     * @returns {string}
     */
    get linearSolver() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymhbplan_linearSolver(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get numCharges() {
        const ret = wasm.zymhbplan_numCharges(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numDevices() {
        const ret = wasm.zymhbplan_numDevices(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numHarmonics() {
        const ret = wasm.zymhbplan_numHarmonics(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymhbplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numSamples() {
        const ret = wasm.zymhbplan_numSamples(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numWaveforms() {
        const ret = wasm.zymhbplan_numWaveforms(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymhbplan_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * Reconstructs one period of `probe` into `out` (`numSamples` values).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @param {Float64Array} out
     */
    reconstructWaveformInto(spectrum, probe, out) {
        const ret = wasm.zymhbplan_reconstructWaveformInto(this.__wbg_ptr, spectrum, probe, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Reconstructs one period of `probe` (`numSamples` values).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @returns {Float64Array}
     */
    reconstructWaveform(spectrum, probe) {
        const ret = wasm.zymhbplan_reconstructWaveform(this.__wbg_ptr, spectrum, probe);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `||R(X; p)||_inf` of one spectrum.
     * @param {Float64Array} spectrum
     * @param {Float64Array} params
     * @returns {number}
     */
    residualInfNorm(spectrum, params) {
        const ret = wasm.zymhbplan_residualInfNorm(this.__wbg_ptr, spectrum, params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * Writes the Harmonic Balance residual `R(X; p)` of one spectrum into
     * `out` (`solutionLen` values).
     * @param {Float64Array} spectrum
     * @param {Float64Array} params
     * @param {Float64Array} out
     */
    residualInto(spectrum, params, out) {
        const ret = wasm.zymhbplan_residualInto(this.__wbg_ptr, spectrum, params, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Writes the `numSamples` sample times of one period into `out`.
     * @param {Float64Array} out
     */
    sampleTimesInto(out) {
        const ret = wasm.zymhbplan_sampleTimesInto(this.__wbg_ptr, out);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Sample times `m / (M f0)` of one period.
     * @returns {Float64Array}
     */
    sampleTimes() {
        const ret = wasm.zymhbplan_sampleTimes(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get slots() {
        const ret = wasm.zymhbplan_slots(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Values per corner in a solution, `N * K`.
     * @returns {number}
     */
    get solutionLen() {
        const ret = wasm.zymhbplan_solutionLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Zero-copy batch solve: `corners` (`nCorners * numParams`) and `out`
     * (`nCorners * solutionLen`) are caller-owned `Float64Array`s. Returns
     * `[converged, failed, fallbackCases, blocks, iterations, residuals,
     * convergedMask, maxResidual, avgIterations]`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveBatchInto(corners, n_corners, out) {
        const ret = wasm.zymhbplan_solveBatchInto(this.__wbg_ptr, corners, n_corners, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact full probe Jacobian `dX_probe / dp` into caller-owned arrays
     * (zero copy). `outProbes` is `nCorners * probes.length * spectrumLen`;
     * `outSensitivities` is `[corner][probe * spectrumLen][param]`. The
     * corner count is inferred from `outProbes.length`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} out_probes
     * @param {Float64Array} out_sensitivities
     * @returns {Array<any>}
     */
    solveBatchSensitivitiesInto(corners, probes, out_probes, out_sensitivities) {
        const ret = wasm.zymhbplan_solveBatchSensitivitiesInto(this.__wbg_ptr, corners, probes, out_probes, out_sensitivities);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating full probe Jacobian. Returns
     * `[probes, sensitivities, converged, failed]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @returns {Array<any>}
     */
    solveBatchSensitivities(corners, probes) {
        const ret = wasm.zymhbplan_solveBatchSensitivities(this.__wbg_ptr, corners, probes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact frequency-domain adjoint VJP into caller-owned arrays (zero
     * copy). `probes` lists MNA unknowns, `dLoss` is
     * `nCorners * (probes.length * spectrumLen)` cotangents in the packed
     * `[c0, c1, s1, ..., cH, sH]` order; `outProbes` receives the probe
     * spectra and `outParamGrads` the gradients
     * (`nCorners * numParams`). The corner count is inferred from
     * `corners`. Returns the status array (per-corner arrays empty; a corner
     * that did not converge gets NaN rows).
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} d_loss
     * @param {Float64Array} out_probes
     * @param {Float64Array} out_param_grads
     * @returns {Array<any>}
     */
    solveBatchVjpInto(corners, probes, d_loss, out_probes, out_param_grads) {
        const ret = wasm.zymhbplan_solveBatchVjpInto(this.__wbg_ptr, corners, probes, d_loss, out_probes, out_param_grads);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating adjoint VJP. Returns
     * `[probes, paramGrads, converged, failed]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probes
     * @param {Float64Array} d_loss
     * @returns {Array<any>}
     */
    solveBatchVjp(corners, probes, d_loss) {
        const ret = wasm.zymhbplan_solveBatchVjp(this.__wbg_ptr, corners, probes, d_loss);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating batch solve. Returns
     * `[solutions, converged, failed, fallbackCases, blocks, iterations,
     * residuals, convergedMask, maxResidual, avgIterations]`.
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @returns {Array<any>}
     */
    solveBatch(corners, n_corners) {
        const ret = wasm.zymhbplan_solveBatch(this.__wbg_ptr, corners, n_corners);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Zero-copy single solve into `out` (`solutionLen` values). Returns the
     * status array of [`ZymHarmonicBalancePlan::solve_batch_into`].
     * @param {Float64Array} params
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveSingleInto(params, out) {
        const ret = wasm.zymhbplan_solveSingleInto(this.__wbg_ptr, params, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Solves one periodic steady state and returns its dense spectrum
     * (`solutionLen` values).
     * @param {Float64Array} params
     * @returns {Float64Array}
     */
    solveSingle(params) {
        const ret = wasm.zymhbplan_solveSingle(this.__wbg_ptr, params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Warm-started 1-D RF sweep into a caller-owned `out`
     * (`sweepValues.length * solutionLen`). Returns the status array of
     * [`ZymHarmonicBalancePlan::solve_batch_into`].
     * @param {number} param_index
     * @param {Float64Array} sweep_values
     * @param {Float64Array} base_params
     * @param {Float64Array} out
     * @returns {Array<any>}
     */
    solveSweepInto(param_index, sweep_values, base_params, out) {
        const ret = wasm.zymhbplan_solveSweepInto(this.__wbg_ptr, param_index, sweep_values, base_params, out);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Allocating warm-started RF sweep. Returns
     * `[solutions, ...status]`.
     * @param {number} param_index
     * @param {Float64Array} sweep_values
     * @param {Float64Array} base_params
     * @returns {Array<any>}
     */
    solveSweep(param_index, sweep_values, base_params) {
        const ret = wasm.zymhbplan_solveSweep(this.__wbg_ptr, param_index, sweep_values, base_params);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Real coefficients per unknown, `K = 2H + 1`.
     * @returns {number}
     */
    get spectrumLen() {
        const ret = wasm.zymhbplan_spectrumLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Total harmonic distortion of MNA unknown `probe` (NaN without a
     * fundamental).
     * @param {Float64Array} spectrum
     * @param {number} probe
     * @returns {number}
     */
    thd(spectrum, probe) {
        const ret = wasm.zymhbplan_thd(this.__wbg_ptr, spectrum, probe);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0];
    }
    /**
     * @returns {number}
     */
    get timeStep() {
        const ret = wasm.zymhbplan_timeStep(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get unknowns() {
        const ret = wasm.zymhbplan_unknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymHbPlan.prototype[Symbol.dispose] = ZymHbPlan.prototype.free;

/**
 * A dense matrix of arbitrary-precision integers.
 */
export class ZymIntMatrix {
    static __wrap(ptr) {
        const obj = Object.create(ZymIntMatrix.prototype);
        obj.__wbg_ptr = ptr;
        ZymIntMatrixFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymIntMatrixFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymintmatrix_free(ptr, 0);
    }
    /**
     * Number of columns.
     * @returns {number}
     */
    get cols() {
        const ret = wasm.zymintmatrix_cols(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Determinant as a decimal string, or `None` for non-square matrices
     * .
     * @returns {string | undefined}
     */
    detText() {
        const ret = wasm.zymintmatrix_detText(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Determinant, or `null` for non-square matrices.
     * @returns {any}
     */
    det() {
        const ret = wasm.zymintmatrix_det(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Element at `(row, col)` as a decimal string.
     * @param {number} row
     * @param {number} col
     * @returns {string}
     */
    getText(row, col) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymintmatrix_getText(this.__wbg_ptr, row, col);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Element at `(row, col)` as a `BigInt`.
     * @param {number} row
     * @param {number} col
     * @returns {bigint}
     */
    get(row, col) {
        const ret = wasm.zymintmatrix_get(this.__wbg_ptr, row, col);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Hermite normal form plus the unimodular transform.
     * @returns {ZymIntMatrix[]}
     */
    hnfParts() {
        const ret = wasm.zymintmatrix_hnfParts(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Hermite normal form plus the unimodular transform: `[h, u]`.
     * @returns {Array<any>}
     */
    hnf() {
        const ret = wasm.zymintmatrix_hnf(this.__wbg_ptr);
        return ret;
    }
    /**
     * LLL reduction (`delta = 3/4`) of the row basis.
     * @returns {ZymIntMatrix[]}
     */
    lllParts() {
        const ret = wasm.zymintmatrix_lllParts(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * LLL reduction (`delta = 3/4`) of the row basis: `[basis, transform]`.
     * @returns {Array<any>}
     */
    lll() {
        const ret = wasm.zymintmatrix_lll(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `new ZymIntMatrix([[1, 2], [3, 4]])`; entries are numbers, BigInts or
     * decimal strings.
     * @param {Array<any>} rows
     */
    constructor(rows) {
        const ret = wasm.zymintmatrix_new(rows);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        ZymIntMatrixFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Number of rows.
     * @returns {number}
     */
    get rows() {
        const ret = wasm.zymintmatrix_rows(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * `[rows, cols]`.
     * @returns {Array<any>}
     */
    get shape() {
        const ret = wasm.zymintmatrix_shape(this.__wbg_ptr);
        return ret;
    }
    /**
     * Smith normal form plus the transforms.
     * @returns {ZymIntMatrix[]}
     */
    snfParts() {
        const ret = wasm.zymintmatrix_snfParts(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Smith normal form plus the transforms: `[s, u, v]` with `s = u * a * v`.
     * @returns {Array<any>}
     */
    snf() {
        const ret = wasm.zymintmatrix_snf(this.__wbg_ptr);
        return ret;
    }
    /**
     * Diagnostics string.
     * @returns {string}
     */
    toString() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymintmatrix_toString(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Nested JS array of the entries (each a `BigInt`).
     * @returns {Array<any>}
     */
    tolist() {
        const ret = wasm.zymintmatrix_tolist(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymIntMatrix.prototype[Symbol.dispose] = ZymIntMatrix.prototype.free;

/**
 * A dense symbolic matrix.
 */
export class ZymMatrix {
    static __wrap(ptr) {
        const obj = Object.create(ZymMatrix.prototype);
        obj.__wbg_ptr = ptr;
        ZymMatrixFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymMatrixFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymmatrix_free(ptr, 0);
    }
    /**
     * Characteristic polynomial in `var`.
     * @param {ZymExpr} _var
     * @returns {ZymExpr}
     */
    charpoly(_var) {
        _assertClass(_var, ZymExpr);
        const ret = wasm.zymmatrix_charpoly(this.__wbg_ptr, _var.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Number of columns.
     * @returns {number}
     */
    get cols() {
        const ret = wasm.zymmatrix_cols(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Determinant (square matrices).
     * @returns {ZymExpr}
     */
    det() {
        const ret = wasm.zymmatrix_det(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Element at `(row, col)`.
     * @param {number} row
     * @param {number} col
     * @returns {ZymExpr}
     */
    get(row, col) {
        const ret = wasm.zymmatrix_get(this.__wbg_ptr, row, col);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymExpr.__wrap(ret[0]);
    }
    /**
     * Matrix inverse.
     * @returns {ZymMatrix}
     */
    inv() {
        const ret = wasm.zymmatrix_inv(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymMatrix.__wrap(ret[0]);
    }
    /**
     * `new ZymMatrix([[a, b], [c, d]])`.
     *
     * Entries may be `ZymExpr`s from one context or numbers. When the first
     * entry is an expression its context owns the matrix; otherwise the
     * process-wide default context is used.
     * @param {Array<any>} rows
     */
    constructor(rows) {
        const ret = wasm.zymmatrix_new(rows);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        ZymMatrixFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Number of rows.
     * @returns {number}
     */
    get rows() {
        const ret = wasm.zymmatrix_rows(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Reduced row echelon form plus its pivot columns: `[matrix, pivots]`.
     * @returns {Array<any>}
     */
    rref() {
        const ret = wasm.zymmatrix_rref(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `[rows, cols]`.
     * @returns {Array<any>}
     */
    get shape() {
        const ret = wasm.zymmatrix_shape(this.__wbg_ptr);
        return ret;
    }
    /**
     * Pivot-guarded solve.
     *
     * Returns `{ solution: ZymMatrix, nonDegeneracy: ZymExpr[] }`, or `null`
     * when the generic system is singular/inconsistent.
     * @param {Array<any>} b
     * @returns {any}
     */
    solveGuarded(b) {
        const ret = wasm.zymmatrix_solveGuarded(this.__wbg_ptr, b);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Solves `self @ x = b`; raises when the system is not uniquely solvable.
     * @param {Array<any>} b
     * @returns {ZymExpr[]}
     */
    solve(b) {
        const ret = wasm.zymmatrix_solve(this.__wbg_ptr, b);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * LaTeX `\left[\begin{matrix} ... \end{matrix}\right]` form.
     * @returns {string}
     */
    toLatex() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymmatrix_toLatex(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Diagnostics string.
     * @returns {string}
     */
    toString() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm.zymmatrix_toString(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Nested JS array of the entries.
     * @returns {Array<any>}
     */
    tolist() {
        const ret = wasm.zymmatrix_tolist(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) ZymMatrix.prototype[Symbol.dispose] = ZymMatrix.prototype.free;

/**
 * A compact integer-node netlist builder.
 */
export class ZymNetlist {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymNetlistFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymnetlist_free(ptr, 0);
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addCapacitor(p, n, val) {
        const ret = wasm.zymnetlist_addCapacitor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number} sense_element
     * @param {any} val
     * @returns {number}
     */
    addCccs(out_p, out_n, sense_element, val) {
        const ret = wasm.zymnetlist_addCccs(this.__wbg_ptr, out_p, out_n, sense_element, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number} sense_element
     * @param {any} val
     * @returns {number}
     */
    addCcvs(out_p, out_n, sense_element, val) {
        const ret = wasm.zymnetlist_addCcvs(this.__wbg_ptr, out_p, out_n, sense_element, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addConductance(p, n, val) {
        const ret = wasm.zymnetlist_addConductance(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addInductor(p, n, val) {
        const ret = wasm.zymnetlist_addInductor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addIsrc(p, n, val) {
        const ret = wasm.zymnetlist_addIsrc(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} ind_a
     * @param {number} ind_b
     * @param {any} coupling
     * @returns {number}
     */
    addMutualInductance(ind_a, ind_b, coupling) {
        const ret = wasm.zymnetlist_addMutualInductance(this.__wbg_ptr, ind_a, ind_b, coupling);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {number}
     */
    addNode() {
        const ret = wasm.zymnetlist_addNode(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} in_p
     * @param {number} in_n
     * @param {number} out
     * @returns {number}
     */
    addOpamp(in_p, in_n, out) {
        const ret = wasm.zymnetlist_addOpamp(this.__wbg_ptr, in_p, in_n, out);
        return ret >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addResistor(p, n, val) {
        const ret = wasm.zymnetlist_addResistor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number} ctrl_p
     * @param {number} ctrl_n
     * @param {any} val
     * @returns {number}
     */
    addVccs(out_p, out_n, ctrl_p, ctrl_n, val) {
        const ret = wasm.zymnetlist_addVccs(this.__wbg_ptr, out_p, out_n, ctrl_p, ctrl_n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number} ctrl_p
     * @param {number} ctrl_n
     * @param {any} val
     * @returns {number}
     */
    addVcvs(out_p, out_n, ctrl_p, ctrl_n, val) {
        const ret = wasm.zymnetlist_addVcvs(this.__wbg_ptr, out_p, out_n, ctrl_p, ctrl_n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addVsrc(p, n, val) {
        const ret = wasm.zymnetlist_addVsrc(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {Float64Array} values
     */
    applyValues(values) {
        const ret = wasm.zymnetlist_applyValues(this.__wbg_ptr, values);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Compiles the sparse complex AC topology plan.
     * @param {number} out_p
     * @param {number} out_n
     * @param {number | null} [excitation]
     * @param {number | null} [gmin]
     * @returns {ZymSparseAcPlan}
     */
    compileAcPlan(out_p, out_n, excitation, gmin) {
        const ret = wasm.zymnetlist_compileAcPlan(this.__wbg_ptr, out_p, out_n, isLikeNone(excitation) ? Number.MAX_SAFE_INTEGER : (excitation) >>> 0, !isLikeNone(gmin), isLikeNone(gmin) ? 0 : gmin);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymSparseAcPlan.__wrap(ret[0]);
    }
    /**
     * `new ZymNetlist(ctx)`.
     * @param {ZymContext} ctx
     */
    constructor(ctx) {
        _assertClass(ctx, ZymContext);
        const ret = wasm.zymnetlist_new(ctx.__wbg_ptr);
        this.__wbg_ptr = ret;
        ZymNetlistFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Interns a named node (`"0"` / `"gnd"` is the ground).
     * @param {string} name
     * @returns {number}
     */
    node(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnetlist_node(this.__wbg_ptr, ptr0, len0);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numBranches() {
        const ret = wasm.zymnetlist_numBranches(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numElements() {
        const ret = wasm.zymnetlist_numElements(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numNodes() {
        const ret = wasm.zymnetlist_numNodes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numUnknowns() {
        const ret = wasm.zymnetlist_numUnknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Guarded transfer `{ expr, nonDegeneracy }` or `null`.
     * @param {number} out_p
     * @param {number} out_n
     * @param {ZymExpr} freq
     * @param {ZymExpr | null} [excitation]
     * @returns {any}
     */
    solveSymbolicGuarded(out_p, out_n, freq, excitation) {
        _assertClass(freq, ZymExpr);
        const val2 = +out_p;
        const val3 = +out_n;
        let ptr0 = 0;
        if (!isLikeNone(excitation)) {
            _assertClass(excitation, ZymExpr);
            ptr0 = excitation.__destroy_into_raw();
        }
        const ret = wasm.zymnetlist_solveSymbolicGuarded(this.__wbg_ptr, val2, val3, freq.__wbg_ptr, ptr0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Strict symbolic solve; returns every MNA unknown as a `ZymExpr` array.
     *
     * `resistorMode` is `"conductance"` (default) or `"branch"`, matching the
     * Rust `ResistorStamp` and the Python `Netlist.solve_symbolic`.
     * @param {ZymExpr} freq
     * @param {string | null} [resistor_mode]
     * @returns {Array<any>}
     */
    solveSymbolic(freq, resistor_mode) {
        _assertClass(freq, ZymExpr);
        var ptr0 = isLikeNone(resistor_mode) ? 0 : passStringToWasm0(resistor_mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnetlist_solveSymbolic(this.__wbg_ptr, freq.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymNetlist.prototype[Symbol.dispose] = ZymNetlist.prototype.free;

/**
 * A compiled `.noise` analysis with the O(1) coupled DC→noise adjoint.
 */
export class ZymNoisePlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymNoisePlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymNoisePlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymNoisePlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymnoiseplan_free(ptr, 0);
    }
    /**
     * @returns {Array<any>}
     */
    noiseSourceNames() {
        const ret = wasm.zymnoiseplan_noiseSourceNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get numNoiseSources() {
        const ret = wasm.zymnoiseplan_numNoiseSources(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymnoiseplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} freqs
     * @param {boolean | null} [input_referred]
     * @param {string | null} [mode]
     * @returns {Array<any>}
     */
    solveIntegratedNoiseVjp(corners, n_corners, freqs, input_referred, mode) {
        const val2 = +n_corners;
        var ptr0 = isLikeNone(mode) ? 0 : passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnoiseplan_solveIntegratedNoiseVjp(this.__wbg_ptr, corners, val2, freqs, isLikeNone(input_referred) ? 0xFFFFFF : input_referred ? 1 : 0, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} freqs
     * @param {Float64Array} onoise_cot
     * @param {Float64Array} inoise_cot
     * @param {string | null} [mode]
     * @returns {Array<any>}
     */
    solveNoiseVjp(corners, n_corners, freqs, onoise_cot, inoise_cot, mode) {
        const val2 = +n_corners;
        var ptr0 = isLikeNone(mode) ? 0 : passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnoiseplan_solveNoiseVjp(this.__wbg_ptr, corners, val2, freqs, onoise_cot, inoise_cot, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} freqs
     * @param {string | null} [mode]
     * @returns {Array<any>}
     */
    solveNoise(corners, n_corners, freqs, mode) {
        const val2 = +n_corners;
        var ptr0 = isLikeNone(mode) ? 0 : passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnoiseplan_solveNoise(this.__wbg_ptr, corners, val2, freqs, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymNoisePlan.prototype[Symbol.dispose] = ZymNoisePlan.prototype.free;

/**
 * A compiled nonlinear DC / PVT plan.
 */
export class ZymNonlinearDcPlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymNonlinearDcPlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymNonlinearDcPlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymNonlinearDcPlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymnonlineardcplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get fill() {
        const ret = wasm.zymnonlineardcplan_fill(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {Float64Array} dc_solution
     * @param {Float64Array} params
     * @param {number} out_p
     * @param {number} out_n
     * @param {number | null} [excitation]
     * @param {number | null} [gmin]
     * @returns {ZymSparseAcPlan}
     */
    linearizeAcPlan(dc_solution, params, out_p, out_n, excitation, gmin) {
        const ret = wasm.zymnonlineardcplan_linearizeAcPlan(this.__wbg_ptr, dc_solution, params, out_p, out_n, isLikeNone(excitation) ? Number.MAX_SAFE_INTEGER : (excitation) >>> 0, !isLikeNone(gmin), isLikeNone(gmin) ? 0 : gmin);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymSparseAcPlan.__wrap(ret[0]);
    }
    /**
     * @returns {number}
     */
    get numDevices() {
        const ret = wasm.zymnonlineardcplan_numDevices(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numOutputs() {
        const ret = wasm.zymnonlineardcplan_numOutputs(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymnonlineardcplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymnonlineardcplan_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get slots() {
        const ret = wasm.zymnonlineardcplan_slots(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Zero-copy batch solve: `corners` (`nCases * numParams`) and `out`
     * (`nCases * unknowns`) are caller-owned `Float64Array`s. Returns the
     * continuation-fallback count.
     * @param {Float64Array} corners
     * @param {number} n_cases
     * @param {Float64Array} out
     * @param {string} mode
     * @returns {number}
     */
    solveBatchInto(corners, n_cases, out, mode) {
        const val2 = +n_cases;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveBatchInto(this.__wbg_ptr, corners, val2, out, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Exact full probe Jacobian. Returns
     * `[probes, sensitivities, failed, maxResidual]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probe_nodes
     * @param {string} mode
     * @returns {Array<any>}
     */
    solveBatchSensitivities(corners, probe_nodes, mode) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveBatchSensitivities(this.__wbg_ptr, corners, probe_nodes, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact DC adjoint VJP. Returns
     * `[probes, paramGrads, failed, maxResidual]`.
     * @param {Float64Array} corners
     * @param {Uint32Array} probe_nodes
     * @param {Float64Array} d_loss_d_probes
     * @param {string} mode
     * @returns {Array<any>}
     */
    solveBatchVjp(corners, probe_nodes, d_loss_d_probes, mode) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveBatchVjp(this.__wbg_ptr, corners, probe_nodes, d_loss_d_probes, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `solveBatch(corners, nCases, mode)` →
     * `[solutions, iterations, residuals, failed, fallbackCases]`.
     * @param {Float64Array} corners
     * @param {number} n_cases
     * @param {string} mode
     * @returns {Array<any>}
     */
    solveBatch(corners, n_cases, mode) {
        const val2 = +n_cases;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveBatch(this.__wbg_ptr, corners, val2, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Warm-started 1-D sweep into a caller-owned output array.
     * @param {number} param_index
     * @param {Float64Array} sweep_values
     * @param {Float64Array} base_params
     * @param {Float64Array} out
     * @param {string} mode
     * @returns {number}
     */
    solveDcSweepInto(param_index, sweep_values, base_params, out, mode) {
        const val2 = +param_index;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveDcSweepInto(this.__wbg_ptr, val2, sweep_values, base_params, out, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {Float64Array} params
     * @param {string} mode
     * @returns {Float64Array}
     */
    solveSingle(params, mode) {
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineardcplan_solveSingle(this.__wbg_ptr, params, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @returns {number}
     */
    get unknowns() {
        const ret = wasm.zymnonlineardcplan_unknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymNonlinearDcPlan.prototype[Symbol.dispose] = ZymNonlinearDcPlan.prototype.free;

/**
 * A symbolic nonlinear DC netlist builder.
 */
export class ZymNonlinearNetlist {
    static __wrap(ptr) {
        const obj = Object.create(ZymNonlinearNetlist.prototype);
        obj.__wbg_ptr = ptr;
        ZymNonlinearNetlistFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymNonlinearNetlistFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymnonlinearnetlist_free(ptr, 0);
    }
    /**
     * @param {number} c
     * @param {number} b
     * @param {number} e
     * @param {any} is_expr
     * @param {any} bf_expr
     * @param {any} br_expr
     * @param {any} vt_expr
     * @returns {number}
     */
    addBjtEbersMoll(c, b, e, is_expr, bf_expr, br_expr, vt_expr) {
        const ret = wasm.zymnonlinearnetlist_addBjtEbersMoll(this.__wbg_ptr, c, b, e, is_expr, bf_expr, br_expr, vt_expr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addCapacitor(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addCapacitor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addConductance(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addConductance(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Diode current plus the full depletion + diffusion charge model.
     * Returns `[diodeIndex, chargeIndex]`.
     * @param {number} p
     * @param {number} n
     * @param {any} is_expr
     * @param {any} nvt_expr
     * @param {any} cjo
     * @param {any} vj
     * @param {any} m
     * @param {number | null | undefined} fc
     * @param {any} tt
     * @returns {Array<any>}
     */
    addDiodeWithCap(p, n, is_expr, nvt_expr, cjo, vj, m, fc, tt) {
        const ret = wasm.zymnonlinearnetlist_addDiodeWithCap(this.__wbg_ptr, p, n, is_expr, nvt_expr, cjo, vj, m, !isLikeNone(fc), isLikeNone(fc) ? 0 : fc, tt);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} is_expr
     * @param {any} nvt_expr
     * @returns {number}
     */
    addDiode(p, n, is_expr, nvt_expr) {
        const ret = wasm.zymnonlinearnetlist_addDiode(this.__wbg_ptr, p, n, is_expr, nvt_expr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Meyer-style multi-terminal gate charge `Q_g(V_gs, V_gd)`.
     * @param {number} g
     * @param {number} s
     * @param {number} d
     * @param {any} cox
     * @param {any} vfb
     * @returns {number}
     */
    addGateCharge(g, s, d, cox, vfb) {
        const ret = wasm.zymnonlinearnetlist_addGateCharge(this.__wbg_ptr, g, s, d, cox, vfb);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addInductor(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addInductor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * SPICE `SIN` current source `iOffset + iAmp * sin(2 pi freq t)` with a
     * symbolic offset / amplitude.
     * @param {number} p
     * @param {number} n
     * @param {any} i_offset
     * @param {any} i_amp
     * @param {number} freq
     * @returns {number}
     */
    addIsrcSineExpr(p, n, i_offset, i_amp, freq) {
        const ret = wasm.zymnonlinearnetlist_addIsrcSineExpr(this.__wbg_ptr, p, n, i_offset, i_amp, freq);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addIsrc(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addIsrc(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * SPICE junction capacitor (smooth, singularity-free depletion charge).
     * @param {number} p
     * @param {number} n
     * @param {any} cjo
     * @param {any} vj
     * @param {any} m
     * @param {number | null} [fc]
     * @returns {number}
     */
    addJunctionCap(p, n, cjo, vj, m, fc) {
        const ret = wasm.zymnonlinearnetlist_addJunctionCap(this.__wbg_ptr, p, n, cjo, vj, m, !isLikeNone(fc), isLikeNone(fc) ? 0 : fc);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} d
     * @param {number} g
     * @param {number} s
     * @param {any} beta
     * @param {any} vth
     * @param {any} lambda
     * @param {number | null} [v_smooth]
     * @returns {number}
     */
    addMosfetSmooth(d, g, s, beta, vth, lambda, v_smooth) {
        const ret = wasm.zymnonlinearnetlist_addMosfetSmooth(this.__wbg_ptr, d, g, s, beta, vth, lambda, !isLikeNone(v_smooth), isLikeNone(v_smooth) ? 0 : v_smooth);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} ind_a
     * @param {number} ind_b
     * @param {any} coupling
     * @returns {number}
     */
    addMutualInductance(ind_a, ind_b, coupling) {
        const ret = wasm.zymnonlinearnetlist_addMutualInductance(this.__wbg_ptr, ind_a, ind_b, coupling);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {number}
     */
    addNode() {
        const ret = wasm.zymnonlinearnetlist_addNode(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {Float64Array} ports
     * @param {any} white_psd
     * @param {any} flicker_coeff
     * @param {number} ef
     * @param {string} name
     * @returns {number}
     */
    addNoiseSource(out_p, out_n, ports, white_psd, flicker_coeff, ef, name) {
        const val2 = +out_p;
        const val3 = +out_n;
        const val4 = +ef;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlinearnetlist_addNoiseSource(this.__wbg_ptr, val2, val3, ports, white_psd, flicker_coeff, val4, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Charge-conserving nonlinear capacitance `i = dQ/dt` from `outP` to
     * `outN`, with `Q` written in terms of `ctrlPorts`.
     * @param {number} out_p
     * @param {number} out_n
     * @param {Array<any>} ctrl_ports
     * @param {any} expr
     * @returns {number}
     */
    addNonlinearCharge(out_p, out_n, ctrl_ports, expr) {
        const ret = wasm.zymnonlinearnetlist_addNonlinearCharge(this.__wbg_ptr, out_p, out_n, ctrl_ports, expr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {Array<any>} ctrl_ports
     * @param {any} expr
     * @returns {number}
     */
    addNonlinearCurrent(out_p, out_n, ctrl_ports, expr) {
        const ret = wasm.zymnonlinearnetlist_addNonlinearCurrent(this.__wbg_ptr, out_p, out_n, ctrl_ports, expr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Registers a per-corner parameter; the returned string is accepted as an
     * element / device value.
     * @param {string} name
     * @returns {string}
     */
    addParam(name) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.zymnonlinearnetlist_addParam(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * @param {number} d
     * @param {number} g
     * @param {number} s
     * @param {any} beta
     * @param {any} vth
     * @param {any} lambda
     * @param {number | null} [v_smooth]
     * @returns {number}
     */
    addPmosSmooth(d, g, s, beta, vth, lambda, v_smooth) {
        const ret = wasm.zymnonlinearnetlist_addPmosSmooth(this.__wbg_ptr, d, g, s, beta, vth, lambda, !isLikeNone(v_smooth), isLikeNone(v_smooth) ? 0 : v_smooth);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addResistor(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addResistor(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number} ctrl_p
     * @param {number} ctrl_n
     * @param {any} ron
     * @param {any} roff
     * @param {any} vth
     * @param {any} v_width
     * @returns {number}
     */
    addSmoothSwitch(out_p, out_n, ctrl_p, ctrl_n, ron, roff, vth, v_width) {
        const ret = wasm.zymnonlinearnetlist_addSmoothSwitch(this.__wbg_ptr, out_p, out_n, ctrl_p, ctrl_n, ron, roff, vth, v_width);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * SPICE `PULSE` voltage source.
     * @param {number} p
     * @param {number} n
     * @param {number} v1
     * @param {number} v2
     * @param {number} delay
     * @param {number} rise
     * @param {number} fall
     * @param {number} width
     * @param {number} period
     * @returns {number}
     */
    addVsrcPulse(p, n, v1, v2, delay, rise, fall, width, period) {
        const ret = wasm.zymnonlinearnetlist_addVsrcPulse(this.__wbg_ptr, p, n, v1, v2, delay, rise, fall, width, period);
        return ret >>> 0;
    }
    /**
     * SPICE `SIN` voltage source `vOffset + vAmp * sin(2 pi freq t)` with a
     * symbolic offset / amplitude (a parameter name, a `ZymExpr` or a
     * number), so transient and harmonic-balance plans evaluate them per
     * corner.
     * @param {number} p
     * @param {number} n
     * @param {any} v_offset
     * @param {any} v_amp
     * @param {number} freq
     * @returns {number}
     */
    addVsrcSineExpr(p, n, v_offset, v_amp, freq) {
        const ret = wasm.zymnonlinearnetlist_addVsrcSineExpr(this.__wbg_ptr, p, n, v_offset, v_amp, freq);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * SPICE `SIN` voltage source.
     * @param {number} p
     * @param {number} n
     * @param {number} offset
     * @param {number} amp
     * @param {number} freq
     * @param {number} delay
     * @param {number} damping
     * @param {number} phase
     * @returns {number}
     */
    addVsrcSine(p, n, offset, amp, freq, delay, damping, phase) {
        const ret = wasm.zymnonlinearnetlist_addVsrcSine(this.__wbg_ptr, p, n, offset, amp, freq, delay, damping, phase);
        return ret >>> 0;
    }
    /**
     * @param {number} p
     * @param {number} n
     * @param {any} val
     * @returns {number}
     */
    addVsrc(p, n, val) {
        const ret = wasm.zymnonlinearnetlist_addVsrc(this.__wbg_ptr, p, n, val);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Compiles the coupled DC→AC total-derivative adjoint plan.
     * @param {Uint32Array} probes
     * @returns {ZymCoupledDcAcAdjointPlan}
     */
    compileDcAcAdjointPlan(probes) {
        const ret = wasm.zymnonlinearnetlist_compileDcAcAdjointPlan(this.__wbg_ptr, probes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymCoupledDcAcAdjointPlan.__wrap(ret[0]);
    }
    /**
     * @returns {ZymNonlinearDcPlan}
     */
    compileDcPlan() {
        const ret = wasm.zymnonlinearnetlist_compileDcPlan(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymNonlinearDcPlan.__wrap(ret[0]);
    }
    /**
     * [`ZymHbPlan`] under the `Zym` + Rust-canonical-name spelling
     * (`HarmonicBalancePlan`). Same options, same generated API.
     * @param {number} f0
     * @param {number} harmonics
     * @param {object | null} [options]
     * @returns {ZymHarmonicBalancePlan}
     */
    compileHarmonicBalancePlan(f0, harmonics, options) {
        const val1 = +f0;
        const val2 = +harmonics;
        const ret = wasm.zymnonlinearnetlist_compileHarmonicBalancePlan(this.__wbg_ptr, val1, val2, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymHarmonicBalancePlan.__wrap(ret[0]);
    }
    /**
     * Compiles the Harmonic Balance (periodic steady state) plan for
     * `harmonics` harmonics of `f0`. `options` (all optional, camelCase):
     * `nSamples`, `linearSolver` (`"auto"` / `"direct_sparse"` /
     * `"gmres"`), `maxIters`, `absTolV`, `relTolV`, `absTolI`, `maxStepV`,
     * `gmin`, `dcWarmStart`, `enableContinuation`, `gmresTol`,
     * `gmresMaxIters`, `mode`.
     * @param {number} f0
     * @param {number} harmonics
     * @param {object | null} [options]
     * @returns {ZymHbPlan}
     */
    compileHbPlan(f0, harmonics, options) {
        const val1 = +f0;
        const val2 = +harmonics;
        const ret = wasm.zymnonlinearnetlist_compileHbPlan(this.__wbg_ptr, val1, val2, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymHbPlan.__wrap(ret[0]);
    }
    /**
     * @param {number} out_p
     * @param {number} out_n
     * @param {number | null} [input_source]
     * @param {number | null} [temp_k]
     * @returns {ZymNoisePlan}
     */
    compileNoisePlan(out_p, out_n, input_source, temp_k) {
        const ret = wasm.zymnonlinearnetlist_compileNoisePlan(this.__wbg_ptr, out_p, out_n, isLikeNone(input_source) ? Number.MAX_SAFE_INTEGER : (input_source) >>> 0, !isLikeNone(temp_k), isLikeNone(temp_k) ? 0 : temp_k);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymNoisePlan.__wrap(ret[0]);
    }
    /**
     * Compiles the merged transient topology, fused Jacobian and waveform
     * programme once. `ic` is `"zero"`, `"dc"` or `"explicit"`.
     * @param {string} method
     * @param {string} ic
     * @param {Float64Array | null} [ic_values]
     * @returns {ZymNonlinearTransientPlan}
     */
    compileTransientPlan(method, ic, ic_values) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(method, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(ic, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.zymnonlinearnetlist_compileTransientPlan(this.__wbg_ptr, ptr0, len0, ptr1, len1, isLikeNone(ic_values) ? 0 : addToExternrefTable0(ic_values));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymNonlinearTransientPlan.__wrap(ret[0]);
    }
    /**
     * @param {ZymContext} ctx
     */
    constructor(ctx) {
        _assertClass(ctx, ZymContext);
        const ret = wasm.zymnonlinearnetlist_new(ctx.__wbg_ptr);
        this.__wbg_ptr = ret;
        ZymNonlinearNetlistFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {string} name
     * @returns {number}
     */
    node(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlinearnetlist_node(this.__wbg_ptr, ptr0, len0);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numBranches() {
        const ret = wasm.zymnonlinearnetlist_numBranches(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numCharges() {
        const ret = wasm.zymnonlinearnetlist_numCharges(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numNodes() {
        const ret = wasm.zymnonlinearnetlist_numNodes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numNonlinear() {
        const ret = wasm.zymnonlinearnetlist_numNonlinear(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymnonlinearnetlist_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numUnknowns() {
        const ret = wasm.zymnonlinearnetlist_numUnknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymnonlinearnetlist_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * Interned symbol name a user expression must use for port `j`.
     * @param {number} j
     * @returns {string}
     */
    static portSymbolName(j) {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymnonlinearnetlist_portSymbolName(j);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) ZymNonlinearNetlist.prototype[Symbol.dispose] = ZymNonlinearNetlist.prototype.free;

/**
 * A compiled nonlinear transient plan.
 */
export class ZymNonlinearTransientPlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymNonlinearTransientPlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymNonlinearTransientPlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymNonlinearTransientPlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymnonlineartransientplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get numCapacitors() {
        const ret = wasm.zymnonlineartransientplan_numCapacitors(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numInductors() {
        const ret = wasm.zymnonlineartransientplan_numInductors(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymnonlineartransientplan_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numWaveforms() {
        const ret = wasm.zymnonlineartransientplan_numWaveforms(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    paramNames() {
        const ret = wasm.zymnonlineartransientplan_paramNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * Adaptive LTE integration. Returns
     * `[times, [probe0, probe1, ...], acceptedSteps, rejectedSteps, iters]`.
     * @param {Float64Array} params
     * @param {number} t_stop
     * @param {Uint32Array} probe_nodes
     * @returns {Array<any>}
     */
    solveAdaptive(params, t_stop, probe_nodes) {
        const ret = wasm.zymnonlineartransientplan_solveAdaptive(this.__wbg_ptr, params, t_stop, probe_nodes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Exact transient discrete-adjoint VJP. Returns
     * `[probes, paramGrads, failed, fallbackSteps, avgIters, maxResidual]`.
     * @param {Float64Array} corners
     * @param {number} t_stop
     * @param {number} n_steps
     * @param {Uint32Array} probe_nodes
     * @param {Float64Array} d_loss_d_probes
     * @param {string} mode
     * @returns {Array<any>}
     */
    solveFixedStepVjp(corners, t_stop, n_steps, probe_nodes, d_loss_d_probes, mode) {
        const val2 = +t_stop;
        const val3 = +n_steps;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineartransientplan_solveFixedStepVjp(this.__wbg_ptr, corners, val2, val3, probe_nodes, d_loss_d_probes, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Zero-copy-in/out fixed-step batch solve. `out` is
     * `nCorners * probes * (nSteps + 1)`. Returns
     * `[converged, failed, fallbackSteps, nanCount, avgIters, maxResidual]`.
     * @param {Float64Array} corners
     * @param {number} t_stop
     * @param {number} n_steps
     * @param {Uint32Array} probe_nodes
     * @param {Float64Array} out
     * @param {string} mode
     * @returns {Array<any>}
     */
    solveFixedStep(corners, t_stop, n_steps, probe_nodes, out, mode) {
        const val2 = +t_stop;
        const val3 = +n_steps;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymnonlineartransientplan_solveFixedStep(this.__wbg_ptr, corners, val2, val3, probe_nodes, out, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @returns {number}
     */
    get unknowns() {
        const ret = wasm.zymnonlineartransientplan_unknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymNonlinearTransientPlan.prototype[Symbol.dispose] = ZymNonlinearTransientPlan.prototype.free;

/**
 * `(poly, var, index)` returned by `rootOfParts()`.
 */
export class ZymRootOfParts {
    static __wrap(ptr) {
        const obj = Object.create(ZymRootOfParts.prototype);
        obj.__wbg_ptr = ptr;
        ZymRootOfPartsFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymRootOfPartsFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymrootofparts_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get index() {
        const ret = wasm.zymrootofparts_index(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {ZymExpr}
     */
    get poly() {
        const ret = wasm.zymrootofparts_poly(this.__wbg_ptr);
        return ZymExpr.__wrap(ret);
    }
    /**
     * @returns {ZymExpr}
     */
    get var() {
        const ret = wasm.zymrootofparts_var(this.__wbg_ptr);
        return ZymExpr.__wrap(ret);
    }
}
if (Symbol.dispose) ZymRootOfParts.prototype[Symbol.dispose] = ZymRootOfParts.prototype.free;

/**
 * A compiled sparse complex AC plan.
 */
export class ZymSparseAcPlan {
    static __wrap(ptr) {
        const obj = Object.create(ZymSparseAcPlan.prototype);
        obj.__wbg_ptr = ptr;
        ZymSparseAcPlanFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymSparseAcPlanFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymsparseacplan_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get fill() {
        const ret = wasm.zymsparseacplan_fill(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get slots() {
        const ret = wasm.zymsparseacplan_slots(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * `sweepCorners(corners, nCorners, omegas)` → `[re, im]` (corner-major).
     * @param {Float64Array} corners
     * @param {number} n_corners
     * @param {Float64Array} omegas
     * @returns {Array<any>}
     */
    sweepCorners(corners, n_corners, omegas) {
        const ret = wasm.zymsparseacplan_sweepCorners(this.__wbg_ptr, corners, n_corners, omegas);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Zero-copy SoA sweep into caller-owned arrays.
     * @param {Float64Array} omegas
     * @param {Float64Array} out_re
     * @param {Float64Array} out_im
     */
    sweepInto(omegas, out_re, out_im) {
        const ret = wasm.zymsparseacplan_sweepInto(this.__wbg_ptr, omegas, out_re, out_im);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Primal + exact adjoint sensitivities.
     *
     * `elemIndices` is a `Float64Array` of element indices; an empty array
     * selects every element. Returns `[outRe, outIm, sensRe, sensIm]` in
     * element-major order (`sens[k * nFreq + i]`).
     * @param {Float64Array} omegas
     * @param {Float64Array} elem_indices
     * @returns {Array<any>}
     */
    sweepSensitivities(omegas, elem_indices) {
        const ret = wasm.zymsparseacplan_sweepSensitivities(this.__wbg_ptr, omegas, elem_indices);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * `sweep(omegas)` → `[re: Float64Array, im: Float64Array]`.
     * @param {Float64Array} omegas
     * @returns {Array<any>}
     */
    sweep(omegas) {
        const ret = wasm.zymsparseacplan_sweep(this.__wbg_ptr, omegas);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * @returns {number}
     */
    get unknowns() {
        const ret = wasm.zymsparseacplan_unknowns(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get valueCount() {
        const ret = wasm.zymsparseacplan_valueCount(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ZymSparseAcPlan.prototype[Symbol.dispose] = ZymSparseAcPlan.prototype.free;

/**
 * A parsed SPICE `.cir` deck.
 */
export class ZymSpiceCircuit {
    static __wrap(ptr) {
        const obj = Object.create(ZymSpiceCircuit.prototype);
        obj.__wbg_ptr = ptr;
        ZymSpiceCircuitFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymSpiceCircuitFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymspicecircuit_free(ptr, 0);
    }
    /**
     * @returns {Array<any>}
     */
    analyses() {
        const ret = wasm.zymspicecircuit_analyses(this.__wbg_ptr);
        return ret;
    }
    /**
     * Compiles the coupled DC→AC total-derivative adjoint plan.
     * @param {Uint32Array} probes
     * @returns {ZymCoupledDcAcAdjointPlan}
     */
    compileDcAcAdjointPlan(probes) {
        const ret = wasm.zymspicecircuit_compileDcAcAdjointPlan(this.__wbg_ptr, probes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymCoupledDcAcAdjointPlan.__wrap(ret[0]);
    }
    /**
     * [`ZymHbPlan`] under the `Zym` + Rust-canonical-name spelling.
     * @param {number | null} [f0]
     * @param {number | null} [harmonics]
     * @param {object | null} [options]
     * @returns {ZymHarmonicBalancePlan}
     */
    compileHarmonicBalancePlan(f0, harmonics, options) {
        const val1 = +(isLikeNone(f0) ? 0 : f0);
        const val2 = +(isLikeNone(harmonics) ? Number.MAX_SAFE_INTEGER : (harmonics) >>> 0);
        const ret = wasm.zymspicecircuit_compileHarmonicBalancePlan(this.__wbg_ptr, !isLikeNone(f0), val1, val2, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymHarmonicBalancePlan.__wrap(ret[0]);
    }
    /**
     * Compiles the Harmonic Balance plan without moving the netlist out.
     * `f0` and `harmonics` default to the deck's `.hb f0 nharm` directive.
     * @param {number | null} [f0]
     * @param {number | null} [harmonics]
     * @param {object | null} [options]
     * @returns {ZymHbPlan}
     */
    compileHbPlan(f0, harmonics, options) {
        const val1 = +(isLikeNone(f0) ? 0 : f0);
        const val2 = +(isLikeNone(harmonics) ? Number.MAX_SAFE_INTEGER : (harmonics) >>> 0);
        const ret = wasm.zymspicecircuit_compileHbPlan(this.__wbg_ptr, !isLikeNone(f0), val1, val2, isLikeNone(options) ? 0 : addToExternrefTable0(options));
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymHbPlan.__wrap(ret[0]);
    }
    /**
     * @returns {Array<any>}
     */
    initialConditions() {
        const ret = wasm.zymspicecircuit_initialConditions(this.__wbg_ptr);
        return ret;
    }
    /**
     * The flattened netlist.
     *
     * The netlist is moved out of the parsed circuit, so access it once
     * (`const net = circuit.netlist`). Metadata stays available afterwards.
     * @returns {ZymNonlinearNetlist}
     */
    get netlist() {
        const ret = wasm.zymspicecircuit_netlist(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymNonlinearNetlist.__wrap(ret[0]);
    }
    /**
     * @param {string} name
     * @returns {number}
     */
    nodeId(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymspicecircuit_nodeId(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * @returns {Array<any>}
     */
    nodeNames() {
        const ret = wasm.zymspicecircuit_nodeNames(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get numNodes() {
        const ret = wasm.zymspicecircuit_numNodes(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymspicecircuit_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {string} name
     * @returns {number | undefined}
     */
    paramDefault(name) {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymspicecircuit_paramDefault(this.__wbg_ptr, ptr0, len0);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * `[[name, default], ...]` aligned with the netlist parameter order.
     * @returns {Array<any>}
     */
    paramDefaults() {
        const ret = wasm.zymspicecircuit_paramDefaults(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {ZymNonlinearNetlist}
     */
    takeNetlist() {
        const ret = wasm.zymspicecircuit_takeNetlist(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ZymNonlinearNetlist.__wrap(ret[0]);
    }
    /**
     * @returns {string}
     */
    get title() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymspicecircuit_title(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) ZymSpiceCircuit.prototype[Symbol.dispose] = ZymSpiceCircuit.prototype.free;

/**
 * A pinned [`ZymCompiledProgram`] + linear-memory layout for repeated parameter
 * sweeps (the 60-120 FPS hot path).
 */
export class ZymSweepSession {
    static __wrap(ptr) {
        const obj = Object.create(ZymSweepSession.prototype);
        obj.__wbg_ptr = ptr;
        ZymSweepSessionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ZymSweepSessionFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_zymsweepsession_free(ptr, 0);
    }
    /**
     * Deterministically releases the pinned linear-memory buffers.
     *
     * Idempotent. Every subsequent `run*` call returns a `JsError`.
     */
    close() {
        wasm.zymsweepsession_close(this.__wbg_ptr);
    }
    /**
     * Whether `close()` has run.
     * @returns {boolean}
     */
    get closed() {
        const ret = wasm.zymsweepsession_closed(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Whether the current session actually evaluates through the micro-JIT.
     * @returns {boolean}
     */
    get jitActive() {
        const ret = wasm.zymsweepsession_jitActive(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Number of fused outputs.
     * @returns {number}
     */
    get numOutputs() {
        const ret = wasm.zymsweepsession_numOutputs(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of per-sweep parameters.
     * @returns {number}
     */
    get numParams() {
        const ret = wasm.zymsweepsession_numParams(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of pinned points.
     * @returns {number}
     */
    get numPoints() {
        const ret = wasm.zymsweepsession_numPoints(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Number of per-point inputs.
     * @returns {number}
     */
    get numVars() {
        const ret = wasm.zymsweepsession_numVars(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Byte offset of the SoA imaginary output block.
     * @returns {number}
     */
    outImPtr() {
        const ret = wasm.zymsweepsession_outImPtr(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * A fresh view over the SoA imaginary output block.
     * @returns {Float64Array}
     */
    outImView() {
        const ret = wasm.zymsweepsession_outImView(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Total f64 elements in `outView()` (`numOutputs * varLen()`).
     * @returns {number}
     */
    outLen() {
        const ret = wasm.zymsweepsession_outLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Byte offset of the contiguous output block (`numOutputs * varLen()` f64
     * elements).
     * @returns {number}
     */
    outPtr() {
        const ret = wasm.zymsweepsession_outPtr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Byte offset of the SoA real output block.
     * @returns {number}
     */
    outRePtr() {
        const ret = wasm.zymsweepsession_outRePtr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * A fresh view over the SoA real output block.
     * @returns {Float64Array}
     */
    outReView() {
        const ret = wasm.zymsweepsession_outReView(this.__wbg_ptr);
        return ret;
    }
    /**
     * A **fresh** `Float64Array` view over the whole output block
     * (`numOutputs * varLen()` elements, output-major).
     * @returns {Float64Array}
     */
    outView() {
        const ret = wasm.zymsweepsession_outView(this.__wbg_ptr);
        return ret;
    }
    /**
     * A pinned view over the per-sweep imaginary parameters (SoA only).
     * @returns {Float64Array}
     */
    paramsImView() {
        const ret = wasm.zymsweepsession_paramsImView(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * A pinned view over the per-sweep real parameters.
     *
     * Write values here and call `run()` to avoid even the small
     * argument-marshalling copy of `runParams()`.
     * @returns {Float64Array}
     */
    paramsView() {
        const ret = wasm.zymsweepsession_paramsView(this.__wbg_ptr);
        return ret;
    }
    /**
     * Re-evaluates the pinned buffers with complex parameters (SoA only).
     * @param {Float64Array | number[]} params_re
     * @param {Float64Array | number[]} params_im
     */
    runComplexParams(params_re, params_im) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayF64ToWasm0(params_re, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayF64ToWasm0(params_im, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 8, 8); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
            throw e;
        }
        const ret = wasm.zymsweepsession_runComplexParams(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Re-evaluates using the values currently in `paramsView()` /
     * `paramsImView()` with the complex-parameter SoA kernel.
     */
    runComplex() {
        const ret = wasm.zymsweepsession_runComplex(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Re-evaluates the pinned buffers with a new real parameter vector.
     * @param {Float64Array | number[]} params
     */
    runParams(params) {
        const ptr0 = passArrayF64ToWasm0(params, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.zymsweepsession_runParams(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Re-evaluates using the values currently in `paramsView()`.
     */
    run() {
        const ret = wasm.zymsweepsession_run(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Enables or disables the micro-JIT without recreating the session.
     * @param {boolean} enabled
     */
    setJitEnabled(enabled) {
        wasm.zymsweepsession_setJitEnabled(this.__wbg_ptr, enabled);
    }
    /**
     * Diagnostics string.
     * @returns {string}
     */
    toString() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.zymsweepsession_toString(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Byte offset of SoA imaginary input plane `i`.
     * @param {number} i
     * @returns {number}
     */
    varImPtr(i) {
        const ret = wasm.zymsweepsession_varImPtr(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * A fresh view over SoA imaginary input plane `i`.
     * @param {number} i
     * @returns {Float64Array}
     */
    varImView(i) {
        const ret = wasm.zymsweepsession_varImView(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * f64 elements in each plane (so `varView(i)` has this `length`).
     * @returns {number}
     */
    varLen() {
        const ret = wasm.zymsweepsession_varLen(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Byte offset of input plane `i` inside Wasm linear memory.
     * @param {number} i
     * @returns {number}
     */
    varPtr(i) {
        const ret = wasm.zymsweepsession_varPtr(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * Byte offset of SoA real input plane `i` (alias of `varPtr`).
     * @param {number} i
     * @returns {number}
     */
    varRePtr(i) {
        const ret = wasm.zymsweepsession_varRePtr(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
    /**
     * A fresh view over SoA real input plane `i`.
     * @param {number} i
     * @returns {Float64Array}
     */
    varReView(i) {
        const ret = wasm.zymsweepsession_varReView(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * A **fresh** `Float64Array` view over input plane `i`.
     *
     * Re-fetch after any other Wasm call: a `memory.grow()` detaches the
     * previous view.
     * @param {number} i
     * @returns {Float64Array}
     */
    varView(i) {
        const ret = wasm.zymsweepsession_varView(this.__wbg_ptr, i);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) ZymSweepSession.prototype[Symbol.dispose] = ZymSweepSession.prototype.free;

/**
 * `compile([H, dH], [s], [R1, R2, C])`: lowers every output in one fused
 * pass. The programme keeps no arena reference.
 * @param {any} outputs
 * @param {any} vars
 * @param {any} params
 * @returns {ZymCompiledProgram}
 */
export function compile(outputs, vars, params) {
    const ret = wasm.compile(outputs, vars, params);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymCompiledProgram.__wrap(ret[0]);
}

/**
 * The process-wide default context.
 * @returns {ZymContext}
 */
export function defaultContext() {
    const ret = wasm.defaultContext();
    return ZymContext.__wrap(ret);
}

/**
 * Euler's number in the default context.
 * @returns {ZymExpr}
 */
export function e() {
    const ret = wasm.e();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * The imaginary unit in the default context.
 * @returns {ZymExpr}
 */
export function i() {
    const ret = wasm.i();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * Infinity in the default context.
 * @returns {ZymExpr}
 */
export function oo() {
    const ret = wasm.oo();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * `parallel(a, b, ...)` in the default context (or the first argument's
 * context when one is supplied).
 * @param {Array<any>} exprs
 * @returns {ZymExpr}
 */
export function parallel(exprs) {
    const ret = wasm.parallel(exprs);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * `parse("x**2 + 1")` in the default context.
 * @param {string} text
 * @param {boolean | null} [circuit]
 * @param {boolean | null} [implicit_mul]
 * @returns {ZymExpr}
 */
export function parse(text, circuit, implicit_mul) {
    const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.parse(ptr0, len0, isLikeNone(circuit) ? 0xFFFFFF : circuit ? 1 : 0, isLikeNone(implicit_mul) ? 0xFFFFFF : implicit_mul ? 1 : 0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * `parseLatex("\\frac{x}{2}")` in the default context.
 * @param {string} text
 * @param {boolean | null} [split_multichar_vars]
 * @returns {ZymExpr}
 */
export function parseLatex(text, split_multichar_vars) {
    const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.parseLatex(ptr0, len0, isLikeNone(split_multichar_vars) ? 0xFFFFFF : split_multichar_vars ? 1 : 0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * Parses a SPICE `.cir` deck into a [`ZymSpiceCircuit`].
 * @param {string} text
 * @param {Array<any> | null} [symbolic_params]
 * @param {number | null} [temp_k]
 * @returns {ZymSpiceCircuit}
 */
export function parseSpice(text, symbolic_params, temp_k) {
    const val2 = +(isLikeNone(temp_k) ? 0 : temp_k);
    const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.parseSpice(ptr0, len0, isLikeNone(symbolic_params) ? 0 : addToExternrefTable0(symbolic_params), !isLikeNone(temp_k), val2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymSpiceCircuit.__wrap(ret[0]);
}

/**
 * `pi` in the default context.
 * @returns {ZymExpr}
 */
export function pi() {
    const ret = wasm.pi();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ZymExpr.__wrap(ret[0]);
}

/**
 * `simplifyBatch([e1, e2, ...])`: parallel Stage-1 simplification.
 * @param {Array<any>} exprs
 * @returns {ZymExpr[]}
 */
export function simplifyBatch(exprs) {
    const ret = wasm.simplifyBatch(exprs);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * `symbols("x y")` in the default context (always an array).
 * @param {string} names
 * @returns {ZymExpr[]}
 */
export function symbols(names) {
    const ptr0 = passStringToWasm0(names, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.symbols(ptr0, len0);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v2 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v2;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_BigInt_3ce25b1933d9ed9c: function() { return handleError(function (arg0) {
            const ret = BigInt(arg0);
            return ret;
        }, arguments); },
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_boolean_get_4f1baf9a00be3c74: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_is_bigint_5fa10641e039d3ef: function(arg0) {
            const ret = typeof(arg0) === 'bigint';
            return ret;
        },
        __wbg___wbindgen_is_function_741ff2bb612836f5: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_c22311b1cc228e3a: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_undefined_be5b34249ff1fc15: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_jsval_eq_38d7bfbe4cc84039: function(arg0, arg1) {
            const ret = arg0 === arg1;
            return ret;
        },
        __wbg___wbindgen_memory_17a1178bc3328ea3: function() {
            const ret = wasm.memory;
            return ret;
        },
        __wbg___wbindgen_number_get_934b640d0889af78: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_7ce8eee7fd327545: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_buffer_0eaa216bac6b8749: function(arg0) {
            const ret = arg0.buffer;
            return ret;
        },
        __wbg_get_2080c49015e35254: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_d7176cfb76d71114: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_e6325ad374eff861: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_instanceof_Float64Array_4acace5b49aaf791: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Float64Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isArray_bcf1376d0d732d08: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_length_5a8bb8abe1e54e15: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_b03a0fabb109b1e9: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_c702d06d28b96b72: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_new_37eb45aaf5eeb820: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_cd4348290afae586: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_from_slice_aaf85a9746711968: function(arg0, arg1) {
            const ret = new Float64Array(getArrayF64FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_from_slice_b8daf545a41c6aa0: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_with_byte_offset_and_length_c42676f2f088d709: function(arg0, arg1, arg2) {
            const ret = new Float64Array(arg0, arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_prototypesetcall_4aea6470234c8414: function(arg0, arg1, arg2) {
            Uint32Array.prototype.set.call(getArrayU32FromWasm0(arg0, arg1), arg2);
        },
        __wbg_prototypesetcall_a366c038a3918afa: function(arg0, arg1, arg2) {
            Float64Array.prototype.set.call(getArrayF64FromWasm0(arg0, arg1), arg2);
        },
        __wbg_push_c9f4893fc209f768: function(arg0, arg1) {
            const ret = arg0.push(arg1);
            return ret;
        },
        __wbg_set_2793479888329cb6: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_59dc36dce85e2698: function(arg0, arg1, arg2) {
            arg0.set(getArrayF64FromWasm0(arg1, arg2));
        },
        __wbg_toString_ac62c4a5cb3e62c7: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.toString(arg1);
            return ret;
        }, arguments); },
        __wbg_zymCompileKernel_84afbf5f02a05cdc: function(arg0, arg1, arg2, arg3) {
            const ret = zymCompileKernel(getArrayU8FromWasm0(arg0, arg1), arg2, arg3);
            return ret;
        },
        __wbg_zymcompiledprogram_new: function(arg0) {
            const ret = ZymCompiledProgram.__wrap(arg0);
            return ret;
        },
        __wbg_zymexpr_new: function(arg0) {
            const ret = ZymExpr.__wrap(arg0);
            return ret;
        },
        __wbg_zymfactor_new: function(arg0) {
            const ret = ZymFactor.__wrap(arg0);
            return ret;
        },
        __wbg_zymintmatrix_new: function(arg0) {
            const ret = ZymIntMatrix.__wrap(arg0);
            return ret;
        },
        __wbg_zymmatrix_new: function(arg0) {
            const ret = ZymMatrix.__wrap(arg0);
            return ret;
        },
        __wbindgen_generic_0000000000000001: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./zym_wasm_bg.js": import0,
        "./snippets/zym-wasm-7e0828b84627a9b9/inline0.js": import1,
        "./snippets/zym-wasm-7e0828b84627a9b9/inline1.js": import2,
    };
}

const ZymCancelResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymcancelresult_free(ptr, 1));
const ZymCompiledProgramFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymcompiledprogram_free(ptr, 1));
const ZymContextFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymcontext_free(ptr, 1));
const ZymCoupledDcAcAdjointPlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymcoupleddcacadjointplan_free(ptr, 1));
const ZymExprFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymexpr_free(ptr, 1));
const ZymFactorFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymfactor_free(ptr, 1));
const ZymHarmonicBalancePlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymharmonicbalanceplan_free(ptr, 1));
const ZymHbPlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymhbplan_free(ptr, 1));
const ZymIntMatrixFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymintmatrix_free(ptr, 1));
const ZymMatrixFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymmatrix_free(ptr, 1));
const ZymNetlistFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymnetlist_free(ptr, 1));
const ZymNoisePlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymnoiseplan_free(ptr, 1));
const ZymNonlinearDcPlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymnonlineardcplan_free(ptr, 1));
const ZymNonlinearNetlistFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymnonlinearnetlist_free(ptr, 1));
const ZymNonlinearTransientPlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymnonlineartransientplan_free(ptr, 1));
const ZymRootOfPartsFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymrootofparts_free(ptr, 1));
const ZymSparseAcPlanFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymsparseacplan_free(ptr, 1));
const ZymSpiceCircuitFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymspicecircuit_free(ptr, 1));
const ZymSweepSessionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_zymsweepsession_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('zym_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };

/* zym-wasm: stable wrapper identity */
// Rust `live_ptr` / `zym_expr_ptrs` compare constructor.name to "ZymExpr";
// keep that name even when this module is minified by the bundler.
if (typeof ZymExpr === 'function') {
  try { Object.defineProperty(ZymExpr, 'name', { value: 'ZymExpr', configurable: true }); } catch {}
}
