# What does a quantum walk buy a course scheduler?

I wanted to know what would happen if I gave a quantum algorithm the same partial timetables that my classical solver explores. I chose a small enough example to inspect each decision. My example combines IFT 2125 and IFT 3155 with IFT 2905 and IFT 1015. It is a timing experiment. It would make little sense as a recommended sequence of courses given the prerequisites.

## The data

The planner reads a snapshot of 19 courses from the [UdeM catalogue](https://admission.umontreal.ca/cours-et-horaires/cours/ift-3155/). Each course in winter.json includes its source URL, credits and any published prerequisite text. I expanded the Winter 2027 date ranges on their stated weekdays. Classes ending at 11 h 29 occupy time up to 11 h 30. I paired each lecture with one numbered section sharing its initial letter when available. An unassigned meeting could create false availability, so I excluded MAT 1600.

The second example uses the [DIRO major planner](https://www.iro.umontreal.ca/~miloszro/conseiller_pedagogique/planner/117520.html). Its 2023 winter-entry template lists IFT 1005, 1015, 1065 and 1215, plus a block Y or free elective. The four named courses yield four section combinations. All fit. To see what changes the answer, reserve Thursday. Every IFT 1015 practical meets on Thursday. The elective remains open.

This is a snapshot for exploration. The solver does not verify enrolment eligibility, open seats, campus travel, cancelled classes, holidays, examinations or official section associations. The programme blocks are archival guidance. Confirm your programme year and final timetable with UdeM.

## A tree of decisions

The solver orders courses by domain size, then branches on each section. I retain rejected attempts as leaves. I postpone testing maximum gaps until the last course because adding a class can fill a gap. The algorithms example yields eight possible complete assignments, four solutions and 13 vertices including the root. Depth-first search visits seven vertices to find its first solution.

## The walk

I implemented [Montanaro’s Algorithm 2](https://arxiv.org/abs/1509.02374) and the subsequent subtree search in a real-amplitude simulator. At an unmarked vertex I reflect about the orthogonal complement of the uniform vector on that vertex and its children. At the root each child has weight √n relative to the root, where n bounds depth. Marked vertices use the identity. Alternating the even and odd reflections gives U = Rᵦ Rₐ.

With M the next power of two at least 8√(Tn), the probability of observing phase bin zero equals the squared norm of the mean of Uᵗ applied to the root for t from 0 through M − 1. The simulator computes this Fourier component directly. Bagl checks it by repeated matrix squaring on trees of at most 32 vertices, using the same generated operator. Both give 0.592649387755 on the example. This probability describes one detection trial, not the chance of selecting a particular timetable.

I sample 256 trials per detection with seed 3155 and accept at 96 or more hits. The default root yields 155. The algorithm tests child subtrees and checks the final leaf. It can err. These finite parameters are experimental choices. I used exact subtree sizes from the materialised tree, so the simulation already pays the classical cost of building it.

## Measuring the cost

Four detections to recover one example timetable correspond to 56,320 controlled walk applications across all repetitions. The simulated probability distribution is reused for repeated samples. Neither that count nor the number of classical vertices measures wall time on quantum hardware.

In a synthetic stress test the final course has two choices that both clash with a fixed commitment. With 12 courses the fixed-order tree has 8,191 vertices. One trial uses 4,095 walk steps, but the 256 trials require 1,048,320. Each walk step would also require reversible constraint evaluation and neighbourhood construction. Testing the constrained course first lets the classical solver reject both choices immediately. These examples provide no practical quantum speedup.

## Reproduction

From the quantum frontend with Node 22.18 or newer, run `node scripts/walk.mjs`. It compares all nonempty groups of up to four of the 19 courses plus 288 preference settings with independent Cartesian enumeration. It checks norm preservation, phase separation and recovered leaves. Run `node scripts/export-walk.mjs` to recreate the benchmark JSON and winter.bagl. The CSP planner folder supplies the shared TypeScript solver, the data importer (Python with lxml) and build script (esbuild). Copy refreshed planner.ts and winter.json into the quantum frontend's src/components before rebuilding.
