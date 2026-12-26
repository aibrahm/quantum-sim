# When does correcting phase flips help?

At 0.20 Å, even a perfectly calibrated correction increases predicted root mean square error from 7.54 to 8.00 mHa. At 1.50 Å, the same correction lowers simulated RMSE from 26.42 to 9.08 mHa. The first sampled distance where the predicted RMSE favours correction is 0.50 Å. This crossover depends on the noise model and budget.

![Predicted RMSE and measurements](noise-sweep.png)

## Reproduce

From the frontend directory or the extracted experiment folder, use Node 22.18+ and Python with matplotlib.

```sh
node --experimental-strip-types scripts/noise.mjs > noise.csv
python scripts/noise_plot.py
```

The script checks the Bagl probability vectors and estimator limits against analytic Pauli expectations for five noise settings at each of the 54 distances in Table I of [O’Malley et al. (2016)](https://doi.org/10.1103/PhysRevX.6.031007). It then runs 500 simulated trials per distance, reusing seed 3155 across distances and calibrations to pair the comparisons. Each trial spends 1,000 shots per basis. The dots across distances are therefore correlated. The plotted lines come from a separate calculation in Python.

## Derivation

Write A = z₀ − z₁, B = xx + yy and D = hypot(A,B) for the tabulated coefficients. In the odd sector the ground energy is g − zz − D. We use the analytic minimiser to isolate measurement error. Independent X and Z faults affect qubit zero after preparation with probabilities 0.06 and p = 0.08. Rejecting ZZ = +1 removes every X fault. A Z fault survives and attenuates the XX expectation. The Bell analyser measures XX and ZZ jointly, with YY = −XX·ZZ.

For retained shots the means of Z₀ and XX are −u = −A/D and −v = −(1−2p)B/D. Let s = 1/(1−2q) for assumed phase rate q. Choosing q = 0 gives parity filtering alone. The estimator is g − zz + A mean(Z₀) + s B mean(XX). Its bias is B(B/D − sv). Conditional on retaining at least one shot in each basis, its variance is

    E[1/K | K>0] × [A²(1−u²) + s²B²(1−v²)]

where K is binomial with 1,000 attempts and retention probability 0.94. The two bases use independent samples. Squaring the bias and adding this variance gives the mean squared error. Correct calibration cancels the bias but increases the second variance term. At short bonds B/D is small enough that the variance penalty dominates.

## Scope

These results describe a rounded two-qubit Hamiltonian with ideal gates and readout outside the specified channel. Calibration is supplied at no shot cost. The model excludes correlated faults, noisy measurement rotations, optimisation error and hardware drift. The QASM downloads contain the ideal circuits. No hardware jobs were submitted.
