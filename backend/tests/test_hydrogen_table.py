"""Check the browser's O'Malley Table I data against the Python circuit."""
import json
from pathlib import Path
import numpy as np
from quantum_simulator.algorithms.vqe import (
    PauliHamiltonian, PauliTerm, measure_expectation, uccsd_ansatz,
)


def test_hydrogen_curve():
    grid = Path(__file__).resolve().parents[2] / "frontend/src/components/hydrogen.json"
    rows = json.loads(grid.read_text())
    assert len(rows) == 54
    for i, (r, g, z0, z1, zz, xx, yy) in enumerate(rows):
        assert r == (20 + 5*i)/100
        ham = PauliHamiltonian([
            PauliTerm(c, op) for c, op in zip(
                [g, z0, z1, zz, xx, yy], ["II", "IZ", "ZI", "ZZ", "XX", "YY"]
            )
        ], 2)

        def energy(theta):
            circuit, _ = uccsd_ansatz(n_qubits=2, params=[theta])
            return measure_expectation(ham, circuit)

        optimum = -np.arctan2(xx+yy, z0-z1)
        assert abs(energy(optimum) - ham.exact_ground_energy()) < 1e-12
        for t in [0, -0.5, -1.2, optimum]:
            predicted = g-zz-(z0-z1)*np.cos(t)+(xx+yy)*np.sin(t)
            assert abs(energy(t)-predicted) < 1e-12
