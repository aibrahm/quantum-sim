# Can a quantum computer schedule my exams faster?

I took IFT 3155 with Gilles Brassard and studied algorithms in IFT 2125. A question that connects the two courses is what it means to search faster. Suppose I have a list of exam conflicts. If I can test a whole timetable in one step, how many steps will it take to find one that works? And if I can read the list of conflicts myself, why would I ever guess a whole timetable?

## Six exams and two sessions

I started with a synthetic example small enough to check by hand. Exams A and B share students, as do B and C, C and D, D and E, and E and F. Anyone taking both exams in a pair needs them in separate sessions. I put A in the morning. Swapping the two sessions preserves every conflict, so this choice removes a symmetry. Five binary choices remain. Of the 32 possible timetables, exactly one works.

The browser version of CSP Solver gives each exam a set of available sessions. It picks the exam with the fewest legal choices and backtracks when a choice leaves another exam without a session. For this chain, fixing A forces every other choice. A separate graph traversal in the simulator checks the same answer by alternating the two sessions along each edge. Both methods put A, C and E in the morning.

## Building the test in Bagl

I wanted the quantum circuit to receive the same rules as the classical solver. Giving it the winning timetable would skip the interesting part. Each conflict is an XOR of the two exam bits. A schedule works when all those XORs equal one. The compiler in the simulator translates that conjunction into phase rotations. Bagl executes the generated gates. Only after simulation do I enumerate valid timetables to check how much probability the circuit assigned to them.

For m Boolean tests, their AND equals the sum of all nonempty subset parities, each weighted by (−1)^(subset size + 1) / 2^(m−1). Each parity is itself an XOR of exam bits. I merge equal masks, accumulate each XOR with controlled X gates and apply a Z rotation by π times its weight. This marks each valid timetable with a minus sign up to global phase. Gray ordering lets successive rotations reuse partial XORs. This synthesis can grow exponentially and is practical here because the example is small.

## Four iterations, then stop

For M valid answers among N candidates, write θ = arcsin √(M/N). After k Grover iterations the success probability is sin²((2k+1)θ). With M = 1 and N = 32, four iterations give 99.9182%. A fifth brings it down to 85.9637%. If I remove the conflict between E and F, either session works for F. The first peak moves earlier. Picking the best iteration using M assumes information that a realistic scheduler may lack.

The four-iteration circuit uses 573 gates including 240 controlled X gates. I count four coherent oracle calls plus a final classical check of the measured candidate. Five distinct random guesses find the one answer with probability 5/32, or 15.625%. This comparison counts opportunities to query a feasibility test. Coherent queries and ordinary checks have very different physical costs. The simulation computes the full distribution on a classical computer.

## What the comparison leaves out

The graph traversal inspects ten directed neighbour entries and solves the chain exactly. A neighbour inspection is much cheaper than evaluating a complete timetable. Two-colouring takes linear time in the vertices and edges. Adding the A–C edge creates a triangle, and the classical solver proves that two sessions cannot suffice. A failed quantum measurement alone cannot prove infeasibility. The example shows why the information available to each algorithm matters when interpreting a speedup.

## The next experiment

[Brassard, Høyer, Mosca and Tapp](https://arxiv.org/abs/quant-ph/0005055) give the amplitude amplification result behind this experiment. For initial success probability a, the expected number of uses of the preparation procedure and its inverse scales as 1/√a, compared with 1/a independent attempts. The simulator implements the uniform Grover case.

[Montanaro's quantum walk algorithm](https://arxiv.org/abs/1509.02374) suggests a more informative comparison for larger timetables. Give each course several possible sections, include unavailable periods and instrument the CSP solver to record its tree of partial assignments. Measure how many vertices T remain after pruning. A quantum walk can exploit the tree, with a bound involving √T and additional factors in the variable count. The next question is whether those factors and the cost of reversible constraint checks absorb the saving. This walk remains a proposed experiment.

## Verification

Run `node --experimental-strip-types scripts/search.mjs` from the quantum frontend using Node 22.18 or later. It checks all 32 probabilities for each of 64 conflict masks and seven iteration counts. Run `node scripts/test-demo.mjs` from CSP Solver for the classical tests. The matching Bagl example is `examples/timetable.bagl`.
