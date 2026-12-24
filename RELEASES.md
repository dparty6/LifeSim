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

## Known differences to revisit

- Yard items use a labeled grid. Match Android artwork, outdoor activities and path validation. Review apartment keys, move checks and furnishings.
- Review pet walks and companion movement, vet queueing, equipment budgets and delivery routing on real streets.
- Android import restores supported scheduled stays and solo trips. Open emergency calls require new dispatch. In-progress tours, custom maps, active crews and some property details still need work.
- Verify the remaining nested menus and phone actions against Android before declaring parity.
