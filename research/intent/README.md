# What did the search leave out?

[Explore the results](index.html) · [Interview notebook](study/index.html)

[![Results for the reserved posts](results.png)](index.html)

## Reproduce the counts

Run `python3 research/intent/build.py` from the checkout. The reader works offline. The builder joins [frozen predictions](predictions.tsv) and [both judgements](readings.tsv) to the last field of the seller summaries in [the original archive](../charge/evidence/). Compare stages separately. Identical post IDs cannot occur twice. A dash records an empty set of choices.

The eleven assignments are in the order of first appearance in the readings. Within each job the initial order followed the sorted source filenames and then line order. One Python random generator seeded with 1812 shuffled each job in succession. Its first half, rounded down, went into discovery. Both groups were restored to archive order within jobs. The post IDs and split saved in the readings are authoritative.

The five ideas for each job from each prompt stay in output order. For judging, concatenate A and B for the first test, A through C for the second. Shuffle within each job in readings order, using one random generator per test seeded with 2026 and 2027 respectively. Label the shuffled ideas with successive letters for both judges, then map the selections back to the stored codes. Counts reproduce the recorded evaluations. New generations and judgements may differ.

The lead selected cases after reading the summaries. This test had no independent human adjudication, separately written answer key or way to identify the same author across posts. All these cases have now been seen. Use new accounts for a further blind comparison. See the [review procedure](../../bars/top-of-the-pole/checks/README.md#what-the-search-leaves-out) for how to reserve them.
