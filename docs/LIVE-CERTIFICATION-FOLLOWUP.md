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

## Still open
1. **Rhode Island and Towson soccer:** a conference tournament game is taken from ESPN's
   scoreboard (not the official site), so the check rejects it. At Rhode Island, the Atlantic 10
   tournament game also appears more than once ("vs Atlantic 10 Tournament" and "vs Davidson" on
   Nov 6 and Nov 7).
2. **Bethune-Cookman football:** empty feed that isn't confirmed as an empty schedule.
3. **Weekly full isolation (Dec 15):** "Kansas City Volleyball changed after loading North Dakota
   State Volleyball". Not reproducible on Dec 16 (the same before and after), likely a cache
   refresh between calls. Watch the next Monday run.
4. Optional: GitHub warns that actions/checkout@v4 and setup-node@v4 run on deprecated Node 20.
