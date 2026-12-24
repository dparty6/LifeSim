# LifeSim paired releases

The current web work is catching up with Android Beta 0.499. Once the two editions match, plan each shared feature or fix for Android and web in the same release. Keep web performance fixes and device integrations identified separately.

## Before publishing

- [ ] Record the target game version, Android build number, web revision and remaining differences.
- [ ] Compare entry points, labels, icons, defaults, colors, accessibility and behavior on a narrow phone and a tablet.
- [ ] Run the same fictional town through both editions. Check the clock, pause, needs, work, map travel, a shared outing, homes, pets and messages.
- [ ] Load an existing save and a new town. Import an Android copy into an empty browser slot. Verify appearances, relationships, home assignments and inventory after reload. Keep original cloud slots untouched.
- [ ] Check performance with the same town before and after the change. Record frame intervals, marker writes and save time.
- [ ] Verify Android build and tests. Run browser tests. List known differences in the release notes.
- [ ] Coordinate publication with the Android release. Verify the Google Play version when available and compare the deployed GitHub Pages files to the tested revision. Track any delay separately.

## Web performance test

Run `node tests/town-performance.cjs` and repeat with `--day`. Use Playwright with Chromium and maplibre-gl 4.7.1 installed locally. The script serves the checkout on loopback, uses a fresh browser context, and intercepts map requests with a blank style. No player data or cloud account is needed.

The test uses 92 added characters, over 1,000 relationships and 18,000 synthetic places. It compares saved data with the original serializer, checks spatial search results and verifies marker movement. Compare runs on the same machine. Real map tiles, connectivity and physical device performance require separate checks.

## Web revision 12, Android Beta 0.499 catch-up

Run `node tests/properties.cjs` with the performance test dependencies. This isolated fictional town covers weekly rent, unit deposits, floor copying, repairs, walks, yard placement, van payout after reload and overnight business hours. It uses a blank map and no cloud credentials.

## Web revision 13, Android Beta 0.499 catch-up

Run `node tests/properties.cjs` for the previous checks plus apartment admission and expiry, yard activities, a queued vet appointment, a blocked equipment purchase, travel and emergency restoration, local records, a dog walking job and a delivery around a simulated street corner. Check imports in an empty slot. Android data added to the importer is only available to new imports.

## Web revision 14, Android Beta 0.499 catch-up

Plan a group vacation from a character or the phone planner. Bring pets, split costs or pick a payer, plan daily stops and meals, and manage the group's return. Supported Android bookings carry over on import. Emergency dispatch can use NPC crews and transfer patients to a hospital.

Browser tests cover a narrow-screen booking, a road break, split charges at departure, group reload and a hospital handoff. Large-town tests use a blank map style.

## Known differences to revisit

- Yard art and some outdoor activities differ. Compare the remaining nested actions and apartment editing screens on real phones.
- Unsupported calls may need new dispatch. Neighborhood records are imported snapshots. Compare imported hospital timelines against Android.
- Check in-flight travel, grouped tours and offline road routing against real devices. Tour timing is approximate. A disconnected delivery can fall back to direct travel. Local map tile files are not in the Android cloud snapshot.
- Validate large private towns separately. Browser regression fixtures use fictional residents and synthetic roads.
