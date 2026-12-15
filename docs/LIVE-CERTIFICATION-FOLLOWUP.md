# Live certification follow-up (saved 2026-12-15, pick up Wednesday 2026-12-16 morning)

## Done
- PR #660 (merged): live certification now runs in batches of 8 schools (40 jobs).
  GitHub refuses a matrix of more than 256 jobs, and with 315 schools the step never
  ran, so every push to main failed from about Nov 23 to Dec 14.
- Manhattan KS "Boys Swim" audit finding: already fixed on main (audit clean 2026-12-14).

## To do
First run after the fix (run 49293837988, 2026-12-14): 3,559 of 3,643 school-sport feeds
passed and 84 failed. These failures were already there but hidden while the step never ran.

1. **Featured athletes (71 failures)**
   - 38 "athlete has no verified Instagram destination"
   - 33 "expected at least 3 verified featured athletes" (31 got 0, 4 got 1, 1 got 2)
   - Start here: find whether it's one shared cause (a reader or verifier change) or each school separately.
2. **Southern Illinois:** 10 failures on its own. Look at it as one school.
3. **Smaller:**
   - 3 "final game is missing its numeric score" (e.g. Arkansas Soccer)
   - 2 "event points outside the official athletics domain" (Rhode Island Soccer, Towson Soccer)
   - 1 "empty feed is not a verified empty schedule"
   - 1 K-State Cross Country "fetch failed", likely a one-time glitch: re-check it.
4. Optional: GitHub warns that actions/checkout@v4 and setup-node@v4 run on deprecated Node 20.
   Not an error yet.

Re-run one batch locally: `node tests/validate-schools.mjs --schools=alabama,tcu`

## Every failing row (run 49293837988)
```
│ 0 │ 'kstate' │ 'Cross Country' │ 'FAIL' │ 'fetch failed' │ │ │ │ │ │
│ 15 │ 'uconn' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 27 │ 'xavier' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 63 │ 'eastern-washington' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 31 │ 'ohio-state' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 16 │ 'alabama' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 18 │ 'alabama' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 63 │ 'ole-miss' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 75 │ 'tennessee' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 69 │ 'tcu' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 14 │ 'texas-am' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 25 │ 'auburn' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 37 │ 'arkansas' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'final game is missing its numeric score' │
│ 38 │ 'arkansas' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'final game is missing its numeric score' │
│ 39 │ 'arkansas' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'final game is missing its numeric score' │
│ 37 │ 'creighton' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 74 │ 'seton-hall' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 48 │ 'utah-tech' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 46 │ 'old-dominion' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 75 │ 'southern-miss' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 83 │ 'kent-state' │ 'Lacrosse athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 85 │ 'kent-state' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 29 │ 'grand-canyon' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 53 │ 'san-jose-state' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 92 │ 'utep' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 51 │ 'pacific' │ 'Swimming & Diving athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 70 │ 'portland' │ 'Beach Volleyball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 7 │ 'uc-irvine' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 32 │ 'sacramento-state' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 83 │ 'charlotte' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 35 │ 'north-texas' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 46 │ 'rice' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 0 │ 'george-washington' │ 'Cross Country' │ 'FAIL' │ 'athlete has no verified Instagram destination' │ │ │ │ │ │
│ 26 │ 'rhode-island' │ 'Soccer' │ 'FAIL' │ 'event points outside the official athletics domain' │ │ │ │ │ │
│ 41 │ 'richmond' │ 'Football' │ 'FAIL' │ 'athlete has no verified Instagram destination' │ │ │ │ │ │
│ 15 │ 'tarleton-state' │ 'Basketball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 55 │ 'binghamton' │ 'Basketball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 68 │ 'bryant' │ 'Basketball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 5 │ 'radford' │ 'Field Hockey athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 30 │ 'winthrop' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 71 │ 'elon' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 77 │ 'elon' │ 'Lacrosse athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 4 │ 'hampton' │ 'Basketball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 55 │ 'stony-brook' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 57 │ 'towson' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'event points outside the official athletics domain' │
│ 31 │ 'southern-illinois' │ 'Cross Country' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 32 │ 'southern-illinois' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 33 │ 'southern-illinois' │ 'Volleyball' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 34 │ 'southern-illinois' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 35 │ 'southern-illinois' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 36 │ 'southern-illinois' │ 'Basketball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 37 │ 'southern-illinois' │ 'Golf athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 38 │ 'southern-illinois' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 39 │ 'southern-illinois' │ 'Swimming & Diving athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 40 │ 'southern-illinois' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 69 │ 'austin-peay' │ 'Beach Volleyball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 1' │
│ 74 │ 'austin-peay' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 34 │ 'columbia' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 34 │ 'merrimack' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 53 │ 'niagara' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 83 │ 'rider' │ 'Lacrosse athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 90 │ 'sacred-heart' │ 'Soccer' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 7 │ 'chicago-state' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 24 │ 'liu' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 30 │ 'liu' │ 'Fencing athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 37 │ 'liu' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 71 │ 'new-haven' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 30 │ 'delaware-state' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 50 │ 'morgan-state' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 8 │ 'lindenwood' │ 'Hockey athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 62 │ 'tennessee-state' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 6 │ 'east-texas-am' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 2' │
│ 12 │ 'houston-christian' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 1' │
│ 14 │ 'houston-christian' │ 'Beach Volleyball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 64 │ 'nicholls' │ 'Beach Volleyball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 23 │ 'army' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 0' │
│ 40 │ 'bucknell' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 85 │ 'lehigh' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 4 │ 'st-thomas' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
│ 38 │ 'alcorn-state' │ 'Baseball athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 1' │
│ 45 │ 'bethune-cookman' │ 'Football' │ 'FAIL' │ │ │ │ │ │ 'empty feed is not a verified empty schedule (200)' │
│ 51 │ 'bethune-cookman' │ 'Track & Field athletes' │ 'FAIL' │ │ │ │ │ │ 'expected at least 3 verified featured athletes but received 1' │
│ 38 │ 'kansas-city' │ 'Tennis athletes' │ 'FAIL' │ │ │ │ │ │ 'This operation was aborted' │
│ 7 │ 'arkansas-pine-bluff' │ 'Softball athletes' │ 'FAIL' │ │ │ │ │ │ 'athlete has no verified Instagram destination' │
```
