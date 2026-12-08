/* tslint:disable */
/* eslint-disable */

/**
 * `(expression, status)` returned by `cancelWithStatus()`.
 */
export class ZymCancelResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly expr: ZymExpr;
    readonly status: string;
}

/**
 * A compiled multi-output numerical program.
 *
 * Immutable after compilation: one instance can back any number of sweep
 * sessions with different parameter vectors.
 */
export class ZymCompiledProgram {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Pins an interleaved `complex128` layout for repeated parameter sweeps.
     */
    createComplexSession(n_pts: number): ZymSweepSession;
    /**
     * Pins a split real/imaginary layout for repeated parameter sweeps.
     */
    createComplexSoaSession(n_pts: number): ZymSweepSession;
    /**
     * Pins a real input/output layout for repeated parameter sweeps.
     */
    createRealSession(n_pts: number): ZymSweepSession;
    /**
     * Emits the standalone micro-JIT module for `mode`.
     *
     * `mode` is `"real"`, `"complex_soa"` or `"complex_aos"`; `simd` defaults
     * to the build's `simd128` target feature. Throws when the programme uses
     * an opcode the requested mode cannot compile (the session falls back to
     * the interpreter in that case).
     */
    emitWasm(mode: string, simd?: boolean | null): Uint8Array;
    /**
     * WGSL source for the WebGPU path (`precision` is `"f32"` or `"f64"`).
     */
    emitWgsl(precision?: string | null): string;
    /**
     * One-shot `complex128` evaluation over interleaved planes
     * (`[re0, im0, re1, im1, ...]`), returning `K` interleaved output planes.
     */
    evalComplex(vars_interleaved: Float64Array | number[], n_pts: number, params?: Float64Array | number[] | null): Float64Array;
    /**
     * One-shot `float64` evaluation.
     *
     * `varsFlat` is column-major (`vars[v * nPts + p]`); the result is
     * `outputs[k * nPts + p]`. This copies both sides in and out of Wasm --
     * use a session for repeated sweeps.
     */
    evalReal(vars_flat: Float64Array | number[], n_pts: number, params?: Float64Array | number[] | null): Float64Array;
    /**
     * One-call multi-corner × multi-frequency complex SoA sweep.
     *
     * `s_re` / `s_im` are the shared frequency columns (the programme must
     * read exactly one vector input); `param_grid` is corner-major
     * `n_corners * numParams`; every output is `n_corners * n_freq`.
     * Returns `[re_out0, im_out0, re_out1, ...]`.
     */
    sweepParamGrid(s_re: Float64Array, s_im: Float64Array, param_grid: Float64Array, n_corners: number): Array<any>;
    /**
     * Diagnostics string.
     */
    toString(): string;
    /**
     * Structured WebGPU descriptor:
     *
     * ```text
     * { shader, precision, workgroupSize, numVars, numParams, numOutputs,
     *   hasParams, bindings: { inputs: 0, outputs: 1, meta: 2, params: 3|null } }
     * ```
     */
    wgslDescriptor(precision?: string | null): any;
    /**
     * Whether the programme reads per-sweep parameters.
     */
    readonly hasParams: boolean;
    /**
     * Number of flattened three-address instructions.
     */
    readonly numInstructions: number;
    /**
     * Number of fused outputs (`K`).
     */
    readonly numOutputs: number;
    /**
     * Number of per-sweep scalar parameters.
     */
    readonly numParams: number;
    /**
     * Number of per-point vector inputs.
     */
    readonly numVars: number;
}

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
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Declares `sym` positive for subsequent simplification.
     *
     * Must be called before the symbol is first created in this context:
     * symbol attributes are immutable once registered.
     */
    assumePositive(sym: string): void;
    /**
     * Declares `sym` real for subsequent simplification.
     */
    assumeReal(sym: string): void;
    /**
     * Exact leading-order (or `orderKeep`-corrected) asymptotic truncation.
     *
     * `weights` is an array of `[symbol, integer]` pairs.
     */
    asymptoticDominant(expr: ZymExpr, weights: Array<any>, order_keep?: number | null, fold_parallel?: boolean | null): ZymExpr;
    /**
     * Interns an arbitrary-precision decimal/scientific literal.
     */
    bigFloat(s: string, dps: number): ZymExpr;
    /**
     * Forgets every requested assumption.
     */
    clearAssumptions(): void;
    /**
     * Batch-compiles expressions sharing `(vars, params)` with one shared
     * skeleton cache.
     *
     * Returns one `ZymCompiledProgram` per input expression, in order.
     * Available in the `circuit-lite` bundle: it never touches `zym-groebner`
     * or `zym-calculus`.
     */
    compileBatch(exprs: Array<any>, vars: Array<any>, params: Array<any>): Array<any>;
    /**
     * Interns an inexact `f64` leaf.
     */
    floatVal(x: number): ZymExpr;
    /**
     * Returns a fresh symbol named `prefix + n` that cannot collide with any
     * symbol already registered in this context.
     */
    freshSymbol(prefix: string): ZymExpr;
    /**
     * Wraps a context-local raw expression id produced by `ZymExpr.rawId()`.
     *
     * The id is validated against this context's base region before use, so a
     * forged or out-of-range number is a clean `JsError`, never an
     * out-of-bounds arena access.
     */
    fromRawId(id: number): ZymExpr;
    /**
     * Deep-copies an expression (from any context) into this one.
     */
    importExpr(expr: ZymExpr): ZymExpr;
    /**
     * Interns an exact integer from a decimal string / JS number / BigInt.
     */
    integer(value: any): ZymExpr;
    /**
     * Creates an isolated expression universe.
     *
     * `shards` is the arena shard count (default 8, clamped to `1..=64`).
     */
    constructor(shards?: number | null);
    /**
     * `ctx.parallel([a, b, ...])`: `a || b = 1 / (1/a + 1/b)`.
     */
    parallel(exprs: Array<any>): ZymExpr;
    /**
     * Parses LaTeX inside this context.
     */
    parseLatex(text: string, split_multichar_vars?: boolean | null): ZymExpr;
    /**
     * Parses infix text inside this context.
     *
     * `circuit` enables `||` as the parallel operator; `implicitMul` enables
     * `2x` / `(x+1)(x-1)` juxtaposition.
     */
    parse(text: string, circuit?: boolean | null, implicit_mul?: boolean | null): ZymExpr;
    /**
     * Interns the exact rational `num / den`.
     */
    rational(num: any, den: any): ZymExpr;
    /**
     * Error-bounded simplification after generation.
     *
     * Returns `{ expr, report }`; `extraCorners` is optional.
     */
    sagSimplify(expr: ZymExpr, freq_var: ZymExpr, params: Array<any>, nominal: Float64Array, omegas: Float64Array, max_mag_err_db: number | null | undefined, max_phase_err_deg: number | null | undefined, extra_corners: any, fold_parallel?: boolean | null, cancel_common?: boolean | null): any;
    /**
     * Batch-simplifies context-local raw ids, returning raw ids.
     *
     * This is the zero-wrapper fast path for large batches: no `ZymExpr`
     * object is created per input or output. Every id is bounds-checked in
     * Rust first; ids are only meaningful in the context that produced them.
     */
    simplifyExprIds(ids: Uint32Array | number[]): Uint32Array;
    /**
     * DM-decomposed parametric solve with non-degeneracy conditions.
     *
     * Returns one `[assignments, nonDegeneracy]` pair per branch, where
     * `assignments` is an array of `[variable, value]` expression pairs.
     * Available in the `circuit-lite` bundle: it never touches
     * `zym-groebner` or `zym-calculus`.
     */
    solveParametricGuarded(eqs: Array<any>, vars: Array<any>): any;
    /**
     * Solves a parametric (possibly nonlinear) system by triangular
     * elimination.
     *
     * Returns one array of `[variable, value]` expression pairs per branch.
     * Available in the `circuit-lite` bundle: it never touches `zym-groebner`
     * or `zym-calculus`.
     */
    solveParametric(eqs: Array<any>, vars: Array<any>): any;
    /**
     * Lightweight accounting used by the zero-leak audits.
     */
    stats(): any;
    /**
     * Registers one symbol.
     */
    symbol(name: string): ZymExpr;
    /**
     * `ctx.symbols("x y")` → `[x, y]` (always an array in JavaScript).
     */
    symbols(names: string): ZymExpr[];
    /**
     * Diagnostics string, e.g. `<ZymContext #3>`.
     */
    toString(): string;
}

/**
 * A compiled O(1) coupled DC→AC total-derivative adjoint plan.
 */
export class ZymCoupledDcAcAdjointPlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    paramNames(): Array<any>;
    /**
     * Fused Bode loss + VJP: returns `{ losses, dc, acRe, acIm, paramGrads }`.
     */
    solveBodeMseVjp(corners: Float64Array, n_corners: number, omegas: Float64Array, kind: string, targets_re: Float64Array, targets_im: Float64Array | null | undefined, weights: Float64Array | null | undefined, gmin: number): object;
    /**
     * Full total Jacobian: returns `{ dc, acRe, acIm, sensRe, sensIm, magSens }`.
     */
    solveSensitivities(corners: Float64Array, n_corners: number, omegas: Float64Array, magnitude: boolean, gmin: number): object;
    /**
     * Coupled VJP: returns `{ dc, acRe, acIm, paramGrads }`.
     */
    solveVjp(corners: Float64Array, n_corners: number, omegas: Float64Array, ac_cotangents_re: Float64Array, ac_cotangents_im: Float64Array, dc_cotangents: Float64Array | null | undefined, gmin: number): object;
    readonly numNodes: number;
    readonly numParams: number;
    readonly numProbes: number;
}

/**
 * A symbolic expression bound to its [`crate::ZymContext`].
 */
export class ZymExpr {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `self + other`.
     */
    add(other: ZymExpr): ZymExpr;
    /**
     * Partial fractions in `var`.
     */
    apart(_var: ZymExpr): ZymExpr;
    /**
     * Flattened `[numerator, denominator]` with exact cancellation.
     */
    asNumerDenomFlat(): ZymExpr[];
    /**
     * Exact `[numerator, denominator]` decimal strings for rationals.
     */
    asRational(): string[] | undefined;
    /**
     * Splits into `[real, imaginary]` parts.
     */
    asRealImag(): ZymExpr[];
    /**
     * Exact cancellation that bypasses the guards.
     */
    cancelExact(): ZymExpr;
    /**
     * `cancel()` plus the observable guard status.
     */
    cancelWithStatus(): ZymCancelResult;
    /**
     * Cancel common factors in a rational expression.
     */
    cancel(): ZymExpr;
    /**
     * Group terms by powers of `var`.
     */
    collect(_var: ZymExpr): ZymExpr;
    /**
     * Symbolic complex conjugate.
     */
    conjugate(): ZymExpr;
    /**
     * `order`-th derivative with respect to `var` (default 1).
     */
    diff(_var: ZymExpr, order?: number | null): ZymExpr;
    /**
     * `self / other`.
     */
    div(other: ZymExpr): ZymExpr;
    /**
     * Canonical structural equality (same context, same hash-consed id).
     */
    equals(other: ZymExpr): boolean;
    /**
     * Arbitrary-precision evaluation at `dps` decimal digits.
     */
    evalfMp(dps: number, chop?: boolean | null): ZymExpr;
    /**
     * Expand logarithms of products/quotients.
     */
    expandLog(force?: boolean | null): ZymExpr;
    /**
     * Expands `Parallel` into the rational `N / D` form.
     */
    expandParallel(cancel?: boolean | null): ZymExpr;
    /**
     * Expand trigonometric angle sums and small integer multiples.
     */
    expandTrig(): ZymExpr;
    /**
     * Distribute products over sums.
     */
    expand(): ZymExpr;
    /**
     * Exact irreducible factorization `(unit, factors)`.
     */
    factorList(): ZymFactor[];
    /**
     * Factor a polynomial expression.
     */
    factor(): ZymExpr;
    /**
     * Folds nested `parallel(a, b || c)` into one native `Parallel` node.
     */
    foldParallel(): ZymExpr;
    /**
     * Symbols occurring in this expression.
     */
    freeSymbols(): ZymExpr[];
    /**
     * Fu's trigonometric simplifier.
     */
    fu(): ZymExpr;
    /**
     * Content hash of the root node, as a JavaScript `BigInt`.
     */
    hash64(): bigint;
    /**
     * Symbolic imaginary part.
     */
    im(): ZymExpr;
    /**
     * Antiderivative, or the definite integral when both bounds are given.
     */
    integrate(_var: ZymExpr, lo: any, hi: any): ZymExpr;
    /**
     * `true` when structurally zero or zero after `ratNormal()`.
     */
    isZeroSymbolic(): boolean;
    /**
     * One-sided (`"+"` / `"-"`) or two-sided (`"+-"`, default) limit.
     */
    limit(_var: ZymExpr, x0: any, dir?: string | null): ZymExpr;
    /**
     * Combine logarithms.
     */
    logcombine(force?: boolean | null): ZymExpr;
    /**
     * `self * other`.
     */
    mul(other: ZymExpr): ZymExpr;
    /**
     * `-self`.
     */
    neg(): ZymExpr;
    /**
     * Snap floating-point leaves to nearby exact values.
     */
    nsimplify(tol?: number | null): ZymExpr;
    /**
     * `self || other`: `1 / (1/self + 1/other)`.
     */
    parallel(other: ZymExpr): ZymExpr;
    /**
     * Descending polynomial coefficients in `var`.
     */
    polyCoeffs(_var: ZymExpr): ZymExpr[];
    /**
     * `self ** other`.
     */
    pow(other: ZymExpr): ZymExpr;
    /**
     * Denest nested powers.
     */
    powdenest(force?: boolean | null): ZymExpr;
    /**
     * Combine powers with the same base.
     */
    powsimp(force?: boolean | null): ZymExpr;
    /**
     * Rationalise denominators with radicals.
     */
    radsimp(): ZymExpr;
    /**
     * Idempotent rational normal form.
     */
    ratNormal(): ZymExpr;
    /**
     * The context-local numeric id behind this handle.
     *
     * Pair with [`crate::ZymContext::from_raw_id`] and
     * [`crate::ZymContext::simplify_expr_ids`] to process large batches
     * without allocating one JS wrapper per expression. Ids are only valid
     * for the context that produced them.
     */
    rawId(): number;
    /**
     * Symbolic real part.
     */
    re(): ZymExpr;
    /**
     * Refine using the context's assumptions.
     */
    refine(): ZymExpr;
    /**
     * Numerically evaluates a `RootOf` node.
     */
    rootApprox(dps: number): ZymExpr;
    /**
     * `[poly, var, index]` for a `RootOf` node.
     */
    rootOfParts(): ZymRootOfParts | undefined;
    /**
     * Builds `RootOf(poly, var, index)`.
     */
    static rootOf(poly: ZymExpr, _var: ZymExpr, index: number): ZymExpr;
    /**
     * All roots in `var`, aggregated with multiplicity.
     */
    rootsWithMultiplicity(_var: ZymExpr): ZymFactor[];
    /**
     * Expansion through `(var - point)^degree`, without `O(...)`.
     */
    seriesTerms(_var: ZymExpr, x0: any, degree?: number | null): ZymExpr;
    /**
     * Taylor expansion around `x0` (default `0`) up to `order` (default 6).
     */
    series(_var: ZymExpr, x0: any, order?: number | null): ZymExpr;
    /**
     * Stage-1 monotonic normalisation (`zym_rules::simplify_fast`).
     */
    simplifyFast(): ZymExpr;
    /**
     * Full simplifier (`zym_rules::simplify`).
     */
    simplify(): ZymExpr;
    /**
     * Solutions of `self = 0` for `var`.
     */
    solve(_var: ZymExpr): ZymExpr[];
    /**
     * Denest nested square roots.
     */
    sqrtdenest(): ZymExpr;
    /**
     * `self - other`.
     */
    sub(other: ZymExpr): ZymExpr;
    /**
     * Simultaneous substitution: `subs([x, y], [1, z])`.
     */
    subs(vars: Array<any>, vals: Array<any>): ZymExpr;
    /**
     * Closed form of `sum(self, var = lo..hi)`.
     */
    summation(_var: ZymExpr, lo: any, hi: any): ZymExpr;
    /**
     * Compact infix text (no cosmetic spaces around `+`, `-`, `,`).
     */
    toInfixCompact(): string;
    /**
     * Infix text; `circuit` prints `ExtKind::Parallel` as `a || b`.
     */
    toInfix(circuit?: boolean | null, canonical?: boolean | null): string;
    /**
     * LaTeX text (always `\parallel` for parallel nodes).
     */
    toLatex(canonical?: boolean | null): string;
    /**
     * Infix text (same as `toInfix(false, false)`).
     */
    toString(): string;
    /**
     * Combine a sum of fractions over a common denominator.
     */
    together(): ZymExpr;
    /**
     * Trigonometric simplification.
     */
    trigsimp(): ZymExpr;
    /**
     * Exact structural replacement (`Basic.xreplace`) of `from` by `to`.
     */
    xreplace(from: ZymExpr, to: ZymExpr): ZymExpr;
    /**
     * The context that owns this expression.
     */
    readonly context: ZymContext;
}

/**
 * One `(factor/root, multiplicity)` pair.
 */
export class ZymFactor {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly factor: ZymExpr;
    readonly multiplicity: number;
}

/**
 * The `Zym` + Rust-canonical-name (`HarmonicBalancePlan`) spelling of
 * [`ZymHbPlan`].
 */
export class ZymHarmonicBalancePlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Harmonic magnitude in dBm across `rLoad` ohms (default 50).
     */
    harmonicDbm(spectrum: Float64Array, probe: number, harmonic: number, r_load?: number | null): number;
    /**
     * Magnitude and phase (radians) of `harmonic` of MNA unknown `probe`:
     * `[magnitude, phase]`.
     */
    harmonicMagPhase(spectrum: Float64Array, probe: number, harmonic: number): Array<any>;
    paramNames(): Array<any>;
    /**
     * Reconstructs one period of `probe` into `out` (`numSamples` values).
     */
    reconstructWaveformInto(spectrum: Float64Array, probe: number, out: Float64Array): void;
    /**
     * Reconstructs one period of `probe` (`numSamples` values).
     */
    reconstructWaveform(spectrum: Float64Array, probe: number): Float64Array;
    /**
     * `||R(X; p)||_inf` of one spectrum.
     */
    residualInfNorm(spectrum: Float64Array, params: Float64Array): number;
    /**
     * Writes the Harmonic Balance residual `R(X; p)` of one spectrum into
     * `out` (`solutionLen` values).
     */
    residualInto(spectrum: Float64Array, params: Float64Array, out: Float64Array): void;
    /**
     * Writes the `numSamples` sample times of one period into `out`.
     */
    sampleTimesInto(out: Float64Array): void;
    /**
     * Sample times `m / (M f0)` of one period.
     */
    sampleTimes(): Float64Array;
    /**
     * Zero-copy batch solve: `corners` (`nCorners * numParams`) and `out`
     * (`nCorners * solutionLen`) are caller-owned `Float64Array`s. Returns
     * `[converged, failed, fallbackCases, blocks, iterations, residuals,
     * convergedMask, maxResidual, avgIterations]`.
     */
    solveBatchInto(corners: Float64Array, n_corners: number, out: Float64Array): Array<any>;
    /**
     * Exact full probe Jacobian `dX_probe / dp` into caller-owned arrays
     * (zero copy). `outProbes` is `nCorners * probes.length * spectrumLen`;
     * `outSensitivities` is `[corner][probe * spectrumLen][param]`. The
     * corner count is inferred from `outProbes.length`.
     */
    solveBatchSensitivitiesInto(corners: Float64Array, probes: Uint32Array, out_probes: Float64Array, out_sensitivities: Float64Array): Array<any>;
    /**
     * Allocating full probe Jacobian. Returns
     * `[probes, sensitivities, converged, failed]`.
     */
    solveBatchSensitivities(corners: Float64Array, probes: Uint32Array): Array<any>;
    /**
     * Exact frequency-domain adjoint VJP into caller-owned arrays (zero
     * copy). `probes` lists MNA unknowns, `dLoss` is
     * `nCorners * (probes.length * spectrumLen)` cotangents in the packed
     * `[c0, c1, s1, ..., cH, sH]` order; `outProbes` receives the probe
     * spectra and `outParamGrads` the gradients
     * (`nCorners * numParams`). The corner count is inferred from
     * `corners`. Returns the status array (per-corner arrays empty; a corner
     * that did not converge gets NaN rows).
     */
    solveBatchVjpInto(corners: Float64Array, probes: Uint32Array, d_loss: Float64Array, out_probes: Float64Array, out_param_grads: Float64Array): Array<any>;
    /**
     * Allocating adjoint VJP. Returns
     * `[probes, paramGrads, converged, failed]`.
     */
    solveBatchVjp(corners: Float64Array, probes: Uint32Array, d_loss: Float64Array): Array<any>;
    /**
     * Allocating batch solve. Returns
     * `[solutions, converged, failed, fallbackCases, blocks, iterations,
     * residuals, convergedMask, maxResidual, avgIterations]`.
     */
    solveBatch(corners: Float64Array, n_corners: number): Array<any>;
    /**
     * Zero-copy single solve into `out` (`solutionLen` values). Returns the
     * status array of [`ZymHarmonicBalancePlan::solve_batch_into`].
     */
    solveSingleInto(params: Float64Array, out: Float64Array): Array<any>;
    /**
     * Solves one periodic steady state and returns its dense spectrum
     * (`solutionLen` values).
     */
    solveSingle(params: Float64Array): Float64Array;
    /**
     * Warm-started 1-D RF sweep into a caller-owned `out`
     * (`sweepValues.length * solutionLen`). Returns the status array of
     * [`ZymHarmonicBalancePlan::solve_batch_into`].
     */
    solveSweepInto(param_index: number, sweep_values: Float64Array, base_params: Float64Array, out: Float64Array): Array<any>;
    /**
     * Allocating warm-started RF sweep. Returns
     * `[solutions, ...status]`.
     */
    solveSweep(param_index: number, sweep_values: Float64Array, base_params: Float64Array): Array<any>;
    /**
     * Total harmonic distortion of MNA unknown `probe` (NaN without a
     * fundamental).
     */
    thd(spectrum: Float64Array, probe: number): number;
    readonly fill: number;
    readonly fundamental: number;
    readonly isMatrixFree: boolean;
    readonly lanes: number;
    /**
     * `"direct_sparse"` or `"gmres"` (`"auto"` resolves at compile time).
     */
    readonly linearSolver: string;
    readonly numCharges: number;
    readonly numDevices: number;
    readonly numHarmonics: number;
    readonly numParams: number;
    readonly numSamples: number;
    readonly numWaveforms: number;
    readonly slots: number;
    /**
     * Values per corner in a solution, `N * K`.
     */
    readonly solutionLen: number;
    /**
     * Real coefficients per unknown, `K = 2H + 1`.
     */
    readonly spectrumLen: number;
    readonly timeStep: number;
    readonly unknowns: number;
}

/**
 * A compiled Harmonic Balance (periodic steady state) plan.
 *
 * Batch C9's canonical Wasm name. `ZymHarmonicBalancePlan` is the same class
 * under the `Zym` + Rust-canonical-name spelling the rest of the surface
 * follows; both share one generated API (see `hb_plan_api!`).
 */
export class ZymHbPlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Harmonic magnitude in dBm across `rLoad` ohms (default 50).
     */
    harmonicDbm(spectrum: Float64Array, probe: number, harmonic: number, r_load?: number | null): number;
    /**
     * Magnitude and phase (radians) of `harmonic` of MNA unknown `probe`:
     * `[magnitude, phase]`.
     */
    harmonicMagPhase(spectrum: Float64Array, probe: number, harmonic: number): Array<any>;
    paramNames(): Array<any>;
    /**
     * Reconstructs one period of `probe` into `out` (`numSamples` values).
     */
    reconstructWaveformInto(spectrum: Float64Array, probe: number, out: Float64Array): void;
    /**
     * Reconstructs one period of `probe` (`numSamples` values).
     */
    reconstructWaveform(spectrum: Float64Array, probe: number): Float64Array;
    /**
     * `||R(X; p)||_inf` of one spectrum.
     */
    residualInfNorm(spectrum: Float64Array, params: Float64Array): number;
    /**
     * Writes the Harmonic Balance residual `R(X; p)` of one spectrum into
     * `out` (`solutionLen` values).
     */
    residualInto(spectrum: Float64Array, params: Float64Array, out: Float64Array): void;
    /**
     * Writes the `numSamples` sample times of one period into `out`.
     */
    sampleTimesInto(out: Float64Array): void;
    /**
     * Sample times `m / (M f0)` of one period.
     */
    sampleTimes(): Float64Array;
    /**
     * Zero-copy batch solve: `corners` (`nCorners * numParams`) and `out`
     * (`nCorners * solutionLen`) are caller-owned `Float64Array`s. Returns
     * `[converged, failed, fallbackCases, blocks, iterations, residuals,
     * convergedMask, maxResidual, avgIterations]`.
     */
    solveBatchInto(corners: Float64Array, n_corners: number, out: Float64Array): Array<any>;
    /**
     * Exact full probe Jacobian `dX_probe / dp` into caller-owned arrays
     * (zero copy). `outProbes` is `nCorners * probes.length * spectrumLen`;
     * `outSensitivities` is `[corner][probe * spectrumLen][param]`. The
     * corner count is inferred from `outProbes.length`.
     */
    solveBatchSensitivitiesInto(corners: Float64Array, probes: Uint32Array, out_probes: Float64Array, out_sensitivities: Float64Array): Array<any>;
    /**
     * Allocating full probe Jacobian. Returns
     * `[probes, sensitivities, converged, failed]`.
     */
    solveBatchSensitivities(corners: Float64Array, probes: Uint32Array): Array<any>;
    /**
     * Exact frequency-domain adjoint VJP into caller-owned arrays (zero
     * copy). `probes` lists MNA unknowns, `dLoss` is
     * `nCorners * (probes.length * spectrumLen)` cotangents in the packed
     * `[c0, c1, s1, ..., cH, sH]` order; `outProbes` receives the probe
     * spectra and `outParamGrads` the gradients
     * (`nCorners * numParams`). The corner count is inferred from
     * `corners`. Returns the status array (per-corner arrays empty; a corner
     * that did not converge gets NaN rows).
     */
    solveBatchVjpInto(corners: Float64Array, probes: Uint32Array, d_loss: Float64Array, out_probes: Float64Array, out_param_grads: Float64Array): Array<any>;
    /**
     * Allocating adjoint VJP. Returns
     * `[probes, paramGrads, converged, failed]`.
     */
    solveBatchVjp(corners: Float64Array, probes: Uint32Array, d_loss: Float64Array): Array<any>;
    /**
     * Allocating batch solve. Returns
     * `[solutions, converged, failed, fallbackCases, blocks, iterations,
     * residuals, convergedMask, maxResidual, avgIterations]`.
     */
    solveBatch(corners: Float64Array, n_corners: number): Array<any>;
    /**
     * Zero-copy single solve into `out` (`solutionLen` values). Returns the
     * status array of [`ZymHarmonicBalancePlan::solve_batch_into`].
     */
    solveSingleInto(params: Float64Array, out: Float64Array): Array<any>;
    /**
     * Solves one periodic steady state and returns its dense spectrum
     * (`solutionLen` values).
     */
    solveSingle(params: Float64Array): Float64Array;
    /**
     * Warm-started 1-D RF sweep into a caller-owned `out`
     * (`sweepValues.length * solutionLen`). Returns the status array of
     * [`ZymHarmonicBalancePlan::solve_batch_into`].
     */
    solveSweepInto(param_index: number, sweep_values: Float64Array, base_params: Float64Array, out: Float64Array): Array<any>;
    /**
     * Allocating warm-started RF sweep. Returns
     * `[solutions, ...status]`.
     */
    solveSweep(param_index: number, sweep_values: Float64Array, base_params: Float64Array): Array<any>;
    /**
     * Total harmonic distortion of MNA unknown `probe` (NaN without a
     * fundamental).
     */
    thd(spectrum: Float64Array, probe: number): number;
    readonly fill: number;
    readonly fundamental: number;
    readonly isMatrixFree: boolean;
    readonly lanes: number;
    /**
     * `"direct_sparse"` or `"gmres"` (`"auto"` resolves at compile time).
     */
    readonly linearSolver: string;
    readonly numCharges: number;
    readonly numDevices: number;
    readonly numHarmonics: number;
    readonly numParams: number;
    readonly numSamples: number;
    readonly numWaveforms: number;
    readonly slots: number;
    /**
     * Values per corner in a solution, `N * K`.
     */
    readonly solutionLen: number;
    /**
     * Real coefficients per unknown, `K = 2H + 1`.
     */
    readonly spectrumLen: number;
    readonly timeStep: number;
    readonly unknowns: number;
}

/**
 * A dense matrix of arbitrary-precision integers.
 */
export class ZymIntMatrix {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Determinant as a decimal string, or `None` for non-square matrices
     * .
     */
    detText(): string | undefined;
    /**
     * Determinant, or `null` for non-square matrices.
     */
    det(): any;
    /**
     * Element at `(row, col)` as a decimal string.
     */
    getText(row: number, col: number): string;
    /**
     * Element at `(row, col)` as a `BigInt`.
     */
    get(row: number, col: number): bigint;
    /**
     * Hermite normal form plus the unimodular transform.
     */
    hnfParts(): ZymIntMatrix[];
    /**
     * Hermite normal form plus the unimodular transform: `[h, u]`.
     */
    hnf(): Array<any>;
    /**
     * LLL reduction (`delta = 3/4`) of the row basis.
     */
    lllParts(): ZymIntMatrix[];
    /**
     * LLL reduction (`delta = 3/4`) of the row basis: `[basis, transform]`.
     */
    lll(): Array<any>;
    /**
     * `new ZymIntMatrix([[1, 2], [3, 4]])`; entries are numbers, BigInts or
     * decimal strings.
     */
    constructor(rows: Array<any>);
    /**
     * Smith normal form plus the transforms.
     */
    snfParts(): ZymIntMatrix[];
    /**
     * Smith normal form plus the transforms: `[s, u, v]` with `s = u * a * v`.
     */
    snf(): Array<any>;
    /**
     * Diagnostics string.
     */
    toString(): string;
    /**
     * Nested JS array of the entries (each a `BigInt`).
     */
    tolist(): Array<any>;
    /**
     * Number of columns.
     */
    readonly cols: number;
    /**
     * Number of rows.
     */
    readonly rows: number;
    /**
     * `[rows, cols]`.
     */
    readonly shape: Array<any>;
}

/**
 * A dense symbolic matrix.
 */
export class ZymMatrix {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Characteristic polynomial in `var`.
     */
    charpoly(_var: ZymExpr): ZymExpr;
    /**
     * Determinant (square matrices).
     */
    det(): ZymExpr;
    /**
     * Element at `(row, col)`.
     */
    get(row: number, col: number): ZymExpr;
    /**
     * Matrix inverse.
     */
    inv(): ZymMatrix;
    /**
     * `new ZymMatrix([[a, b], [c, d]])`.
     *
     * Entries may be `ZymExpr`s from one context or numbers. When the first
     * entry is an expression its context owns the matrix; otherwise the
     * process-wide default context is used.
     */
    constructor(rows: Array<any>);
    /**
     * Reduced row echelon form plus its pivot columns: `[matrix, pivots]`.
     */
    rref(): Array<any>;
    /**
     * Pivot-guarded solve.
     *
     * Returns `{ solution: ZymMatrix, nonDegeneracy: ZymExpr[] }`, or `null`
     * when the generic system is singular/inconsistent.
     */
    solveGuarded(b: Array<any>): any;
    /**
     * Solves `self @ x = b`; raises when the system is not uniquely solvable.
     */
    solve(b: Array<any>): ZymExpr[];
    /**
     * LaTeX `\left[\begin{matrix} ... \end{matrix}\right]` form.
     */
    toLatex(): string;
    /**
     * Diagnostics string.
     */
    toString(): string;
    /**
     * Nested JS array of the entries.
     */
    tolist(): Array<any>;
    /**
     * Number of columns.
     */
    readonly cols: number;
    /**
     * Number of rows.
     */
    readonly rows: number;
    /**
     * `[rows, cols]`.
     */
    readonly shape: Array<any>;
}

/**
 * A compact integer-node netlist builder.
 */
export class ZymNetlist {
    free(): void;
    [Symbol.dispose](): void;
    addCapacitor(p: number, n: number, val: any): number;
    addCccs(out_p: number, out_n: number, sense_element: number, val: any): number;
    addCcvs(out_p: number, out_n: number, sense_element: number, val: any): number;
    addConductance(p: number, n: number, val: any): number;
    addInductor(p: number, n: number, val: any): number;
    addIsrc(p: number, n: number, val: any): number;
    addMutualInductance(ind_a: number, ind_b: number, coupling: any): number;
    addNode(): number;
    addOpamp(in_p: number, in_n: number, out: number): number;
    addResistor(p: number, n: number, val: any): number;
    addVccs(out_p: number, out_n: number, ctrl_p: number, ctrl_n: number, val: any): number;
    addVcvs(out_p: number, out_n: number, ctrl_p: number, ctrl_n: number, val: any): number;
    addVsrc(p: number, n: number, val: any): number;
    applyValues(values: Float64Array): void;
    /**
     * Compiles the sparse complex AC topology plan.
     */
    compileAcPlan(out_p: number, out_n: number, excitation?: number | null, gmin?: number | null): ZymSparseAcPlan;
    /**
     * `new ZymNetlist(ctx)`.
     */
    constructor(ctx: ZymContext);
    /**
     * Interns a named node (`"0"` / `"gnd"` is the ground).
     */
    node(name: string): number;
    /**
     * Guarded transfer `{ expr, nonDegeneracy }` or `null`.
     */
    solveSymbolicGuarded(out_p: number, out_n: number, freq: ZymExpr, excitation?: ZymExpr | null): any;
    /**
     * Strict symbolic solve; returns every MNA unknown as a `ZymExpr` array.
     *
     * `resistorMode` is `"conductance"` (default) or `"branch"`, matching the
     * Rust `ResistorStamp` and the Python `Netlist.solve_symbolic`.
     */
    solveSymbolic(freq: ZymExpr, resistor_mode?: string | null): Array<any>;
    readonly numBranches: number;
    readonly numElements: number;
    readonly numNodes: number;
    readonly numUnknowns: number;
}

/**
 * A compiled `.noise` analysis with the O(1) coupled DC→noise adjoint.
 */
export class ZymNoisePlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    noiseSourceNames(): Array<any>;
    solveIntegratedNoiseVjp(corners: Float64Array, n_corners: number, freqs: Float64Array, input_referred?: boolean | null, mode?: string | null): Array<any>;
    solveNoiseVjp(corners: Float64Array, n_corners: number, freqs: Float64Array, onoise_cot: Float64Array, inoise_cot: Float64Array, mode?: string | null): Array<any>;
    solveNoise(corners: Float64Array, n_corners: number, freqs: Float64Array, mode?: string | null): Array<any>;
    readonly numNoiseSources: number;
    readonly numParams: number;
}

/**
 * A compiled nonlinear DC / PVT plan.
 */
export class ZymNonlinearDcPlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    linearizeAcPlan(dc_solution: Float64Array, params: Float64Array, out_p: number, out_n: number, excitation?: number | null, gmin?: number | null): ZymSparseAcPlan;
    paramNames(): Array<any>;
    /**
     * Zero-copy batch solve: `corners` (`nCases * numParams`) and `out`
     * (`nCases * unknowns`) are caller-owned `Float64Array`s. Returns the
     * continuation-fallback count.
     */
    solveBatchInto(corners: Float64Array, n_cases: number, out: Float64Array, mode: string): number;
    /**
     * Exact full probe Jacobian. Returns
     * `[probes, sensitivities, failed, maxResidual]`.
     */
    solveBatchSensitivities(corners: Float64Array, probe_nodes: Uint32Array, mode: string): Array<any>;
    /**
     * Exact DC adjoint VJP. Returns
     * `[probes, paramGrads, failed, maxResidual]`.
     */
    solveBatchVjp(corners: Float64Array, probe_nodes: Uint32Array, d_loss_d_probes: Float64Array, mode: string): Array<any>;
    /**
     * `solveBatch(corners, nCases, mode)` →
     * `[solutions, iterations, residuals, failed, fallbackCases]`.
     */
    solveBatch(corners: Float64Array, n_cases: number, mode: string): Array<any>;
    /**
     * Warm-started 1-D sweep into a caller-owned output array.
     */
    solveDcSweepInto(param_index: number, sweep_values: Float64Array, base_params: Float64Array, out: Float64Array, mode: string): number;
    solveSingle(params: Float64Array, mode: string): Float64Array;
    readonly fill: number;
    readonly numDevices: number;
    readonly numOutputs: number;
    readonly numParams: number;
    readonly slots: number;
    readonly unknowns: number;
}

/**
 * A symbolic nonlinear DC netlist builder.
 */
export class ZymNonlinearNetlist {
    free(): void;
    [Symbol.dispose](): void;
    addBjtEbersMoll(c: number, b: number, e: number, is_expr: any, bf_expr: any, br_expr: any, vt_expr: any): number;
    addCapacitor(p: number, n: number, val: any): number;
    addConductance(p: number, n: number, val: any): number;
    /**
     * Diode current plus the full depletion + diffusion charge model.
     * Returns `[diodeIndex, chargeIndex]`.
     */
    addDiodeWithCap(p: number, n: number, is_expr: any, nvt_expr: any, cjo: any, vj: any, m: any, fc: number | null | undefined, tt: any): Array<any>;
    addDiode(p: number, n: number, is_expr: any, nvt_expr: any): number;
    /**
     * Meyer-style multi-terminal gate charge `Q_g(V_gs, V_gd)`.
     */
    addGateCharge(g: number, s: number, d: number, cox: any, vfb: any): number;
    addInductor(p: number, n: number, val: any): number;
    /**
     * SPICE `SIN` current source `iOffset + iAmp * sin(2 pi freq t)` with a
     * symbolic offset / amplitude.
     */
    addIsrcSineExpr(p: number, n: number, i_offset: any, i_amp: any, freq: number): number;
    addIsrc(p: number, n: number, val: any): number;
    /**
     * SPICE junction capacitor (smooth, singularity-free depletion charge).
     */
    addJunctionCap(p: number, n: number, cjo: any, vj: any, m: any, fc?: number | null): number;
    addMosfetSmooth(d: number, g: number, s: number, beta: any, vth: any, lambda: any, v_smooth?: number | null): number;
    addMutualInductance(ind_a: number, ind_b: number, coupling: any): number;
    addNode(): number;
    addNoiseSource(out_p: number, out_n: number, ports: Float64Array, white_psd: any, flicker_coeff: any, ef: number, name: string): number;
    /**
     * Charge-conserving nonlinear capacitance `i = dQ/dt` from `outP` to
     * `outN`, with `Q` written in terms of `ctrlPorts`.
     */
    addNonlinearCharge(out_p: number, out_n: number, ctrl_ports: Array<any>, expr: any): number;
    addNonlinearCurrent(out_p: number, out_n: number, ctrl_ports: Array<any>, expr: any): number;
    /**
     * Registers a per-corner parameter; the returned string is accepted as an
     * element / device value.
     */
    addParam(name: string): string;
    addPmosSmooth(d: number, g: number, s: number, beta: any, vth: any, lambda: any, v_smooth?: number | null): number;
    addResistor(p: number, n: number, val: any): number;
    addSmoothSwitch(out_p: number, out_n: number, ctrl_p: number, ctrl_n: number, ron: any, roff: any, vth: any, v_width: any): number;
    /**
     * SPICE `PULSE` voltage source.
     */
    addVsrcPulse(p: number, n: number, v1: number, v2: number, delay: number, rise: number, fall: number, width: number, period: number): number;
    /**
     * SPICE `SIN` voltage source `vOffset + vAmp * sin(2 pi freq t)` with a
     * symbolic offset / amplitude (a parameter name, a `ZymExpr` or a
     * number), so transient and harmonic-balance plans evaluate them per
     * corner.
     */
    addVsrcSineExpr(p: number, n: number, v_offset: any, v_amp: any, freq: number): number;
    /**
     * SPICE `SIN` voltage source.
     */
    addVsrcSine(p: number, n: number, offset: number, amp: number, freq: number, delay: number, damping: number, phase: number): number;
    addVsrc(p: number, n: number, val: any): number;
    /**
     * Compiles the coupled DC→AC total-derivative adjoint plan.
     */
    compileDcAcAdjointPlan(probes: Uint32Array): ZymCoupledDcAcAdjointPlan;
    compileDcPlan(): ZymNonlinearDcPlan;
    /**
     * [`ZymHbPlan`] under the `Zym` + Rust-canonical-name spelling
     * (`HarmonicBalancePlan`). Same options, same generated API.
     */
    compileHarmonicBalancePlan(f0: number, harmonics: number, options?: object | null): ZymHarmonicBalancePlan;
    /**
     * Compiles the Harmonic Balance (periodic steady state) plan for
     * `harmonics` harmonics of `f0`. `options` (all optional, camelCase):
     * `nSamples`, `linearSolver` (`"auto"` / `"direct_sparse"` /
     * `"gmres"`), `maxIters`, `absTolV`, `relTolV`, `absTolI`, `maxStepV`,
     * `gmin`, `dcWarmStart`, `enableContinuation`, `gmresTol`,
     * `gmresMaxIters`, `mode`.
     */
    compileHbPlan(f0: number, harmonics: number, options?: object | null): ZymHbPlan;
    compileNoisePlan(out_p: number, out_n: number, input_source?: number | null, temp_k?: number | null): ZymNoisePlan;
    /**
     * Compiles the merged transient topology, fused Jacobian and waveform
     * programme once. `ic` is `"zero"`, `"dc"` or `"explicit"`.
     */
    compileTransientPlan(method: string, ic: string, ic_values?: Float64Array | null): ZymNonlinearTransientPlan;
    constructor(ctx: ZymContext);
    node(name: string): number;
    paramNames(): Array<any>;
    /**
     * Interned symbol name a user expression must use for port `j`.
     */
    static portSymbolName(j: number): string;
    readonly numBranches: number;
    readonly numCharges: number;
    readonly numNodes: number;
    readonly numNonlinear: number;
    readonly numParams: number;
    readonly numUnknowns: number;
}

/**
 * A compiled nonlinear transient plan.
 */
export class ZymNonlinearTransientPlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    paramNames(): Array<any>;
    /**
     * Adaptive LTE integration. Returns
     * `[times, [probe0, probe1, ...], acceptedSteps, rejectedSteps, iters]`.
     */
    solveAdaptive(params: Float64Array, t_stop: number, probe_nodes: Uint32Array): Array<any>;
    /**
     * Exact transient discrete-adjoint VJP. Returns
     * `[probes, paramGrads, failed, fallbackSteps, avgIters, maxResidual]`.
     */
    solveFixedStepVjp(corners: Float64Array, t_stop: number, n_steps: number, probe_nodes: Uint32Array, d_loss_d_probes: Float64Array, mode: string): Array<any>;
    /**
     * Zero-copy-in/out fixed-step batch solve. `out` is
     * `nCorners * probes * (nSteps + 1)`. Returns
     * `[converged, failed, fallbackSteps, nanCount, avgIters, maxResidual]`.
     */
    solveFixedStep(corners: Float64Array, t_stop: number, n_steps: number, probe_nodes: Uint32Array, out: Float64Array, mode: string): Array<any>;
    readonly numCapacitors: number;
    readonly numInductors: number;
    readonly numParams: number;
    readonly numWaveforms: number;
    readonly unknowns: number;
}

/**
 * `(poly, var, index)` returned by `rootOfParts()`.
 */
export class ZymRootOfParts {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly index: number;
    readonly poly: ZymExpr;
    readonly var: ZymExpr;
}

/**
 * A compiled sparse complex AC plan.
 */
export class ZymSparseAcPlan {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `sweepCorners(corners, nCorners, omegas)` → `[re, im]` (corner-major).
     */
    sweepCorners(corners: Float64Array, n_corners: number, omegas: Float64Array): Array<any>;
    /**
     * Zero-copy SoA sweep into caller-owned arrays.
     */
    sweepInto(omegas: Float64Array, out_re: Float64Array, out_im: Float64Array): void;
    /**
     * Primal + exact adjoint sensitivities.
     *
     * `elemIndices` is a `Float64Array` of element indices; an empty array
     * selects every element. Returns `[outRe, outIm, sensRe, sensIm]` in
     * element-major order (`sens[k * nFreq + i]`).
     */
    sweepSensitivities(omegas: Float64Array, elem_indices: Float64Array): Array<any>;
    /**
     * `sweep(omegas)` → `[re: Float64Array, im: Float64Array]`.
     */
    sweep(omegas: Float64Array): Array<any>;
    readonly fill: number;
    readonly slots: number;
    readonly unknowns: number;
    readonly valueCount: number;
}

/**
 * A parsed SPICE `.cir` deck.
 */
export class ZymSpiceCircuit {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    analyses(): Array<any>;
    /**
     * Compiles the coupled DC→AC total-derivative adjoint plan.
     */
    compileDcAcAdjointPlan(probes: Uint32Array): ZymCoupledDcAcAdjointPlan;
    /**
     * [`ZymHbPlan`] under the `Zym` + Rust-canonical-name spelling.
     */
    compileHarmonicBalancePlan(f0?: number | null, harmonics?: number | null, options?: object | null): ZymHarmonicBalancePlan;
    /**
     * Compiles the Harmonic Balance plan without moving the netlist out.
     * `f0` and `harmonics` default to the deck's `.hb f0 nharm` directive.
     */
    compileHbPlan(f0?: number | null, harmonics?: number | null, options?: object | null): ZymHbPlan;
    initialConditions(): Array<any>;
    nodeId(name: string): number;
    nodeNames(): Array<any>;
    paramDefault(name: string): number | undefined;
    /**
     * `[[name, default], ...]` aligned with the netlist parameter order.
     */
    paramDefaults(): Array<any>;
    takeNetlist(): ZymNonlinearNetlist;
    /**
     * The flattened netlist.
     *
     * The netlist is moved out of the parsed circuit, so access it once
     * (`const net = circuit.netlist`). Metadata stays available afterwards.
     */
    readonly netlist: ZymNonlinearNetlist;
    readonly numNodes: number;
    readonly numParams: number;
    readonly title: string;
}

/**
 * A pinned [`ZymCompiledProgram`] + linear-memory layout for repeated parameter
 * sweeps (the 60-120 FPS hot path).
 */
export class ZymSweepSession {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Deterministically releases the pinned linear-memory buffers.
     *
     * Idempotent. Every subsequent `run*` call returns a `JsError`.
     */
    close(): void;
    /**
     * Byte offset of the SoA imaginary output block.
     */
    outImPtr(): number;
    /**
     * A fresh view over the SoA imaginary output block.
     */
    outImView(): Float64Array;
    /**
     * Total f64 elements in `outView()` (`numOutputs * varLen()`).
     */
    outLen(): number;
    /**
     * Byte offset of the contiguous output block (`numOutputs * varLen()` f64
     * elements).
     */
    outPtr(): number;
    /**
     * Byte offset of the SoA real output block.
     */
    outRePtr(): number;
    /**
     * A fresh view over the SoA real output block.
     */
    outReView(): Float64Array;
    /**
     * A **fresh** `Float64Array` view over the whole output block
     * (`numOutputs * varLen()` elements, output-major).
     */
    outView(): Float64Array;
    /**
     * A pinned view over the per-sweep imaginary parameters (SoA only).
     */
    paramsImView(): Float64Array;
    /**
     * A pinned view over the per-sweep real parameters.
     *
     * Write values here and call `run()` to avoid even the small
     * argument-marshalling copy of `runParams()`.
     */
    paramsView(): Float64Array;
    /**
     * Re-evaluates the pinned buffers with complex parameters (SoA only).
     */
    runComplexParams(params_re: Float64Array | number[], params_im: Float64Array | number[]): void;
    /**
     * Re-evaluates using the values currently in `paramsView()` /
     * `paramsImView()` with the complex-parameter SoA kernel.
     */
    runComplex(): void;
    /**
     * Re-evaluates the pinned buffers with a new real parameter vector.
     */
    runParams(params: Float64Array | number[]): void;
    /**
     * Re-evaluates using the values currently in `paramsView()`.
     */
    run(): void;
    /**
     * Enables or disables the micro-JIT without recreating the session.
     */
    setJitEnabled(enabled: boolean): void;
    /**
     * Diagnostics string.
     */
    toString(): string;
    /**
     * Byte offset of SoA imaginary input plane `i`.
     */
    varImPtr(i: number): number;
    /**
     * A fresh view over SoA imaginary input plane `i`.
     */
    varImView(i: number): Float64Array;
    /**
     * f64 elements in each plane (so `varView(i)` has this `length`).
     */
    varLen(): number;
    /**
     * Byte offset of input plane `i` inside Wasm linear memory.
     */
    varPtr(i: number): number;
    /**
     * Byte offset of SoA real input plane `i` (alias of `varPtr`).
     */
    varRePtr(i: number): number;
    /**
     * A fresh view over SoA real input plane `i`.
     */
    varReView(i: number): Float64Array;
    /**
     * A **fresh** `Float64Array` view over input plane `i`.
     *
     * Re-fetch after any other Wasm call: a `memory.grow()` detaches the
     * previous view.
     */
    varView(i: number): Float64Array;
    /**
     * Whether `close()` has run.
     */
    readonly closed: boolean;
    /**
     * Whether the current session actually evaluates through the micro-JIT.
     */
    readonly jitActive: boolean;
    /**
     * Number of fused outputs.
     */
    readonly numOutputs: number;
    /**
     * Number of per-sweep parameters.
     */
    readonly numParams: number;
    /**
     * Number of pinned points.
     */
    readonly numPoints: number;
    /**
     * Number of per-point inputs.
     */
    readonly numVars: number;
}

/**
 * `compile([H, dH], [s], [R1, R2, C])`: lowers every output in one fused
 * pass. The programme keeps no arena reference.
 */
export function compile(outputs: any, vars: any, params: any): ZymCompiledProgram;

/**
 * The process-wide default context.
 */
export function defaultContext(): ZymContext;

/**
 * Euler's number in the default context.
 */
export function e(): ZymExpr;

/**
 * The imaginary unit in the default context.
 */
export function i(): ZymExpr;

/**
 * Infinity in the default context.
 */
export function oo(): ZymExpr;

/**
 * `parallel(a, b, ...)` in the default context (or the first argument's
 * context when one is supplied).
 */
export function parallel(exprs: Array<any>): ZymExpr;

/**
 * `parse("x**2 + 1")` in the default context.
 */
export function parse(text: string, circuit?: boolean | null, implicit_mul?: boolean | null): ZymExpr;

/**
 * `parseLatex("\\frac{x}{2}")` in the default context.
 */
export function parseLatex(text: string, split_multichar_vars?: boolean | null): ZymExpr;

/**
 * Parses a SPICE `.cir` deck into a [`ZymSpiceCircuit`].
 */
export function parseSpice(text: string, symbolic_params?: Array<any> | null, temp_k?: number | null): ZymSpiceCircuit;

/**
 * `pi` in the default context.
 */
export function pi(): ZymExpr;

/**
 * `simplifyBatch([e1, e2, ...])`: parallel Stage-1 simplification.
 */
export function simplifyBatch(exprs: Array<any>): ZymExpr[];

/**
 * `symbols("x y")` in the default context (always an array).
 */
export function symbols(names: string): ZymExpr[];

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_zymcancelresult_free: (a: number, b: number) => void;
    readonly __wbg_zymcompiledprogram_free: (a: number, b: number) => void;
    readonly __wbg_zymcontext_free: (a: number, b: number) => void;
    readonly __wbg_zymcoupleddcacadjointplan_free: (a: number, b: number) => void;
    readonly __wbg_zymexpr_free: (a: number, b: number) => void;
    readonly __wbg_zymfactor_free: (a: number, b: number) => void;
    readonly __wbg_zymharmonicbalanceplan_free: (a: number, b: number) => void;
    readonly __wbg_zymhbplan_free: (a: number, b: number) => void;
    readonly __wbg_zymintmatrix_free: (a: number, b: number) => void;
    readonly __wbg_zymmatrix_free: (a: number, b: number) => void;
    readonly __wbg_zymnetlist_free: (a: number, b: number) => void;
    readonly __wbg_zymnoiseplan_free: (a: number, b: number) => void;
    readonly __wbg_zymnonlineardcplan_free: (a: number, b: number) => void;
    readonly __wbg_zymnonlinearnetlist_free: (a: number, b: number) => void;
    readonly __wbg_zymnonlineartransientplan_free: (a: number, b: number) => void;
    readonly __wbg_zymrootofparts_free: (a: number, b: number) => void;
    readonly __wbg_zymsparseacplan_free: (a: number, b: number) => void;
    readonly __wbg_zymspicecircuit_free: (a: number, b: number) => void;
    readonly __wbg_zymsweepsession_free: (a: number, b: number) => void;
    readonly compile: (a: any, b: any, c: any) => [number, number, number];
    readonly defaultContext: () => number;
    readonly e: () => [number, number, number];
    readonly i: () => [number, number, number];
    readonly oo: () => [number, number, number];
    readonly parallel: (a: any) => [number, number, number];
    readonly parse: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly parseLatex: (a: number, b: number, c: number) => [number, number, number];
    readonly parseSpice: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly pi: () => [number, number, number];
    readonly simplifyBatch: (a: any) => [number, number, number, number];
    readonly symbols: (a: number, b: number) => [number, number, number, number];
    readonly zymcancelresult_expr: (a: number) => number;
    readonly zymcancelresult_status: (a: number) => [number, number];
    readonly zymcompiledprogram_createComplexSession: (a: number, b: number) => [number, number, number];
    readonly zymcompiledprogram_createComplexSoaSession: (a: number, b: number) => [number, number, number];
    readonly zymcompiledprogram_createRealSession: (a: number, b: number) => [number, number, number];
    readonly zymcompiledprogram_emitWasm: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly zymcompiledprogram_emitWgsl: (a: number, b: number, c: number) => [number, number, number, number];
    readonly zymcompiledprogram_evalComplex: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly zymcompiledprogram_evalReal: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly zymcompiledprogram_hasParams: (a: number) => number;
    readonly zymcompiledprogram_numInstructions: (a: number) => number;
    readonly zymcompiledprogram_numOutputs: (a: number) => number;
    readonly zymcompiledprogram_numParams: (a: number) => number;
    readonly zymcompiledprogram_numVars: (a: number) => number;
    readonly zymcompiledprogram_sweepParamGrid: (a: number, b: any, c: any, d: any, e: number) => [number, number, number];
    readonly zymcompiledprogram_toString: (a: number) => [number, number];
    readonly zymcompiledprogram_wgslDescriptor: (a: number, b: number, c: number) => [number, number, number];
    readonly zymcontext_assumePositive: (a: number, b: number, c: number) => [number, number];
    readonly zymcontext_assumeReal: (a: number, b: number, c: number) => [number, number];
    readonly zymcontext_asymptoticDominant: (a: number, b: number, c: any, d: number, e: number) => [number, number, number];
    readonly zymcontext_bigFloat: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly zymcontext_clearAssumptions: (a: number) => void;
    readonly zymcontext_compileBatch: (a: number, b: any, c: any, d: any) => [number, number, number];
    readonly zymcontext_floatVal: (a: number, b: number) => [number, number, number];
    readonly zymcontext_freshSymbol: (a: number, b: number, c: number) => [number, number, number];
    readonly zymcontext_fromRawId: (a: number, b: number) => [number, number, number];
    readonly zymcontext_importExpr: (a: number, b: number) => [number, number, number];
    readonly zymcontext_integer: (a: number, b: any) => [number, number, number];
    readonly zymcontext_new: (a: number) => number;
    readonly zymcontext_parallel: (a: number, b: any) => [number, number, number];
    readonly zymcontext_parse: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly zymcontext_parseLatex: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly zymcontext_rational: (a: number, b: any, c: any) => [number, number, number];
    readonly zymcontext_sagSimplify: (a: number, b: number, c: number, d: any, e: any, f: any, g: number, h: number, i: number, j: number, k: any, l: number, m: number) => [number, number, number];
    readonly zymcontext_simplifyExprIds: (a: number, b: number, c: number) => [number, number, number, number];
    readonly zymcontext_solveParametric: (a: number, b: any, c: any) => [number, number, number];
    readonly zymcontext_solveParametricGuarded: (a: number, b: any, c: any) => [number, number, number];
    readonly zymcontext_stats: (a: number) => [number, number, number];
    readonly zymcontext_symbol: (a: number, b: number, c: number) => [number, number, number];
    readonly zymcontext_symbols: (a: number, b: number, c: number) => [number, number, number, number];
    readonly zymcontext_toString: (a: number) => [number, number];
    readonly zymcoupleddcacadjointplan_numNodes: (a: number) => number;
    readonly zymcoupleddcacadjointplan_numParams: (a: number) => number;
    readonly zymcoupleddcacadjointplan_numProbes: (a: number) => number;
    readonly zymcoupleddcacadjointplan_paramNames: (a: number) => any;
    readonly zymcoupleddcacadjointplan_solveBodeMseVjp: (a: number, b: any, c: number, d: any, e: number, f: number, g: any, h: number, i: number, j: number) => [number, number, number];
    readonly zymcoupleddcacadjointplan_solveSensitivities: (a: number, b: any, c: number, d: any, e: number, f: number) => [number, number, number];
    readonly zymcoupleddcacadjointplan_solveVjp: (a: number, b: any, c: number, d: any, e: any, f: any, g: number, h: number) => [number, number, number];
    readonly zymexpr_add: (a: number, b: number) => [number, number, number];
    readonly zymexpr_apart: (a: number, b: number) => [number, number, number];
    readonly zymexpr_asNumerDenomFlat: (a: number) => [number, number, number, number];
    readonly zymexpr_asRational: (a: number) => [number, number, number, number];
    readonly zymexpr_asRealImag: (a: number) => [number, number, number, number];
    readonly zymexpr_cancel: (a: number) => [number, number, number];
    readonly zymexpr_cancelExact: (a: number) => [number, number, number];
    readonly zymexpr_cancelWithStatus: (a: number) => [number, number, number];
    readonly zymexpr_collect: (a: number, b: number) => [number, number, number];
    readonly zymexpr_conjugate: (a: number) => [number, number, number];
    readonly zymexpr_context: (a: number) => number;
    readonly zymexpr_diff: (a: number, b: number, c: number) => [number, number, number];
    readonly zymexpr_div: (a: number, b: number) => [number, number, number];
    readonly zymexpr_equals: (a: number, b: number) => [number, number, number];
    readonly zymexpr_evalfMp: (a: number, b: number, c: number) => [number, number, number];
    readonly zymexpr_expand: (a: number) => [number, number, number];
    readonly zymexpr_expandLog: (a: number, b: number) => [number, number, number];
    readonly zymexpr_expandParallel: (a: number, b: number) => [number, number, number];
    readonly zymexpr_expandTrig: (a: number) => [number, number, number];
    readonly zymexpr_factor: (a: number) => [number, number, number];
    readonly zymexpr_factorList: (a: number) => [number, number, number, number];
    readonly zymexpr_foldParallel: (a: number) => [number, number, number];
    readonly zymexpr_freeSymbols: (a: number) => [number, number, number, number];
    readonly zymexpr_fu: (a: number) => [number, number, number];
    readonly zymexpr_hash64: (a: number) => [number, number, number];
    readonly zymexpr_im: (a: number) => [number, number, number];
    readonly zymexpr_integrate: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly zymexpr_isZeroSymbolic: (a: number) => [number, number, number];
    readonly zymexpr_limit: (a: number, b: number, c: any, d: number, e: number) => [number, number, number];
    readonly zymexpr_logcombine: (a: number, b: number) => [number, number, number];
    readonly zymexpr_mul: (a: number, b: number) => [number, number, number];
    readonly zymexpr_neg: (a: number) => [number, number, number];
    readonly zymexpr_nsimplify: (a: number, b: number, c: number) => [number, number, number];
    readonly zymexpr_parallel: (a: number, b: number) => [number, number, number];
    readonly zymexpr_polyCoeffs: (a: number, b: number) => [number, number, number, number];
    readonly zymexpr_pow: (a: number, b: number) => [number, number, number];
    readonly zymexpr_powdenest: (a: number, b: number) => [number, number, number];
    readonly zymexpr_powsimp: (a: number, b: number) => [number, number, number];
    readonly zymexpr_radsimp: (a: number) => [number, number, number];
    readonly zymexpr_ratNormal: (a: number) => [number, number, number];
    readonly zymexpr_rawId: (a: number) => number;
    readonly zymexpr_re: (a: number) => [number, number, number];
    readonly zymexpr_refine: (a: number) => [number, number, number];
    readonly zymexpr_rootApprox: (a: number, b: number) => [number, number, number];
    readonly zymexpr_rootOf: (a: number, b: number, c: number) => [number, number, number];
    readonly zymexpr_rootOfParts: (a: number) => [number, number, number];
    readonly zymexpr_rootsWithMultiplicity: (a: number, b: number) => [number, number, number, number];
    readonly zymexpr_series: (a: number, b: number, c: any, d: number) => [number, number, number];
    readonly zymexpr_seriesTerms: (a: number, b: number, c: any, d: number) => [number, number, number];
    readonly zymexpr_simplify: (a: number) => [number, number, number];
    readonly zymexpr_simplifyFast: (a: number) => [number, number, number];
    readonly zymexpr_solve: (a: number, b: number) => [number, number, number, number];
    readonly zymexpr_sqrtdenest: (a: number) => [number, number, number];
    readonly zymexpr_sub: (a: number, b: number) => [number, number, number];
    readonly zymexpr_subs: (a: number, b: any, c: any) => [number, number, number];
    readonly zymexpr_summation: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly zymexpr_toInfix: (a: number, b: number, c: number) => [number, number, number, number];
    readonly zymexpr_toInfixCompact: (a: number) => [number, number, number, number];
    readonly zymexpr_toLatex: (a: number, b: number) => [number, number, number, number];
    readonly zymexpr_toString: (a: number) => [number, number, number, number];
    readonly zymexpr_together: (a: number) => [number, number, number];
    readonly zymexpr_trigsimp: (a: number) => [number, number, number];
    readonly zymexpr_xreplace: (a: number, b: number, c: number) => [number, number, number];
    readonly zymfactor_factor: (a: number) => number;
    readonly zymfactor_multiplicity: (a: number) => number;
    readonly zymharmonicbalanceplan_fill: (a: number) => number;
    readonly zymharmonicbalanceplan_fundamental: (a: number) => number;
    readonly zymharmonicbalanceplan_harmonicDbm: (a: number, b: any, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly zymharmonicbalanceplan_harmonicMagPhase: (a: number, b: any, c: number, d: number) => [number, number, number];
    readonly zymharmonicbalanceplan_isMatrixFree: (a: number) => number;
    readonly zymharmonicbalanceplan_lanes: (a: number) => number;
    readonly zymharmonicbalanceplan_linearSolver: (a: number) => [number, number];
    readonly zymharmonicbalanceplan_numCharges: (a: number) => number;
    readonly zymharmonicbalanceplan_numDevices: (a: number) => number;
    readonly zymharmonicbalanceplan_numHarmonics: (a: number) => number;
    readonly zymharmonicbalanceplan_numParams: (a: number) => number;
    readonly zymharmonicbalanceplan_numSamples: (a: number) => number;
    readonly zymharmonicbalanceplan_numWaveforms: (a: number) => number;
    readonly zymharmonicbalanceplan_paramNames: (a: number) => any;
    readonly zymharmonicbalanceplan_reconstructWaveform: (a: number, b: any, c: number) => [number, number, number];
    readonly zymharmonicbalanceplan_reconstructWaveformInto: (a: number, b: any, c: number, d: any) => [number, number];
    readonly zymharmonicbalanceplan_residualInfNorm: (a: number, b: any, c: any) => [number, number, number];
    readonly zymharmonicbalanceplan_residualInto: (a: number, b: any, c: any, d: any) => [number, number];
    readonly zymharmonicbalanceplan_sampleTimes: (a: number) => any;
    readonly zymharmonicbalanceplan_sampleTimesInto: (a: number, b: any) => [number, number];
    readonly zymharmonicbalanceplan_slots: (a: number) => number;
    readonly zymharmonicbalanceplan_solutionLen: (a: number) => number;
    readonly zymharmonicbalanceplan_solveBatch: (a: number, b: any, c: number) => [number, number, number];
    readonly zymharmonicbalanceplan_solveBatchInto: (a: number, b: any, c: number, d: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveBatchSensitivities: (a: number, b: any, c: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveBatchSensitivitiesInto: (a: number, b: any, c: any, d: any, e: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveBatchVjp: (a: number, b: any, c: any, d: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveBatchVjpInto: (a: number, b: any, c: any, d: any, e: any, f: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveSingle: (a: number, b: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveSingleInto: (a: number, b: any, c: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveSweep: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly zymharmonicbalanceplan_solveSweepInto: (a: number, b: number, c: any, d: any, e: any) => [number, number, number];
    readonly zymharmonicbalanceplan_spectrumLen: (a: number) => number;
    readonly zymharmonicbalanceplan_thd: (a: number, b: any, c: number) => [number, number, number];
    readonly zymharmonicbalanceplan_timeStep: (a: number) => number;
    readonly zymharmonicbalanceplan_unknowns: (a: number) => number;
    readonly zymhbplan_fill: (a: number) => number;
    readonly zymhbplan_fundamental: (a: number) => number;
    readonly zymhbplan_harmonicDbm: (a: number, b: any, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly zymhbplan_harmonicMagPhase: (a: number, b: any, c: number, d: number) => [number, number, number];
    readonly zymhbplan_isMatrixFree: (a: number) => number;
    readonly zymhbplan_lanes: (a: number) => number;
    readonly zymhbplan_linearSolver: (a: number) => [number, number];
    readonly zymhbplan_numCharges: (a: number) => number;
    readonly zymhbplan_numDevices: (a: number) => number;
    readonly zymhbplan_numHarmonics: (a: number) => number;
    readonly zymhbplan_numParams: (a: number) => number;
    readonly zymhbplan_numSamples: (a: number) => number;
    readonly zymhbplan_numWaveforms: (a: number) => number;
    readonly zymhbplan_paramNames: (a: number) => any;
    readonly zymhbplan_reconstructWaveform: (a: number, b: any, c: number) => [number, number, number];
    readonly zymhbplan_reconstructWaveformInto: (a: number, b: any, c: number, d: any) => [number, number];
    readonly zymhbplan_residualInfNorm: (a: number, b: any, c: any) => [number, number, number];
    readonly zymhbplan_residualInto: (a: number, b: any, c: any, d: any) => [number, number];
    readonly zymhbplan_sampleTimes: (a: number) => any;
    readonly zymhbplan_sampleTimesInto: (a: number, b: any) => [number, number];
    readonly zymhbplan_slots: (a: number) => number;
    readonly zymhbplan_solutionLen: (a: number) => number;
    readonly zymhbplan_solveBatch: (a: number, b: any, c: number) => [number, number, number];
    readonly zymhbplan_solveBatchInto: (a: number, b: any, c: number, d: any) => [number, number, number];
    readonly zymhbplan_solveBatchSensitivities: (a: number, b: any, c: any) => [number, number, number];
    readonly zymhbplan_solveBatchSensitivitiesInto: (a: number, b: any, c: any, d: any, e: any) => [number, number, number];
    readonly zymhbplan_solveBatchVjp: (a: number, b: any, c: any, d: any) => [number, number, number];
    readonly zymhbplan_solveBatchVjpInto: (a: number, b: any, c: any, d: any, e: any, f: any) => [number, number, number];
    readonly zymhbplan_solveSingle: (a: number, b: any) => [number, number, number];
    readonly zymhbplan_solveSingleInto: (a: number, b: any, c: any) => [number, number, number];
    readonly zymhbplan_solveSweep: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly zymhbplan_solveSweepInto: (a: number, b: number, c: any, d: any, e: any) => [number, number, number];
    readonly zymhbplan_spectrumLen: (a: number) => number;
    readonly zymhbplan_thd: (a: number, b: any, c: number) => [number, number, number];
    readonly zymhbplan_timeStep: (a: number) => number;
    readonly zymhbplan_unknowns: (a: number) => number;
    readonly zymintmatrix_cols: (a: number) => number;
    readonly zymintmatrix_det: (a: number) => [number, number, number];
    readonly zymintmatrix_detText: (a: number) => [number, number];
    readonly zymintmatrix_get: (a: number, b: number, c: number) => [number, number, number];
    readonly zymintmatrix_getText: (a: number, b: number, c: number) => [number, number, number, number];
    readonly zymintmatrix_hnf: (a: number) => any;
    readonly zymintmatrix_hnfParts: (a: number) => [number, number];
    readonly zymintmatrix_lll: (a: number) => [number, number, number];
    readonly zymintmatrix_lllParts: (a: number) => [number, number, number, number];
    readonly zymintmatrix_new: (a: any) => [number, number, number];
    readonly zymintmatrix_rows: (a: number) => number;
    readonly zymintmatrix_shape: (a: number) => any;
    readonly zymintmatrix_snf: (a: number) => any;
    readonly zymintmatrix_snfParts: (a: number) => [number, number];
    readonly zymintmatrix_toString: (a: number) => [number, number];
    readonly zymintmatrix_tolist: (a: number) => [number, number, number];
    readonly zymmatrix_charpoly: (a: number, b: number) => [number, number, number];
    readonly zymmatrix_cols: (a: number) => number;
    readonly zymmatrix_det: (a: number) => [number, number, number];
    readonly zymmatrix_get: (a: number, b: number, c: number) => [number, number, number];
    readonly zymmatrix_inv: (a: number) => [number, number, number];
    readonly zymmatrix_new: (a: any) => [number, number, number];
    readonly zymmatrix_rows: (a: number) => number;
    readonly zymmatrix_rref: (a: number) => [number, number, number];
    readonly zymmatrix_shape: (a: number) => any;
    readonly zymmatrix_solve: (a: number, b: any) => [number, number, number, number];
    readonly zymmatrix_solveGuarded: (a: number, b: any) => [number, number, number];
    readonly zymmatrix_toLatex: (a: number) => [number, number, number, number];
    readonly zymmatrix_toString: (a: number) => [number, number, number, number];
    readonly zymmatrix_tolist: (a: number) => any;
    readonly zymnetlist_addCapacitor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addCccs: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly zymnetlist_addCcvs: (a: number, b: number, c: number, d: number, e: any) => [number, number, number];
    readonly zymnetlist_addConductance: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addInductor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addIsrc: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addMutualInductance: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addNode: (a: number) => number;
    readonly zymnetlist_addOpamp: (a: number, b: number, c: number, d: number) => number;
    readonly zymnetlist_addResistor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_addVccs: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly zymnetlist_addVcvs: (a: number, b: number, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly zymnetlist_addVsrc: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnetlist_applyValues: (a: number, b: any) => [number, number];
    readonly zymnetlist_compileAcPlan: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly zymnetlist_new: (a: number) => number;
    readonly zymnetlist_node: (a: number, b: number, c: number) => number;
    readonly zymnetlist_numBranches: (a: number) => number;
    readonly zymnetlist_numElements: (a: number) => number;
    readonly zymnetlist_numNodes: (a: number) => number;
    readonly zymnetlist_numUnknowns: (a: number) => number;
    readonly zymnetlist_solveSymbolic: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly zymnetlist_solveSymbolicGuarded: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly zymnoiseplan_noiseSourceNames: (a: number) => any;
    readonly zymnoiseplan_numNoiseSources: (a: number) => number;
    readonly zymnoiseplan_numParams: (a: number) => number;
    readonly zymnoiseplan_solveIntegratedNoiseVjp: (a: number, b: any, c: number, d: any, e: number, f: number, g: number) => [number, number, number];
    readonly zymnoiseplan_solveNoise: (a: number, b: any, c: number, d: any, e: number, f: number) => [number, number, number];
    readonly zymnoiseplan_solveNoiseVjp: (a: number, b: any, c: number, d: any, e: any, f: any, g: number, h: number) => [number, number, number];
    readonly zymnonlineardcplan_fill: (a: number) => number;
    readonly zymnonlineardcplan_linearizeAcPlan: (a: number, b: any, c: any, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly zymnonlineardcplan_numDevices: (a: number) => number;
    readonly zymnonlineardcplan_numOutputs: (a: number) => number;
    readonly zymnonlineardcplan_numParams: (a: number) => number;
    readonly zymnonlineardcplan_paramNames: (a: number) => any;
    readonly zymnonlineardcplan_slots: (a: number) => number;
    readonly zymnonlineardcplan_solveBatch: (a: number, b: any, c: number, d: number, e: number) => [number, number, number];
    readonly zymnonlineardcplan_solveBatchInto: (a: number, b: any, c: number, d: any, e: number, f: number) => [number, number, number];
    readonly zymnonlineardcplan_solveBatchSensitivities: (a: number, b: any, c: any, d: number, e: number) => [number, number, number];
    readonly zymnonlineardcplan_solveBatchVjp: (a: number, b: any, c: any, d: any, e: number, f: number) => [number, number, number];
    readonly zymnonlineardcplan_solveDcSweepInto: (a: number, b: number, c: any, d: any, e: any, f: number, g: number) => [number, number, number];
    readonly zymnonlineardcplan_solveSingle: (a: number, b: any, c: number, d: number) => [number, number, number];
    readonly zymnonlineardcplan_unknowns: (a: number) => number;
    readonly zymnonlinearnetlist_addBjtEbersMoll: (a: number, b: number, c: number, d: number, e: any, f: any, g: any, h: any) => [number, number, number];
    readonly zymnonlinearnetlist_addCapacitor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addConductance: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addDiode: (a: number, b: number, c: number, d: any, e: any) => [number, number, number];
    readonly zymnonlinearnetlist_addDiodeWithCap: (a: number, b: number, c: number, d: any, e: any, f: any, g: any, h: any, i: number, j: number, k: any) => [number, number, number];
    readonly zymnonlinearnetlist_addGateCharge: (a: number, b: number, c: number, d: number, e: any, f: any) => [number, number, number];
    readonly zymnonlinearnetlist_addInductor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addIsrc: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addIsrcSineExpr: (a: number, b: number, c: number, d: any, e: any, f: number) => [number, number, number];
    readonly zymnonlinearnetlist_addJunctionCap: (a: number, b: number, c: number, d: any, e: any, f: any, g: number, h: number) => [number, number, number];
    readonly zymnonlinearnetlist_addMosfetSmooth: (a: number, b: number, c: number, d: number, e: any, f: any, g: any, h: number, i: number) => [number, number, number];
    readonly zymnonlinearnetlist_addMutualInductance: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addNode: (a: number) => number;
    readonly zymnonlinearnetlist_addNoiseSource: (a: number, b: number, c: number, d: any, e: any, f: any, g: number, h: number, i: number) => [number, number, number];
    readonly zymnonlinearnetlist_addNonlinearCharge: (a: number, b: number, c: number, d: any, e: any) => [number, number, number];
    readonly zymnonlinearnetlist_addNonlinearCurrent: (a: number, b: number, c: number, d: any, e: any) => [number, number, number];
    readonly zymnonlinearnetlist_addParam: (a: number, b: number, c: number) => [number, number];
    readonly zymnonlinearnetlist_addPmosSmooth: (a: number, b: number, c: number, d: number, e: any, f: any, g: any, h: number, i: number) => [number, number, number];
    readonly zymnonlinearnetlist_addResistor: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addSmoothSwitch: (a: number, b: number, c: number, d: number, e: number, f: any, g: any, h: any, i: any) => [number, number, number];
    readonly zymnonlinearnetlist_addVsrc: (a: number, b: number, c: number, d: any) => [number, number, number];
    readonly zymnonlinearnetlist_addVsrcPulse: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => number;
    readonly zymnonlinearnetlist_addVsrcSine: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly zymnonlinearnetlist_addVsrcSineExpr: (a: number, b: number, c: number, d: any, e: any, f: number) => [number, number, number];
    readonly zymnonlinearnetlist_compileDcAcAdjointPlan: (a: number, b: any) => [number, number, number];
    readonly zymnonlinearnetlist_compileDcPlan: (a: number) => [number, number, number];
    readonly zymnonlinearnetlist_compileHarmonicBalancePlan: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly zymnonlinearnetlist_compileHbPlan: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly zymnonlinearnetlist_compileNoisePlan: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly zymnonlinearnetlist_compileTransientPlan: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly zymnonlinearnetlist_new: (a: number) => number;
    readonly zymnonlinearnetlist_node: (a: number, b: number, c: number) => number;
    readonly zymnonlinearnetlist_numBranches: (a: number) => number;
    readonly zymnonlinearnetlist_numCharges: (a: number) => number;
    readonly zymnonlinearnetlist_numNodes: (a: number) => number;
    readonly zymnonlinearnetlist_numNonlinear: (a: number) => number;
    readonly zymnonlinearnetlist_numParams: (a: number) => number;
    readonly zymnonlinearnetlist_numUnknowns: (a: number) => number;
    readonly zymnonlinearnetlist_paramNames: (a: number) => any;
    readonly zymnonlinearnetlist_portSymbolName: (a: number) => [number, number];
    readonly zymnonlineartransientplan_numCapacitors: (a: number) => number;
    readonly zymnonlineartransientplan_numInductors: (a: number) => number;
    readonly zymnonlineartransientplan_numParams: (a: number) => number;
    readonly zymnonlineartransientplan_numWaveforms: (a: number) => number;
    readonly zymnonlineartransientplan_paramNames: (a: number) => any;
    readonly zymnonlineartransientplan_solveAdaptive: (a: number, b: any, c: number, d: any) => [number, number, number];
    readonly zymnonlineartransientplan_solveFixedStep: (a: number, b: any, c: number, d: number, e: any, f: any, g: number, h: number) => [number, number, number];
    readonly zymnonlineartransientplan_solveFixedStepVjp: (a: number, b: any, c: number, d: number, e: any, f: any, g: number, h: number) => [number, number, number];
    readonly zymnonlineartransientplan_unknowns: (a: number) => number;
    readonly zymrootofparts_index: (a: number) => number;
    readonly zymrootofparts_poly: (a: number) => number;
    readonly zymrootofparts_var: (a: number) => number;
    readonly zymsparseacplan_fill: (a: number) => number;
    readonly zymsparseacplan_slots: (a: number) => number;
    readonly zymsparseacplan_sweep: (a: number, b: any) => [number, number, number];
    readonly zymsparseacplan_sweepCorners: (a: number, b: any, c: number, d: any) => [number, number, number];
    readonly zymsparseacplan_sweepInto: (a: number, b: any, c: any, d: any) => [number, number];
    readonly zymsparseacplan_sweepSensitivities: (a: number, b: any, c: any) => [number, number, number];
    readonly zymsparseacplan_unknowns: (a: number) => number;
    readonly zymsparseacplan_valueCount: (a: number) => number;
    readonly zymspicecircuit_analyses: (a: number) => any;
    readonly zymspicecircuit_compileDcAcAdjointPlan: (a: number, b: any) => [number, number, number];
    readonly zymspicecircuit_compileHarmonicBalancePlan: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly zymspicecircuit_compileHbPlan: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly zymspicecircuit_initialConditions: (a: number) => any;
    readonly zymspicecircuit_netlist: (a: number) => [number, number, number];
    readonly zymspicecircuit_nodeId: (a: number, b: number, c: number) => [number, number, number];
    readonly zymspicecircuit_nodeNames: (a: number) => any;
    readonly zymspicecircuit_numNodes: (a: number) => number;
    readonly zymspicecircuit_numParams: (a: number) => number;
    readonly zymspicecircuit_paramDefault: (a: number, b: number, c: number) => [number, number];
    readonly zymspicecircuit_paramDefaults: (a: number) => any;
    readonly zymspicecircuit_takeNetlist: (a: number) => [number, number, number];
    readonly zymspicecircuit_title: (a: number) => [number, number];
    readonly zymsweepsession_close: (a: number) => void;
    readonly zymsweepsession_closed: (a: number) => number;
    readonly zymsweepsession_jitActive: (a: number) => number;
    readonly zymsweepsession_numOutputs: (a: number) => number;
    readonly zymsweepsession_numParams: (a: number) => number;
    readonly zymsweepsession_numPoints: (a: number) => number;
    readonly zymsweepsession_numVars: (a: number) => number;
    readonly zymsweepsession_outImPtr: (a: number) => [number, number, number];
    readonly zymsweepsession_outImView: (a: number) => [number, number, number];
    readonly zymsweepsession_outLen: (a: number) => number;
    readonly zymsweepsession_outPtr: (a: number) => number;
    readonly zymsweepsession_outRePtr: (a: number) => number;
    readonly zymsweepsession_outReView: (a: number) => any;
    readonly zymsweepsession_outView: (a: number) => any;
    readonly zymsweepsession_paramsImView: (a: number) => [number, number, number];
    readonly zymsweepsession_paramsView: (a: number) => any;
    readonly zymsweepsession_run: (a: number) => [number, number];
    readonly zymsweepsession_runComplex: (a: number) => [number, number];
    readonly zymsweepsession_runComplexParams: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly zymsweepsession_runParams: (a: number, b: number, c: number) => [number, number];
    readonly zymsweepsession_setJitEnabled: (a: number, b: number) => void;
    readonly zymsweepsession_toString: (a: number) => [number, number];
    readonly zymsweepsession_varImPtr: (a: number, b: number) => [number, number, number];
    readonly zymsweepsession_varImView: (a: number, b: number) => [number, number, number];
    readonly zymsweepsession_varLen: (a: number) => number;
    readonly zymsweepsession_varPtr: (a: number, b: number) => [number, number, number];
    readonly zymsweepsession_varRePtr: (a: number, b: number) => [number, number, number];
    readonly zymsweepsession_varReView: (a: number, b: number) => [number, number, number];
    readonly zymsweepsession_varView: (a: number, b: number) => [number, number, number];
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
