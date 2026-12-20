# Gate 3 · One bare-query blind visit

Run **one** fresh, isolated session with zero builder history, zero checklists, and zero pre-loaded scenario stories.

## Structural isolation (`{query, url}` only)

Generate the brief via `studio/adjudicate.py` so story contamination (Wrench #1 / Lesson #4) is impossible by construction:

```sh
python3 ../browser-tools/studio/adjudicate.py brief \
  --query "3d printing cost calculator" \
  --url "http://localhost:4777/dev/howmuchshouldichargefor.com/live/3d-printing-cost-calculator.html"
```

The brief schema accepts and emits **ONLY** `query` and `url` — never a persona, batch size, dollar target, pre-loaded example story, or expected answer.

## Visit flow

1. **Untouched arrival:** Open the URL at the target viewport (phone or desktop). Before tapping or scrolling, state your first reaction in your own words, what you think the page is asking you to do first, and what you expect to happen when you do it.
2. **Real attempt:** Try using the page as someone who just ran that search. Stop or leave whenever you would in real life. Record the exact first hesitation, surprise, or contradiction.
3. **After leaving:** With the page closed, state:
   - What answer or output you would act on (and what you would send, if anything)
   - What still feels unresolved or confusing
   - Whether you are done or would go back to Google (and the exact next search, if any)

## Optional handoff / return check

When a tool produces a message for someone else (a quote, text, or slip) or saves work to return to later:
- Show **only** the outgoing text and the recipient's role to check whether they can say yes, counter on a named line, or ask one specific question.
- Reopen the saved link/browser state (using `phone.mjs` if testing localStorage) and apply one realistic scope change without starting over.

Label every Gate 3 run honestly as a simulation or a real human session. Fix consequential misunderstandings at the source and re-test on a fresh session.
