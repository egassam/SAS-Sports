# Live certification follow-up

## 2026-12-16
Owner: "Pick up the live certifications". Answers: "Allow roster fill", "Use last season", "Show with initials".

Fixed (`4.336.0-live-cert`):
- **Featured athletes (71 of the 84 Dec 14 failures):** every school may fill slots with
  official roster profiles. Profiles without a photo show initials. A new season's roster with
  no players yet falls back to last season's (`/roster/<year>`, `/roster/season/<year>`,
  `/roster/<year-1>-<yy>`, `/roster/<year-1>`). `tests/validate-schools.mjs` accepts roster
  profiles for every school.
- **Arkansas scores (3):** the new WMT cards read "L, Loss 26-23" (comma first, winner's score
  first). These are now read, and the W/L decides whose score is whose.
- Checked against a local Worker: all 60 schools that failed on athletes, 708 of 709 feeds
  passed. The one failure is TCU football, which blocks the test machine (403). The live app
  has its 12 games.
- Not a bug: K-State Cross Country "fetch failed" and Kansas City Tennis "aborted" were one-off
  timeouts.

## 2026-12-17
The live run after #661 (run 49850797478): **3,639 of 3,643 feeds passed** (was 3,559). Buffalo
soccer "aborted" was a one-off timeout (10 of 10 passed when checked again). Owner: "Fix them" for
the other three. Fixed (`4.337.0-live-cert-3`):
- **Bethune-Cookman football:** the school's page already shows the 2027 schedule (12 games, none
  this season), so the season filter left nothing. When a sport's page lists no game this season,
  the app now reads the season's own page (`/schedule/2026`; `/schedule/2026-27` for an
  academic-year sport) and uses it if that page has this season's games.
- **Towson soccer:** ESPN's "UNC Wilmington" final had been saved to the finals store beside the
  page's "(1S) UNCW" game. A college final read only from a live scoreboard is no longer stored
  or listed again from the store, and a scoreboard score now joins a schedule with one unlabeled
  team (the women's board was labeled "Women's", the page not).
- **Rhode Island soccer:** the same ESPN-only copy, plus two 0-0 copies of the A-10 game saved
  while it was played (as "Davidson", Nov 6, and "Atlantic 10 Tournament", Nov 7). The page lists
  it once, T 2-2. Those two days of men's soccer rows are retracted in `RETRACTED_FINALS` (an entry
  can now name its team).

## Still open
1. ~~Rhode Island and Towson soccer~~ and ~~Bethune-Cookman football~~: fixed Dec 17 (above);
   confirm on the next live run.
2. **Weekly full isolation (Dec 15):** "Kansas City Volleyball changed after loading North Dakota
   State Volleyball". Not reproducible on Dec 16 (the same before and after), likely a cache
   refresh between calls. Watch the next Monday run.
3. ~~GitHub warns that actions/checkout@v4 and setup-node@v4 run on deprecated Node 20~~: fixed
   Dec 17, both now v7 (Node 24) in every workflow.
