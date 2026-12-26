# Two measurement bases for hydrogen

The browser experiment uses the 54 distances and the first six Hamiltonian coefficients after R in Table I of [O’Malley et al., Phys. Rev. X 6, 031007 (2016)](https://arxiv.org/abs/1512.06860). All reported energies refer to this rounded effective model. The browser reads the table directly. The older Python helper that interpolates a simplified Hamiltonian is independent of this experiment.

## Reproduce

From the frontend directory with Node 22.18 or newer, run

```sh
node --experimental-strip-types scripts/hydrogen.mjs > sweep.json
node --experimental-strip-types scripts/measure.mjs sweep.json > measurements.csv
```

The scripts use only Node and the included Bagl browser compiler. The compiler is built in the sibling Bagl repository with `dune build --profile release js/bagl_js.bc.js`. Copy that output into `frontend/public/bagl-runtime/bagl.js` to update the runtime. The measured counts depend on the seeded generator in this compiler build.

In the full simulator checkout run `python -m pytest tests/test_hydrogen_table.py` from backend with its requirements installed. This compares the Python UCCSD circuit against a full eigendecomposition and the analytic energy at four angles for each distance. The browser script independently compares each Bagl energy, shifted derivative and angle update against the analytic expressions.

## Method

Qubit 0 is the low bit. X(0), Ry(θ,1), CX(1,0) produce cos(θ/2)|01⟩ + sin(θ/2)|10⟩. The energy in this sector is a − d cos θ + b sin θ, with a = g₀ − g₃, d = g₁ − g₂ and b = g₄ + g₅. Bagl calculates each of the five nonconstant Pauli expectations, evaluates the energy at θ and θ ± π/2, and returns the energy, parameter-shift derivative and next angle. Each run starts at zero and uses a fixed learning rate 0.8/√(d²+b²). Stop when the absolute derivative falls below 10⁻⁸ or fail after 32 updates. The exact reference is the smaller of the two parity-block minima.

For the separate sampling study the optimised state is fixed. For each allocation we use fresh preparations for Z₀ and for XX (Hadamards then parity). The estimator is a + d mean(Z₀) + b mean(XX). We compare 1,000 shots in each group with a split proportional to d and b, rounded to the nearest integer. Each of six conditions gets 500 batches with disjoint seed pairs. RMSE uses the exact ground energy and the divisor 500. Bias is the mean signed error. Results are in millihartree.

The reduction assumes exact odd parity and ideal gates. Noise that populates the even sector invalidates the two-observable reduction. No hardware, noisy optimisation or advantage over classical diagonalisation is claimed.
