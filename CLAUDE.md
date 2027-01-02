# PoE Helper: notes for Claude

A Path of Exile 1 desktop helper (Electron, Windows first). The README lists the features, RELEASING.md
the release steps, CHANGELOG.md what each version changed (written for players), and TODO.md what's next.

## Layout

- `src/main/` — the main process.
  - `main.js`: windows, tray, hotkeys, every IPC handler (`handle('area:name', …)`).
  - `services.js`: prices, filters, GGG/poe.ninja calls, settings.
  - `pob.js`: `PobEngine`, which talks to the Path of Building worker.
  - `pob-worker.js`: the Electron utilityProcess that runs PoB.
  - `updater.js`: auto-update from GitHub releases.
- `src/preload.js` — the IPC allowlist. A new `handle('x:y')` channel must be added here too, or the renderer can't call it.
- `src/renderer/` — plain JS, no framework. `dom.js` has `h()` and `mount()`.
  - `app.js`: pages and navigation.
  - `pob.js`: the whole Path of Building page (Snapshot, Build, Tree, Calcs, Configuration, Upgrades, Support gems, Levelling plan, Compare).
  - `styles.css`: all styles.
- `src/core/` — pure logic, unit-tested: item parser, pricer, trade, filter engine, regex, lab, pob-code (build codes), pob-trade (weighted trade queries).
  - `price-filters.js` + `trade.prepareSearch`: the price check's search, modelled on Awakened PoE Trade (MIT): pseudo totals, Q20 defences/DPS, starting ticks, crafting-base preset. The hotkey copies with Ctrl+Alt+C; `item.modMeta` holds tier / prefix-suffix / roll ranges, and `plainItemText` gives Path of Building the plain copy.
- `src/core/filter/strictness.js` + `strictness.json`: FilterBlade's strictness levels done in the app. Rebuild the JSON with `node scripts/build-strictness.js <7 FilterBlade downloads, Soft first>` when NeverSink changes them. Only the change from the download's own level ("# TYPE: 2-…") is applied, under the owner's own tier actions; stored per filter name in `settings.strictness`.
- Path of Exile 2 (Settings → game switch, `settings.game`): the price check (`src/main/poe2.js`, `src/core/poe2/`) and the loot filter.
  - Each game has its own filter and filter setup: `switchGameFilter` in services.js parks every filter key in `settings.gameFilters[game]` and brings back the other's.
  - The filter folder is `My Games/Path of Exile 2`. `FilterManager.writeNow2` builds a PoE2 filter with only the game-neutral parts (tier patch, strictness, own rules, My bases, sizes); never the PoE1 rules, whose item names would stop the game loading the filter.
  - PoE2 strictness: `strictness2.json`, rebuilt with `node scripts/build-strictness.js --poe2 <7 NeverSink PoE2 filters, Soft first>`; a filter is told apart by its header (`isPoe2Filter`).
  - Expedition price check (Settings → Expedition price check): `src/main/rewards2.js` finds panels by their title (`TITLES`, `findList`) and reads them once a second, checking the title each time, with Windows OCR (`src/main/ocr.ps1`, JSON lines; two PowerShell processes: quick reads, and the whole-window search every 2 s). Where a panel was last found is kept (`spots`), and its title strip is checked ~3 times a second. Prices come from what is saved on disk (`savedExchange`, `gemSaved`): poe.ninja is asked at most once an hour in the background, gem prices kept 3 days and searched again after 6 hours; the logic is `src/core/poe2/rewards.js`; window `renderer/rewards2.html` (click-through).
  - Currency Exchange bar (`rewards2.exchange`, its own Settings section "Currency Exchange"): found by its title alone (`STRICT`: whole title only, as "Currency" is everywhere), the title strip re-read each second; rates from `exchangeRates` (saved Currency list, asked again when older than 15 min while the exchange is open: `freshCurrency`), a slim bar centred above the title (`.xc` in styles.css) with the league (`leagueTag`) and age. The price table follows the league (`tableLeague`; checked in the background). With the exchange open its header (title, Market Ratio, item row) is read each second with word boxes (`ocr.ps1` `words: true`; `readExchange`), the row parsed by `readExchangeRow` ("<want> [n] a : b [n] <have>", a of the item for b of the payment) or, as Windows OCR often skips the small numbers and wraps long names, by position in title widths (`exchangeLayout`, `readExchangeNames`) with the Market Ratio read from its own 4x crop (`readRatio`; the market's ratio, not the typed amounts'; again inverted to black on white, `ocr.ps1` `invert: true`, when that reads nothing); a name the big read missed (a bright gem icon beside it throws the reader off) is read from its box's own 3x crop (`wantName`/`haveName`, `boxName`); deals are keyed by `itemKey` (the name snapped to known poe.ninja names and names seen, numbers must match); each currency's price per item is kept 15 min (`deals`, buying and selling apart: `rowPrice` mode 'buy' with an orb under I Have, 'sell' with an orb under I Want) and compared in exalted (`payCompare`, with `sell` the most first), using the exchange's own orb rates when seen (`live`). Kept steady against OCR wobble: the title box only moves when it moved more than half a letter (`steady`), one missed title read is not a close (`exMiss`), the last row is held 6 s through misreads (`heldRow`), and the item line's room is always kept (`.xc-ghost`).
  - PoE2 unique price check: rolled stats no rare can roll are always ticked, the rest fill up to 3 by best roll. The list is `src/core/poe2/rare-stats2.json`, rebuilt with `node scripts/build-rare-stats2.js <RePoE poe2 mods.json>` after a patch. Stats only Socket-bound runes give (Kolr's Hunt) are always ticked too: `socket-bound2.json`, rebuilt with `node scripts/build-socket-bound2.js <poe2db.tw/us/Augment page> <trade2 stats json>`.
  - PoE2 Base ranks page (`__m2:ranks`, `renderPrices2`): every endgame base (65+, all jewellery and sceptres: `endgame2`) has a tier S/A/B/C from its trade price as a normal item in chaos, one tier per base for both bands, from its 82+ price (`TIER_LEVEL2`; fewer than 15 listed: at most B; no price: C; the level 80 base of each armour type and the body armours with the most defence are always S: `topArmour2`); drag a base to another tier (`priceMoves2`; search, Ctrl+click several, keys S/A/B/C/P). Eight kinds of drop (`CATS2`: normal, magic, rare, tiered rare = unidentified with `UnidentifiedItemTier >= 2`; no tier on the label is tier 1; the lowest shown, 2-5, is picked per band: `baseTierFrom2`, × the two bands) each show from a lowest tier (`baseMin2`, defaults `DEFAULT_MIN2`) with their own look (`baseLooks2`; the tier sets size, beam, icon: `lookOf2`, mirrored by `tierLook2` in filters.js for the preview). `baseRules2` writes the shows (tiered rares first) and one hide for every other normal/magic/rare base in maps (the filter's special bases, `specialOf2` = every base of `exoticbases` such as Breach rings and Breach crafting bases, are left out of Base ranks entirely: no tier, no rule, no Alt+E tier; white chancing bases (`chanceOf2`) get no tier rule, so their green look (`CHANCE_LOOK2` in services.js) shows; never `protectedOf2` bases, any quality (items with quality 1-20 get their own show, `base2-quality`, page `__m2:quality`, setting `baseQuality2` { on, style }; off: hidden too), 2+ sockets, corrupted, mirrored), on top under your own rules. Logic `src/core/poe2/base-prices2.js`, data `base-prices2.json`, rebuilt with `node scripts/build-base-prices2.js <prices.json from a trade run> <date>`.
  - Tier prices come from poe.ninja's PoE2 lists in exalted (unique lists give divines now: `itemEx`) (`listsForType2`); the Loot filter page uses `CATEGORIES2`.
  - Regex page, Tablet mods (PoE2 only; Waystones, Tablet mods, Strategies and Gear are PoE2's, the page's other lists PoE1's): `src/core/poe2/tablet-regex2.js` (shortest unique piece per mod, Good/OK/Bad by mod group in `GOOD`/`BAD`), data `tablet-mods2.json`, rebuilt with `node scripts/build-tablet-mods2.js <RePoE poe2 mods.json>` after a patch.
  - Regex page, Waystones (PoE2): `src/core/poe2/waystone-regex2.js` (shortest unique piece per mod against every other mod line, mod name, header line and the lines a mod adds to the header, `bonus`; tier, header numbers, rarity, corrupted, delirious), data `waystone-mods2.json`, rebuilt with `node scripts/build-waystone-mods2.js <RePoE poe2 mods.json>` after a patch. The renderer is `renderWaystones` in regex.js, choices in `settings.regexWaystones2`.
  - Regex page, Gear (PoE2): `src/core/poe2/items-regex2.js` (item types and families from `item-mods2.json`, pieces by PoE1's `termFor` in core/regex/items.js; a tier is that tier or better), data rebuilt with `node scripts/build-item-mods2.js <RePoE poe2 data folder>` (github.com/repoe-fork/poe2, data/mods.json + base_items.json). The renderer is `renderGear`, choices in `settings.regexGear2`. Tests: test/regex2.test.js (every piece against every line, and the real items in test/fixtures/poe2).
  - Strategies (under Tablet mods): `tablet-strategies2.json`, written by hand from creators' own videos and guides only (the owner's rule: no AI-written guide sites), each with tablets, Atlas master and source link. A new source's site must be in `openExternal`'s list in main.js, or its link does nothing.
  - Auto-tiering's hover says what a PoE2 item does: `src/core/poe2/descriptions2.json`, rebuilt with `node scripts/build-descriptions2.js <RePoE poe2 base_items.json>` after a patch.
  - PoE2 pictures (`poe2.art`): poe.ninja's lists, and for gear bases (not on poe.ninja) the art path in bases2.json on cdn.poe2db.tw (GGG's PoE2 image links need a hash). That host is allowed in index.html and overlay.html's CSP.
  - The sidebar section "Bases" (category id `rares`) holds Base ranks, Chancing bases and Special items (Items with quality first). The gear sections Base ranks overrules in maps, and Valuable crafting bases (no longer protected from the hide), are off the sidebar (`OVERRULED2`); their rules stay in the filter for corrupted and 2+ socket drops.
  - The PoE2 sidebar tree (`TREE2`), the name split, the waystone hide check and the priced categories (`PRICED2`, also used by services.js) are in `src/renderer/sidebar2.js`, tested by test/sidebar2.test.js. League mechanics (category `mechanics`): one section per mechanic, a picture each (`SECTION_ART2`). A leaf with a name pattern (4th field) shows only those items of a type that shares its tiers (fluxes, bones, Temple currency in Currency; Sagas and Abyss omens in Omens; Soul Cores in Socketables): `splitByName`, a view only, moves still land in the type's own tiers. Last league (`legacytemp`) is off the sidebar (`HIDDEN_TYPES`).
  - Temple builder page (`src/renderer/temple.js`; rules, the snake layout and where a card goes in `temple-plan.js`, tested by test/temple.test.js): goal `best` (beam search over the dealt cards by `score`: tier values from poe2db times the app's own weights in `GIVES`), `rush` or `juice`, kept with your temple and dealt cards in `settings.temple2` { goal, tiles, hand }. The tier rules are tested against the finished snake on sulozor.github.io. Tiles A1-I9, Atziri above E1, the entrance (`E10`) below E9, drawn as the game's diamond. Rush leftovers go where `risk` (expected road tiles lost in two rounds, over `loose` rooms: not an articulation point) is lowest. Medallions (`medal` in temple-read.js, `planMedals`): one that adds a room is one more card ('room:commander'), the rest get LOCK / UP on a tile, USE or SAVE; a used one is only known by its leaving the list (`used` in temple2.js). The Royal Access Chamber (`key`): the Architect's console only lights a few tiles while its card is held (`lit` from readConsole); `keySpots` picks the one with the fewest cards to connect after simulated losses. A path carries its exits, as a card and placed ('path-EW'; plain 'path' = not known, open on every side): a path card only fits where a placed path opens (seen in game, the wiki is wrong on this), the wall of a straight one takes rooms only. Over the game: `src/main/temple2.js` checks for the console's title once every 1.2 s with rewards2's OCR, then takes the game's own picture (`poeShot` in foreground.js, PrintWindow, so the overlay isn't in it) and reads it with `src/core/poe2/temple-read.js` (places measured at 2560x1440, scaled by height; room pictures from cdn.poe2db.tw, kept in `userData/temple-icons.json`, compared in grey); a reading counts when seen twice, and is saved to `settings.temple2`, so the page follows. The window is `renderer/temple2.html` (click-through). Room links from poe2wiki's Atziri's Temple page and sulozor.github.io; the layout is RsFearless's (Fubgun's 1.0 guide).
- Death clips (Settings, `settings.deathClips`, on at first, both games): `src/main/death-clips.js` opens a hidden recorder (`renderer/death-clips.js`, the game's part of the screen and all the PC's sound as fragmented MP4) and follows Client.txt (`followLog`, `clientLog`; a name that ever "joined/left the area" is another player, never you); `src/core/death-clip.js` keeps the newest seconds and cuts them without encoding again; `playClip` shows the saved clip over the game (`renderer/clip-player.js`; the sound is `sounds/fah.mp3`, supplied by the owner, or the player's own file, `settings.deathSound`; the jokes are `JOKES`).
- Themes: `UI_THEMES` in dom.js, one remembered per game (`switchGameFilter`; Breach and Conquerors are PoE2 only: `LOOKS2` in services.js). Every theme is a league mechanic (the owner's rule). Old ids were kept so nobody's pick is lost: `midnight` is Ritual (the default), `hideout` Expedition, `vaal` Incursion, `dark` Delirium. In the main window, Alt+E and the PoE2 rewards overlay (`#rw`) every theme is drawn over Midnight's layout (`data-ui-theme="midnight"` + `data-look="<id>"`) by `src/renderer/looks.css`: made by `node scripts/build-looks.js` (colours, fonts, shapes and SVG scenes per theme), never edit it by hand. The other overlays only take the colours in styles.css. The Overview's picture per theme is `assets/overview-<id>.jpg`, painted by `scripts/overview-art/render.js`; it must not show the same thing as the window's background. Conquerors' background is painted too (`scene-conquerors`). All art is drawn here, no game art. The flask icon's liquid takes the theme's colour: `ICON_TINTS` in `src/core/icon-tint.js`.
- `src/pob/` — Lua run inside the user's own Path of Building install.
  - `SimpleGraphic.lua`: stubs for PoB's graphics host.
  - `host.lua`: the headless PoB host, one op per request.
- `test/` — `node --test`, run with `npm test`. Keep it green.
- `scripts/` — data builders (gems, item mods, map mods) and `release-notes.js` (CHANGELOG → GitHub release text).

## Working cheaply (tokens)

- Never read these whole (tokens for one full read): `src/renderer/filters.js` (74k), `src/main/services.js` (68k), `src/renderer/pob.js` (42k), `src/renderer/app.js` (41k), `src/main/main.js` (36k), `src/pob/host.lua` (28k), `src/core/filter/manager.js` (25k).
  - Grep for the function or IPC channel name first (`handle('area:name'` in main.js, the function in services.js), then Read about 60 lines around the hit.
  - services.js is cut into sections headed `// ---------- <topic> ----------` (trade searches, filter tiers, loot filter chat, cluster jewels, regex page, unique collection, tier designer…). Grep `// ---------- ` to see the list with line numbers.
  - PoE2 categories for the Loot filter page: `CATEGORIES2` in filters.js. PoE1's: `CATEGORIES`.
- Tests: `npm test 2>&1 | grep -E "^ℹ (pass|fail)|^not ok"` (the full output is long). One test: `node --test --test-name-pattern="<name>" test/<file>.test.js`.

## Path of Building, headless

- The app never ships PoB. It runs the user's installed copy (the folder is picked in Settings).
- `pob-worker.js` loads PoB's `lua51.dll` with koffi, runs `SimpleGraphic.lua`, then `host.lua`. Requests and answers are JSON lines.
- **The worker sets `id` on every message.** Never name an op parameter `id`; use e.g. `node` (this caused the "No such node" bug).
- Timeless jewel tables: PoB's `Inflate` used a koffi callback that crashed PoB on some PCs (0xC0000409).
  - The worker now unpacks the tables once to `userData/pob-cache/<Name>-<packedSize>.bin`.
  - Lua gets `POEHELPER_INFLATED = { [size] = path }`, and `Inflate` reads the matching file.
  - Keep it that way: no koffi callbacks.
  - `host.lua` blocks writes to PoB's TimelessJewelData folder.
- PoB APIs used:
  - `build.calcsTab:GetMiscCalculator()`, called as `calcFunc({ addNodes, removeNodes, repSlotName, repItem }, full)`.
  - `spec:AllocNode` / `DeallocNode` / `AddUndoState`.
  - `calcsTab.sectionList` for the Calcs tab.
  - `itemsTab:AddItemTooltip` with a fake tooltip object.
  - `data.readLUT` for timeless jewels.
- Local functions in `host.lua` must be defined before use, or forward-declared (as `autoConfig` is near `applyConfig`).
- What is saved where:
  - Only **snapshots** (characters imported by the app) are changed and saved by the app: tree edits, config, support gems, skill parts.
  - The user's own PoB builds are read-only here.
  - The main skill choice is kept per file in settings (`pob.mainGroups`).
- `autoConfig` ticks Configuration options from the build (charges, buffs, conditional buffs, crit recently, enemy conditions). It only sets options still at their default.
- Passive points available: `pointsForLevel` in host.lua. It is level − 1, plus the quest points by act (the same table as the levelling plan), plus the bandit point after act 2, and never fewer than the tree uses.
- A PoB request that times out restarts the worker (`restartStuck`), so one stuck request can't block the queue.
- `log()` in main.js also writes `userData/poe-helper.log` (1 MB, then `.old`). Ask the owner for it when something broke.

## Testing PoB changes

- The unit tests don't run PoB. Change `host.lua`, then test against a real PoB install. Lua 5.1 / LuaJIT can be driven from a script with ctypes, or run the app.
- In a Python ctypes harness, don't name a variable `L`: it is the lua_State.
- Check UI changes in the running app (or a browser harness that serves `src/renderer` with mocked IPC) and look at a screenshot.

## Rules from the owner

- **Privacy:** the POESESSID is stored encrypted (safeStorage) and only ever sent to pathofexile.com. Never log it, and never put it, settings.json, or anyone's loot filter in the repo or in a zip.
  - One exception: the player's own bug report (`app:report`, `reportFiles` in services.js) zips their settings.json and loot filter onto their Desktop, for them to send on. It leaves out the login, contact and account name (`REPORT_DROP`); keep it that way.
- **No GGG or Path of Building assets in the repo.** No game art, sounds or PoB images.
  - The tree art is read at runtime from the user's PoB `TreeData` folder.
  - Game sounds are extracted on the user's PC.
- **Ask first:** don't delete releases or files without asking.
- **Few API calls:** keep GGG and poe.ninja requests minimal. Rate limits are respected in `rate-limiter.js`, and the UI shows GGG requests used today.
- **Colour:** must work for colour-blind users (deutan). Use blue/orange rather than green/red, and add a shape or sign (+ / −, dashed, crossed out), not colour alone.
- **Text:** player-facing text is plain English and short. CHANGELOG entries are for players, not developers.

## Releasing

- Release from GitHub: merge to main, then `gh workflow run release.yml -R rolcsyvagyok/poe-helper` (or Actions → release → Run workflow). It tests, builds on Windows and publishes; no PC or token needed. The owner and collaborators (mgrobian) may release this way.
- The owner can still release from his PC with Release.cmd (see RELEASING.md); it merges GitHub's changes in first.
- Each release needs a `package.json` version bump and a `## X.Y.Z - YYYY-MM-DD` section at the top of CHANGELOG.md. That section becomes the GitHub release text and the in-app patch notes.
- In that section, `* [Place] short line` bullets are the in-app "What's new" list (only what a player needs to know, no renames or small look changes; `[Place]` is a NOTE_PLACES name in app.js and adds a button). `- ` bullets are the full notes.
- `npm run release` builds the NSIS installer and publishes it to github.com/rolcsyvagyok/poe-helper. Installed copies auto-update from there.
- From the PC it needs `GH_TOKEN` with Contents read/write on the repo; the GitHub workflow uses its own token.
- Run `npm test` before every release.
