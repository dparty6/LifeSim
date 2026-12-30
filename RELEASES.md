# LifeSim paired releases

Starting with Beta 0.500, plan each shared feature or fix for Android and web in the same release. Check both implementations and record any platform differences before publishing.

## Beta 0.501 · Same Town, Same Day · Android build 501 and web revision 27

- Use arrow keys and Enter in the yard to select, place or move an item. Escape clears selection. Household members using yard equipment appear at their activity.
- Replay keeps keyboard focus when switching views or people. Migration now follows the map bearing and hemisphere.
- Still checking seasonal map and yard visuals, nested menus, character panels, keyboard insets, accessibility, real phone and tablet layouts, and Android replay. Shared release remains on hold.

- Choose Join and tap the middle of a short split to preview sharing the selected rails. Confirm or cancel before editing your map.
- Character menus add keyboard navigation, matching need colors and shortcuts to LifeSim FM, Neighborhood and Weekend Hunt. Explore shows traveling pets and pets receiving home care.
- Improved yard and builder controls with the on-screen keyboard. Vacation interiors now check each traveler's actual location.

- Bus and train trips check departure times on arrival at the stop. One same-mode transfer is supported. A missed departure rolls forward and the rider pays once.
- Solo car commands with plain stops resume from the driver's saved position. Roads are recalculated locally. Android can resume matching web track edits. Shared junctions and changed lines need review.
- Cars yield at visible wildlife and pedestrian crossings. Ocean edges follow the tide cycle.
- Shared save checks now cover a fictional vacation party after one game hour in both engines. Physical phone and tablet checks are still pending.

- Open Departures in vehicle settings for train, bus and ferry times, platforms and connecting services. Direction, operating hours, vehicle counts and custom colors travel with supported lines.
- Emergency crews keep their incident, vehicle and route progress through transfers. Disconnected roads trigger a retry.
- Backyard cookouts require seats and food. Guests eat once, then help with cleanup. Yard pieces and cookout plans transfer with the town.
- Nature & crossings in Map details controls seasonal flocks, geese, deer, fireflies, shoreline highlights and crosswalks. These are visual effects in the web preview.
- Keyboard reactions return focus to the message. Yard and building controls adjust to the visible screen.

- Group road trips keep nearby household passengers with the driver. Guests in separate cars can arrive independently.
- A transfer during sightseeing keeps the destination and visit timer. Flight travelers walk around town without a rental and head home after landing. Missing routes retry.
- Renovation reviews protect beds needed by vacation guests. Disabled menu choices are easier to distinguish from selected ones.

- School buses use nearby road connections for scheduled school visits. Check Actions for pickup times or opt out. Siblings share a stop. Service pauses on holidays, snow days and weekends.
- Long trips wait for a road connection. Pet care records carry between devices, including water and vacation care.
- Room previews support matching irregular outlines and stair openings across floors. Tracked pieces need to be packed before replacement. Floor notes, paint and furniture IDs carry across imports.
- Weekly routines now handle empty days and overnight sleep like Android. A custom day still takes priority.
- Replay follows the walker who collected a dog and shows recorded activity details. Cloud previews carry more travel and dispatch information.
- Owner trips keep nearby household passengers together. Guests from another home make their own way. Missing road connections can put a drive on hold.
- Transfers keep separate same-minute messages, read receipts, album subjects and recent hospital discharges. Plan history retains up to 12 versions within 256 KiB.
- Updated menu contrast, keyboard controls and explanations of offline texting options.
- Calendar → Replay opens While You Were Away. Browse snapshots of today or yesterday, pick a resident, family, household, pet or bus, and scrub through the recorded moments. Neighborhood uses already loaded roads. Full trail fits the recorded positions without downloading tiles. The simulation keeps its current speed. Pause first to freeze live time.
- Family follows the main character and direct family relationships across homes. Household follows the shared home. Ferries are excluded from the bus list.
- In Trains → Track, choose Save draft & exit. Resume new track pins on either platform after importing a copy. Finish edits to existing web lines on the web. Keep the original town until you have checked the copy.
- Recording starts with this version. The newest observations share a 256 KB budget with a maximum of 2,500 rows. Busy towns can fill that before yesterday ends. Stop & clear erases the local history. Previous backups may still contain it.
- Transfers carry additional inventory, skills, cars, family contacts, reactions, photos, calendar reminders, trips, responders, renovation drafts and room history. Use a separate slot and check the result before replacing anything. This is a copy and can lose unsupported details.
- Web adds calendar day and week views, upstairs bed assignments, matching irregular room restoration, train drafts and a separate backup option after an automatic backup conflict. A delivery waits and retries when a connecting road is unavailable.
- Known differences include active vehicle routes, travel times, crews and hospital transfers, open-ended stays, unfinished transit edits, album art, neighborhood coverage and nested menus. Browser language support depends on the device. The experimental conversation model is excluded.
- Local checks cover the Android debug build, JVM replay storage and conversion, paired fictional towns, simulated cloud failures, browser layouts and large-town performance. Physical Android comparisons and full live gameplay equivalence are still open. No Google Play release is implied.

## Beta 0.500 · Android build 500 and web revision 16

- Android Settings → Tools → Cloud save can import web cloud slots 1–3. Confirming replaces the current Android slot and keeps a local recovery copy. Existing Android cloud copies remain separate. Use a spare local slot to try a transfer.
- Web Cloud saves supports optional automatic backup tied to the selected browser town, account and web slot. The game checks the remote version before committing and pauses on conflict. Closing a tab can interrupt transfers. Back up manually before switching devices.
- Transfer coverage includes residents, relationships, compatible home layouts, pets, texts, businesses, hospital records, neighborhoods and completed transit routes. Active travel and emergencies, unfinished construction, editing history and some inventory and progression remain platform-specific. Neither direction is a lossless sync.
- The web catch-up includes Weekend Hunt, guest rentals, room assignments, driver invitations, transit passes, route checks, neighborhood events, LifeSim FM and chat styles. Generated replies depend on an available browser language model. Classic replies work without one.
- Tested a debug Android build and a standalone Java fixture against the compiled converter. The browser suite uses fictional towns at phone and tablet sizes, simulated Firebase and a blank map. Large town frame intervals at the 95th percentile were 16.9 ms and 16.8 ms. Check real account recovery and physical devices before a Google Play release.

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

## Web revision 15, Android Beta 0.499 catch-up

- Yard editing adds drag painting, sweep harvesting, fit, undo and redo including lot expansion, and copying equipment positions. Pasting reuses owned equipment and keeps crops attached to their beds. The More menu includes scheduled cookouts.
- Apartments and vacation homes have a Design screen with isolated renovation drafts, cost checks, saved floor plans, room memories, rotation and restoration previews. Android import reads compatible plans, drafts and history.
- Vacation planning adds packing lists, one-hour outings, pet activities, a shared portrait album, group import and owner flights. A drive and stay remain free. Flights charge airfare at departure.
- Browser checks ran with fictional saves at 390 × 844 and 1024 × 768. Set TABLET=1 for the latter in tests/properties.cjs. Large-town regression checks used a blank map style.

## Known differences to revisit

- Compare the remaining outdoor art, animations, nested menus and accessibility on physical devices. Cookouts use the web hangout scheduler. Room restoration requires matching outlines and stair connections. The web album stores portrait snapshots. Check older imported plans and room notes against Android.
- Unsupported calls may need new dispatch. Neighborhood membership still depends on imported records. Compare imported hospital timelines against Android.
- Check in-flight travel, grouped tours and offline road routing against real devices. Tour timing is approximate. Express, demand, disruption and passenger routing logic can still differ. Local map tile files are not in the Android cloud snapshot.
- Validate large private towns separately. Browser regression fixtures use fictional residents and synthetic roads.
