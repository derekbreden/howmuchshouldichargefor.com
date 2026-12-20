# Gate 2 · Builder's cold walkthrough

Before inviting a blind reader, the builder walks the finished page at **both phone (375px) and desktop (1280px)** widths in sight order, giving the visitor only what has appeared up to that point.

## Element-by-element & input-sequence walk

For every visible heading, picture, label, unit, example, and control:

1. **What did I just make a stranger believe?**
2. **Within 3 seconds, do they know what input to provide first and how to find or estimate it?** (Especially when the trade uses domain units like grams, square feet, or layers — never confront them with a giant pre-computed total before showing what they supply.)
3. **Where did they learn what each control means?** If an internal parameter or secondary feature clutters Screen 1, move it behind progressive disclosure instead of explaining it in prose.
4. **What question did I just put in their head?**

## State, disclaimer, handoff, and return checks

- **Predict, then act:** Predict every click/input, try it, and verify the visual representation, total, breakdown, and outgoing message stay in sync.
- **Boundary inputs:** Try zero, empty/missing values, large values, and changing a private cost while holding the buyer's price fixed.
- **Disclaimers:** Flag any sentence that defends the page's accuracy instead of helping the person decide (`"estimates only"`, `"for informational purposes"`, `"after costs"` at `$0`) and fix the underlying representation or label ([Every disclaimer is a design problem](../README.md#every-disclaimer-is-a-design-problem-to-investigate)).
- **Buyer handoff & return:** Read the exact copied/printed quote with only what the buyer would know (zero private costs, margins, or seller notes). Reopen a saved state or link and verify the person's numbers survive and can handle a one-detail change without starting over.

Fix every defect directly in the interface and re-run Gate 1 before running Gate 3.
