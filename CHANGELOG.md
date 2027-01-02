# Patch notes

Newest first. Each `## <version> - <date>` section is shown in the app (Settings → Patch notes)
and used as the text of the GitHub release, so write it for players. Lines starting with `* ` are the short
"What's new" list shown after an update (only what a player needs to know); `[Place]` at the start adds a
button to that page. Lines starting with `- ` are the full notes.

## 3.0.22 - 2027-01-02

* New: death clips, for PoE1 and PoE2. When you die, the 15 seconds before it and the 5 after play in a popup over the game, with a sound and a joke. It is on after this update: it records the game and all the sound your PC plays (voice chat too) while you play, and saves a video on your PC at each death. Switch it off in Settings, Death clips.
* PoE2 price check: sockets are searched too, and runes that can't be taken out are ticked from the start.
* Price check: log in on pathofexile.com in Settings (now in PoE2 mode too) and bigger searches are no longer refused as too complex.
- Death clips: a small "Opening the recording…" line shows after your death, and about 7 seconds later the player opens. Rewind with Back 5 s, From the start or the timeline. Left alone, it closes after playing once.
- Death clips: until a death, the recording is only kept in memory, and nothing is ever sent anywhere. It records only while the game is in front. Only your own deaths count, not your party's. The game has to be in English.
- Death clips: the videos are in Videos, PoE Helper deaths, about 25 MB each. Old ones are not deleted for you. In Settings you can open that folder, play the last clip again, or choose your own sound.
- PoE2 price check: sockets start ticked and count the ones with a rune that can't be taken out (Kolr's Hunt); gem sockets start ticked too.
- PoE2 price check: a fractured mod is one row, searched fractured or not. Click the Fracturing Orb on the row to search fractured only.
- PoE2 price check: item rarity as a prefix and a suffix is added up and searched as one total. An anoint is searched as an enchant.
- The price check window is bigger (Settings, Price check size), and a tall item no longer cuts off its top or its Search button.

## 3.0.21 - 2026-12-26

* [Temple builder] PoE2: new Temple builder. Open the Temple Console in game and numbers on it show where each of your cards goes: the best for the temple you have, an Atziri rush, or a juiced temple.
* If you play PoE2 while the app is set to PoE1 (or the other way round), it now warns you over the game, with a button to switch.
* PoE2 Expedition price check: prices show up faster after you open a panel.
* Trade searches from the price check no longer wait behind the app's own background searches.
- Temple builder, medallions: the console also shows where each medallion goes: LOCK on the room to save, UP on the room to raise, USE or SAVE for the others. A medallion that adds a room is planned with your cards; an Atziri rush saves it while a lock holds your road.
- Temple builder over the game: click the Royal Access Chamber card at the Architect's console and the best of the tiles it can go on is marked KEY.
- Temple builder over the game: a card that has to wait for another one is fainter and says "after 2".
- Temple builder over the game: the app reads your rooms, cards and medallions from the screen while the console is open. It only shows, it never clicks or places anything. A room it can't recognise is marked ?: pick it on the Temple builder page. Pick the goal, or switch it off, on that page.
- Temple builder (PoE2, under Guides): Best for my temple works out all your cards together and says which rooms they raise. Atziri rush shows the shortest path to the Architect and then Atziri, where to put the key room, and where your leftover rooms protect that path: closing the temple only takes dead ends and rooms in a loop, so they go on the end of the road and as separate dead ends. It says when a road tile is still open to be taken. Juice the temple builds RsFearless's snake from Fubgun's 1.0 guide: the road first, then each room on its tile, and spare cards as bait on the left. Your temple is remembered; right click a room to remove it after a run. Sources are linked on the page.
- Trade search: watched searches, Expedition gem prices and stash snapshots shared one line with your own searches, so one of them waiting out the trade site's limit could hold yours up. Yours now go first. The trade site's own limits still apply.
- Wrong game: the warning shows once when you start the other game, and each time you price check in it. With the app set to PoE1, the PoE2 overlays (Expedition, Currency Exchange) never showed and nothing said why.
- PoE2 Expedition price check: the app looks for a panel twice as often right after a click, tries again sooner when a panel was still opening, and no longer holds the other prices back while it looks up a gem (the gem shows … until its price is in).

## 3.0.20 - 2026-12-25

* [Map regex] PoE2: new Waystones search. Skip mods you can't run, want the ones you like, and ask for a tier, Item Rarity, Pack Size, Monster Effectiveness and Waystone Drop Chance.
* [Map regex] PoE2: new Gear search. Pick an item type, tick the mods you want and the lowest tier you'd keep, copy, and paste it in your stash search.
- PoE2 Regex: the page is called Regex again in the menu, with Waystones, Tablet mods, Strategies and Gear.
- PoE2 Waystones: every waystone mod, and the Abyssal ones desecrating adds. Left click skips waystones with a mod, right click wants it; wanted mods can be any one or every one. Also normal, magic or rare, corrupted, delirious and unidentified, and saved searches.
- PoE2 Gear: every item type (armour by defence, shields, foci, quivers, jewellery, every weapon, flasks, charms, jewels) with its prefixes and suffixes, desecrated ones too. A tier means that tier or better; set an item level to hide tiers it can't roll. Match any one mod, every one, or a prefix and a suffix, and pick magic or rare only.

## 3.0.19 - 2026-12-22

* [Map regex] PoE2: on Temple tablets, only the chance for an additional Crystal is tier S now. Every other mod is A at most.
- PoE2 price check: a Temple tablet with the Crystal mod starts with only that mod and its uses left ticked. Without it, its A mods are ticked.

## 3.0.18 - 2026-12-22

* [Map regex] PoE2: Irradiated is now in the tablet list, on Tablet mods and Strategies.
* [Map regex] PoE2: six more tablet mods are tier S, from BawLoch's tablet crafting guide. The price check ticks them too.
- PoE2 Tablet mods: pick Irradiated to search only Irradiated tablets, in your stash and on the trade site. On Strategies it shows the setups that use one.
- PoE2 Tablet mods, now tier S: 1 additional Rogue Exile, Ritual rerolls and deferring for less Tribute, more Fracturing Mirrors, more Mirror Shards, and an additional Runic Modifier on Verisium Remnants.

## 3.0.17 - 2026-12-22

* PoE2 price check (Alt+E): a tablet's mods show how good they are, S, A or B, instead of T1. S mods are bright blue with a star.
* [Loot filter] PoE2: tablets in Fragments now have prices from poe.ninja.
- PoE2 price check: the letters are the tiers on the Tablet mods page: S is worth rolling for, A is OK, B is one to skip. A mod that isn't on that page has no letter.

## 3.0.16 - 2026-12-22

* PoE2 price check (Alt+E): a normal tablet is now compared with normal tablets only. Magic and rare ones were mixed in.
- PoE2 price check: normal tablets have a "Normal items only" tick, like normal gear. Untick it to search magic and rare ones too.

## 3.0.15 - 2026-12-22

* [Base ranks] PoE2: the best bases of every armour type are now always tier S: the level 80 one, and the body armour with the highest defence.
- PoE2 Base ranks: 35 armour bases are always tier S, whatever their price: the level 80 base of each type of body armour, helmet, gloves, boots, shield and focus, plus Abyssal Cuirass, Slipstrike Vest, Vile Robe, Death Mail, Zenith Vestments and Assassin Garb. Every other base still goes by price. Bases you moved yourself stay where you put them, and you can move any of these too.

## 3.0.14 - 2026-12-22

* PoE2 price check (Alt+E): a tablet now starts with only its good mods ticked, and its uses left.
- PoE2 price check: the good mods are the ones rated Good on the Tablet mods page. OK and bad mods start unticked, and you can still tick them. A tablet with no good mod starts with its OK mods ticked. Unique tablets start as before.

## 3.0.13 - 2026-12-22

* [Map regex] PoE2: new Strategies page with 22 tablet setups for 1.0 from content creators: which tablets, which Atlas master, and a link to the video or guide.
* [Map regex] PoE2: the tablet search is now in the menu as Tablets. In 3.0.12 it was missing there.
* [Map regex] PoE2: Tablet mods can also search for a lowest and highest roll, and open the same search on the trade site.
- PoE2 Strategies: setups for Abyss, Breach, Delirium, Expedition, Ritual, bosses, the Temple, and for any map (exploring, tablets to sell, experience, the league's own maps). Each one shows its tablets with the mods to look for, the master and passives, Waystones, and where to run it.
- PoE2 Strategies: click a tablet at the top to see only the setups for it. "Use these mods" puts a tablet's mods in the Tablet mods search.
- PoE2 Tablet mods: tick a mod to want it, press Not to skip it. Mods are sorted into tiers, updated for 1.0 from the setups creators use.
- PoE2 Tablet mods: only tablets with all 10 uses left are searched for.

## 3.0.12 - 2026-12-22

* [Map regex] PoE2: new Tablet mods search. Every Precursor tablet mod is marked Good, OK or Bad; pick what you want or skip, copy, and paste it in your stash search.
- PoE2: the Regex page has a Tablet mods list for each tablet (Breach, Delirium, Expedition, Ritual, Abyss, Overseer, Temple) and the mods every tablet rolls. Right click to want a mod, left click to skip it, or pick every good one and skip every bad one in one click. Choose whether a tablet needs any wanted mod or all of them.
- PoE2 price check: a fractured mod is counted once in resistance, life, mana and attribute totals (a fractured +33% fire resistance counted as 66). A chaos resistance total shows only when two or more lines add to it.
- PoE2 price check and Expedition overlay: lineage support gems are priced from poe.ninja's gem list; a gem poe.ninja doesn't list is searched on the trade site at once.

## 3.0.11 - 2026-12-19

* [Settings] New themes: Abyss, and Conquerors for PoE2.
* [Settings] Every theme is now a league mechanic: Midnight is Ritual, Hideout is Expedition, Vaal is Incursion and Dark is Delirium. Ritual, Expedition and Delirium are redrawn. The Atlas theme is gone; if you used it, you now have Ritual.
* Pick your theme with the league icons at the bottom of the menu.
* Pages now fill the whole window, with no empty space on the right in full screen.
- Each theme has its own picture on the Overview, different from the background behind it. The picture is smaller, in the middle and framed.
- The version at the bottom of the menu is one line now. Hover it to see the dates, click it for the patch notes.
- On a 1080p screen the menu rows are closer together, so the whole menu fits without scrolling.

## 3.0.10 - 2026-12-20

* [Loot filter] Unique tiers you hide yourself, such as D, stay hidden. Before, ticking uniques under My collection brought back every unique you didn't own.
* Currency Exchange: the cheaper-currency line now also shows for items like Uncut Skill Gem (Level 20).
- My collection still shows uniques you don't have yet from the filter's own hidden tiers, but not from tiers you unticked.
- Currency Exchange: item names are read again from their own box when the first read misses them (gem icons often threw it off), and the Market Ratio is read a second way when the first finds no numbers. An item read with and without its level counts as one item, so its prices meet.
- Reload the filter in the game's options to see the change.

## 3.0.9 - 2026-12-19

* [Settings] PoE2: a new Ritual switch makes the game use your loot filter in the Ritual reward window. Rewards your filter hides are darkened.
* PoE2 price check (Alt+E): unique tablets whose only mod has no number, such as Mastered Domain, keep that mod and are searched by it.
- The Ritual switch is in Settings, under your loot filter file. It changes the game's own option, which is only in its config file. Close the game before you switch it: while Path of Exile runs, PoE Helper leaves the option alone and tells you so.

## 3.0.8 - 2026-12-19

* [Auto-tiering] PoE2: the Conquerors league items (hides, golds, irons, bloodvials and more) are priced from poe.ninja and sorted by price like currency.
* [Loot filter] PoE2: you can move items into an empty tier again, such as S for Conquerors, Catalysts or Essences.
- PoE2: the price check also gets poe.ninja's price for the Conquerors league items. Mark of Silas has no price there yet, so auto-tiering leaves it where it is.
- Auto-tiering also fills a tier FilterBlade left empty, when the tier has a price set. In PoE2, cheap items can now go to D, with the D look. A tier you switched off yourself is left alone.
- PoE2: if you made your own tier called "S tier" for the Conquerors items, its items and its look move to the real S tier, and your own tier is removed. This happens once. From then on those items move with their price.

## 3.0.7 - 2026-12-19

* Price check (Alt+E): moving the mouse away no longer closes it.
- It closes with Esc or ✕, or when you click somewhere else before using it. Once your mouse has been on it, or you pinned it, a click elsewhere doesn't close it either.
- The switch in Settings → Price check now only decides whether a click somewhere else closes it.

## 3.0.6 - 2026-12-18

* [Base ranks] PoE2: choose which item tiers your tiered rares show: 2+, 3+, 4+ or 5 only, for item level 82+ and 80–81 apart.
* [Base ranks] PoE2: unidentified rares with no tier on their label no longer show as tiered rares.
* [Loot filter] PoE2: Chancing bases are now under Bases, with a green look of their own. Heavy Belt and Utility Belt are in by default.
* PoE2 price check (Alt+E): Show in loot filter is at the top, so you don't have to scroll to it.
- PoE2: white chancing bases always get the chance look. At item level 82+, Base ranks used to give them its own.
- PoE2: designs no longer colour chancing bases. Ones a design painted turn green once; a look you made yourself stays.
- PoE2 uniques: bases with several valuable uniques, such as Wide Belt, are black on brown instead of light orange. A look you made yourself stays.
- Reload the filter in the game's options to see the changes.

## 3.0.5 - 2026-12-18

* PoE2 Expedition price check: Unique Belt, Rare and Very Rare Unique Item and Random Currency are always highlighted, and so is the most expensive reward with a price next to them.

## 3.0.4 - 2026-12-18

* PoE2 price check: every minimum starts at your item's own value, not 10% below it. There is one search now; the Crafting base, Quick price and Broad buttons are gone.
* [Tier designer] PoE2: designs no longer colour uniques. Every unique tier keeps its own unique look.
* PoE2 Expedition price check: the price and rumour labels wear your app theme's colours.
- PoE2 uniques already painted by a design get their unique look back once, when the app next loads your filter. A look you made yourself stays. Reload the filter in the game's options to see it.
- PoE2 price check: exact values find fewer listings. If a search comes up empty, lower a number or untick a mod. Normal items are searched by their base and item level.

## 3.0.3 - 2026-12-18

* [Tier designer] PoE2: applying a design no longer recolours unique rings, corrupted uniques, Vaal uniques and early league uniques. They keep your filter's own unique look.
- PoE2 loot filter: design colours already on those uniques are taken off once, when the app next loads your filter. A look you made yourself stays. Reload the filter in the game's options to see it.
- Overview: the shortcuts look and move like buttons, and the Divine and Chaos Orb rates take your theme's colours.

## 3.0.2 - 2026-12-18

* [Settings] All themes are redrawn, each with its own scene, shapes and headings: Midnight (a full moon over pine hills), Atlas (a star chart), Hideout (lanterns and a campfire), Vaal (pyramids under a blood-red eclipse) and Dark (mountains in the mist).
* [Settings] A new theme for PoE2: Breach, in twilight purple and pink. Each game remembers its own theme.
* The Alt+E price check wears your theme too, the Overview has a painting for every theme, and the app icon takes the theme's colour.
* [Loot filter] PoE2: what a Divine Orb and a Chaos Orb are worth right now, on the Overview and at the top of the Loot filter page.
- Pages fade in with a soft glow in the theme's colour. It is off when Windows is set to show no animations.
- A picture you picked for the Overview yourself stays.
- PoE2 loot filter, Currency: items that belong to other categories no longer show up under "Everything else".

## 3.0.1 - 2026-12-18

* [Auto-tiering] PoE2: new tier prices to start with: S 1 divine, A half a divine, B 0.3 divine, C 1 chaos, D 1 exalted. Prices you typed yourself stay.
* [Auto-tiering] PoE2: many items stayed in the wrong tier or had no price. Runes, Soul Cores, idols, essences, bones, alloys and ores now go where their price puts them.
* [Auto-tiering] PoE2: a hidden item shows again when its price reaches a shown tier. What you hid yourself stays hidden.
* [Settings] The price check no longer compares items with your Path of Building build unless you switch it on. PoE2 has the switch too.
- PoE2: a Chaos Orb is exactly 1 chaos and an Exalted Orb exactly 1 exalted, so they no longer fall just below their tier. A Greater Chaos Orb always counts as 3 Chaos Orbs.
- PoE2 uniques start at: S 1 divine, A half a divine, B+C 1 chaos, D 1 exalted.
- Auto-tiering counts how many of an item were sold, not what the sales were worth. With fewer than 5 sold, an item stays in its tier and says "few sold".
- A tier left with one item or none is still filled when you gave it a price.
- If you already had the build comparison on, it stays on. In PoE2 it follows your own setting now; before, it was always on.
- PoE2 Expedition price check: random unique rewards show a Headhunter and 5x Random Currency shows 5 Mirrors, as the best they can be.

## 3.0.0 - 2026-12-18

* [Auto-tiering] A new Auto-tiering page under Loot filter: every category's tiers with all their items, prices with currency pictures, the price for each tier, and one switch to put price changes into your filter automatically.
* [Auto-tiering] Hover an item to see the whole item: for uniques every unique on the base with its mods, flavour text and price. Search all categories at the top, or one category in its own box.
* [Auto-tiering] PoE2 uniques are tiered by their most valuable unique (they drop unidentified). Bases whose uniques are far apart in price go to the multi-unique tiers, unique jewels always go to S, and bases with boss-only uniques go to Boss drops.
* [Loot filter] Prices show by default, with currency pictures: in divines from 1 divine up, in exalted under 0.2 chaos (PoE2).
- PoE2 uniques: prices from poe.ninja are read in divines now (they were read as exalted, so uniques looked far too cheap).
- PoE2 uniques: precursor tablets are no longer counted as uniques, and The Taming and Temporalis don't count toward their base's value.
- PoE2 uniques get FilterBlade's colours by default; Boss drops have their own purple look.
- Auto-tiering moves an item as soon as its price crosses a tier line.
- The price checks and "Automatic price update" box moved from Loot filter to Auto-tiering.
- Loot filter: "+ New tier" is in the top row, and each tier shows its price next to its name.

## 1.0.244 - 2026-12-17

* [Loot filter] PoE2: a new League mechanics category: Conquerors, Abyss, Breach, Expedition, Essences, Delirium, Temple and Ritual, each with its own items (fluxes, bones, omens, splinters, Soul Cores and more).
* [Loot filter] PoE2: hide waystones below a tier in one click (Tier 5, 10, 13, 15 or 16). Unique waystones still show.
* [Loot filter] PoE2: the price review starts with set prices per tier (S 1 divine, A 5c, B 1c, C 0.2c, D 0.1c) and also checks fragments. Expedition fluxes are priced now.
* [Base ranks] PoE2: the price check shows a base's tier on Base ranks, with buttons to move it to another tier. A trade search says which tier its price fits.
- PoE2 sidebar: Fragments, Tablets & Keys has its own category above Waystones. Gems, Socketables and Gold are together. Uniques and Flasks, Charms, Jewels are under Bases. "Highlight specific bases" is now in Bases → Special items. Campaign currency is under Campaign. "Last league" is no longer listed; its rules stay in your filter.
- League mechanics pages only change what you see: moving a flux still moves it in your Currency tiers.
- Price review: League mechanics have their own section. The price buttons no longer show on pages that can't be priced, and Uniques has them.
- Fewer poe.ninja requests for category pictures.

## 1.0.243 - 2026-12-17

* [Base ranks] PoE2: Base ranks is one simple page. Every base has a tier, S, A, B or C. Normal, magic, rare and tiered rare items, at item level 80-81 and 82+, each show the tiers you pick with their own look, and you can see every look on the page. Everything else normal, magic or rare is hidden in maps.
- Defaults: tier S at item level 80-81 (tiered rares S and A), S and A at 82+ (tiered rares S to B).
- Bases with no price are tier C.
- Rare ranks, "show by rarity" and the item tier settings are gone; their settings no longer change your filter.

## 1.0.242 - 2026-12-17

* [Base ranks] PoE2: Normal items now decides which normal and rare items you see in maps: tier S at item level 80-81, S and A at 82+, the rest hidden. Change the tiers per item level, or turn the hiding off, under "In your filter".
* [Base ranks] PoE2: all sceptres are priced and listed on Normal items.
- Rares shown by Normal items keep their yellow text, with the tier's frame and background.
- Never hidden: corrupted items, quality 21+, 2+ sockets, and the filter's special and chancing bases.
- Normal items by class or tier is easier to read: one box per class with full base names.
- PoE2: "Show where in filter" opens the new Base ranks page instead of PoE1's.
- Base ranks pages follow your theme's colours.

## 1.0.241 - 2026-12-17

- PoE2: the Currency Exchange bar has its own section in Settings. Switched off, it reads nothing and asks poe.ninja nothing.

## 1.0.240 - 2026-12-17

- PoE2 looks a little different from PoE1 on every theme: a gold name and menu marker and a warm glow, so you can see which game you are in.

## 1.0.239 - 2026-12-17

* [Loot filter] PoE2: prices on the Loot filter page are now in chaos, like PoE1. Type tier prices in chaos or divines; prices you typed in exalted still count.
* PoE2: the game pictures are back (categories, menu, price updates). poe.ninja moved them to a new address.
* [Base ranks] PoE2: Normal items can be shown like FilterBlade: by defence type, by class or by tier. Each tier shows its in-game look, and its bases wear that look.
* Settings → Starting the app: a Quit PoE Helper button, for when the taskbar or tray icon doesn't respond.
- PoE2 price updates from before this version still show their prices in exalted.
- On Normal items, C bases are plain grey: they have no look of their own and the filter decides.

## 1.0.238 - 2026-12-17

* [Base ranks] PoE2: the base prices are now part of Base ranks: switch to "Normal items" at the top. Click or drag over bases to move them to another tier by hand.
* [Base ranks] PoE2: change the look of each tier: S, A and B normal items, and each rank of normal, magic and rare items.
- Bases you moved show ✎ and a dashed frame; the "By price" brush, or "Undo all my moves here", puts them back.
- Rank looks are used where Show by rarity keeps that rank. With "Filter decides" the filter keeps its own looks.
- The separate Base prices page is gone.

## 1.0.237 - 2026-12-17

* [Loot filter] PoE2: Base prices is out of beta, in chaos, with every base priced, jewellery and item level 80–81 too. Tiers: S 10+ chaos, A 5–10, B 2–5, C under 2.
* [Loot filter] PoE2: S, A and B normal bases now show in your filter: a white name (a normal item) on a coloured frame with a square map icon. S purple with a beam and sound, A blue with a beam, B grey. Turn it off on the Base prices page.
- Prices are the middle of the 10 cheapest instant buyouts on the trade site, on 2026-12-17.
- A base with fewer than 15 listed is at most B: so few listings often have made-up prices. These show "≈".
- C bases and corrupted items are left to your filter. Your own rules, My bases and the bases you hid come first.

## 1.0.236 - 2026-12-17

* Price check, PoE2: a desecrated mod now finds any item with that mod, like any life roll, not only desecrated ones.

## 1.0.235 - 2026-12-16

* Price check, PoE2: every tablet mod can now be searched.
* Price check, PoE2: Ventor's Gamble resistances, gem level and quality, and unidentified uniques on Exceptional bases (like Darkness Enthroned) can now be searched.
- Many other PoE2 mods worded a little differently on the trade site are found too, such as "+25 to Spirit while you have at least 200 Strength".
- A gem with no quality has a quality row: type a minimum to search for one with quality.

## 1.0.234 - 2026-12-16

* Price check: From Nothing and Impossible Escape now search with their keystone or notable.
* Price check, PoE2: every mod on a Breach tablet can be searched, including "additional Rare Monsters".

## 1.0.233 - 2026-12-16

* [Loot filter] PoE2: a new Base prices page (beta) under Endgame Rares & Crafting, next to Base ranks. It ranks endgame bases A to D by what they sell for as normal items, for item level 82+ and 80–81 apart.
- Prices are the middle of the 10 cheapest instant buyouts on the trade site, in exalted: A 50 and up, B 20–49, C 10–19, D under 10.
- Bases not priced yet show as Unknown. For now: most weapons and armour at item level 82+. The rest, item level 80–81 and jewellery come in a later update.
- The page only shows prices. It never changes your filter.

## 1.0.232 - 2026-12-16

* [Loot filter] PoE2: a new Base ranks page under Endgame Rares & Crafting. Rank your bases, then pick the lowest rank you want to see for normal, magic and rare items in maps, as on PoE1.
* [Loot filter] PoE2 Base ranks: high item level items (82+, you can change it) get their own choice, and unidentified items can show from an item tier you pick per rank.
- The ranks you keep show with your filter's own look for that rank; lower ranks are hidden.
- Never hidden by a rank: your filter's special, Breach, chancing and valuable crafting bases, items with 21%+ quality or 2+ sockets, and corrupted or mirrored items.
- The two Control Tiering pages are now one: switch between Weapons & Armours and Rings, Amulets, Belts at the top of Base ranks.

## 1.0.231 - 2026-12-16

* PoE2 price check: a normal item is compared with normal items only (untick "Normal items only" for magic and rares too).
* PoE2 price check: tablets tick their uses remaining, and a unique tablet ticks its own mods.
* [Loot filter] PoE2 Uniques page: multi-base, boss-drop and early-league uniques are on the Uniques page, as on FilterBlade.
- PoE2 price check: Breach "Fractured Crafted" mods count as fractured, and mods that grant a skill are searched.
- Price check: a "Grants Skill" mod on an item copied with Ctrl+Alt+C is read as a mod.

## 1.0.230 - 2026-12-16

* PoE2 price check: uniques with many rolls tick their 3 best, and a stat no rare can roll is always ticked.
* PoE2 price check: search for an open prefix or suffix, "Magic items only", fractured or not, and waystone pack size, rarity and drop chance.
* PoE2 price check: overquality items are searched by base and quality; charms and flasks by their base and top mods.
* While PoE2 is chosen, nothing is asked from pathofexile.com for PoE1 (stash value, saved searches, league check).
- PoE2 price check: the "magic" tag at the top now works (it ticks "Magic items only").
- PoE2 price check: rare jewels search their own base; item level above 82 is searched as 82 (no mod needs more); enchantments on gear start ticked; Crafting base ticks the open prefixes and suffixes.
- WealthyExile: Map tabs are no longer asked for (GGG never sends their maps), and a tab that came back empty waits 6 hours before it is asked again.
- WealthyExile: prices from the bulk exchange wait their turn instead of failing with "wait 15 seconds".
- Shutting down Windows with the app open no longer counts as a crash.

## 1.0.229 - 2026-12-15

* [Settings] PoE2 Currency Exchange: the price line shows again, with the item's picture instead of its name, and the bars are bigger and easier to read.
- When the exchange window is near the top of the screen, the bars go under the item row instead of over the window's title (they hid it from the screen reader, so names were read cut off, like "ment").

## 1.0.228 - 2026-12-15

* [Settings] PoE2 Currency Exchange bar: no longer pops up when talking to the NPC or when chat mentions the Currency Exchange, and stays up while you pick a currency.
- The bar shows only once the exchange window itself is read (Market Ratio, I Want / I Have).
- A quick misread or a click no longer closes the bar; it closes a second or two after the window does.
- Fewer screen reads per second while the exchange is open.

## 1.0.227 - 2026-12-15

* PoE2 price check: uniques now start with their rolls ticked (like the level on Prism of Belief), as on PoE1. A perfect roll is searched at its value.
* Price check: a unique's mods with no roll range are no longer ticked on corrupted uniques.

## 1.0.226 - 2026-12-14

* [Settings] PoE2 Currency Exchange overlay stays put: no more jumping, and the comparison no longer disappears now and then. A moment's misread by the screen reader no longer moves the bars or resets them.
- The rate bar keeps its place when the item line comes or goes, and closes about a second after the exchange does.

## 1.0.225 - 2026-12-14

* [Settings] PoE2 Currency Exchange: selling works too. With Exalted, Chaos or Divine under "I Want" and your item under "I Have", the line shows what one item brings in each currency, and marks which pays the most ("✓ most") and how much less the others bring ("−7.7%").

## 1.0.224 - 2026-12-14

* [Settings] PoE2 Currency Exchange: the line showing which payment is cheaper now shows up. Windows' screen reader skipped the window's small numbers; the Market Ratio is now read up close on its own, and long item names that wrap over two lines are read whole.
- The comparison uses the Market Ratio (the market's price), not the ratio of the amounts you typed.

## 1.0.223 - 2026-12-14

* [Settings] PoE2 Currency Exchange: the line showing which payment is cheaper now also works on PCs where reading the window's word positions failed. The app then reads the window as plain lines instead.
- Screen-reading errors for the Expedition and Currency Exchange overlays now go to the app's log (at most once a minute), so problems can be found.

## 1.0.222 - 2026-12-14

* [Settings] PoE2 Currency Exchange: the line showing which payment is cheaper now shows up. It could miss the item you picked when the screen reader misread the window's "I Want" / "I Have" labels.
- The item row is also found when the colon in the ratio is misread, or when the whole row is read as one line.

## 1.0.221 - 2026-12-14

* [Settings] PoE2 Currency Exchange: a second line under the rate bar shows what one of the item you picked costs in the payment you picked, also in Exalted. Pick another "I Have" (Exalted, Chaos or Divine) and it marks which one is cheaper to pay with ("✓ cheapest") and how much more the other costs ("+1.5%").
- Prices seen are kept for 15 minutes, so you can switch back and forth. When you have also looked at Chaos or Divine for Exalted in the exchange, those live rates are used for the comparison instead of poe.ninja's.

## 1.0.220 - 2026-12-14

* PoE2 price check: unidentified uniques (like unique jewels on a Diamond) can be searched now. Pick which unique it is, and it is searched as unidentified ones. A base with only one unique is searched at once.

## 1.0.219 - 2026-12-14

* PoE2 price check: magic items on the newest bases (e.g. Balanced Longsword) are searched on the right base again, instead of finding nothing.
* PoE2 price check: armour now shows its crafted max armour, evasion and energy shield, at 20% quality with an Iron Rune in each socket, like the crafted max physical DPS on weapons. Tick it to search for that much.
* PoE2 campaign guide: the over-levelled warning no longer pops up in the endgame (area level 65 and up) or in the Well of Souls.
- Body armours count 2 rune sockets for the crafted max, other armour 1. A corrupted item keeps the quality and sockets it has.

## 1.0.218 - 2026-12-14

* PoE2 price check: magic items on bases from the new patch (Spectral Kris and others) can be searched again. They used to fail with "The trade site doesn't list …".
* PoE2 trade search: new totals for energy shield and movement speed (mods and runes added up), and sanctified items search "Sanctified only".
- In the trade search, right-click a number box to clear it, and use the mouse wheel on the box you're typing in to step it up or down.
- The Sanctified choice is under More: Sanctified or not, Sanctified only, or Not sanctified.

## 1.0.217 - 2026-12-14

* [Settings] PoE2 Currency Exchange bar: fresher rates. When you open the exchange and the rates are more than 15 minutes old, new ones are fetched from poe.ninja and the bar updates. The bar now also shows which league its prices are from (e.g. "CoW · 4m").
- Changing the PoE2 league in Settings now switches the Expedition and Currency Exchange prices to that league at once, instead of up to an hour later.
- poe.ninja follows the in-game market with some delay (about an hour), so in a fast-moving new league the rates can still be a little off from what the exchange shows right now.

## 1.0.216 - 2026-12-14

* [Settings] PoE2: a slim bar over the Currency Exchange shows the market rates for Divine to Exalted, Chaos to Exalted and Divine to Chaos, from poe.ninja. It appears when you open the exchange and goes when you close it. Switch it off under Expedition price check.
- Each rate reads as one of the dearer orb, e.g. 1 Divine = 152 Exalted. The small number at the end is how old the prices are.

## 1.0.215 - 2026-12-13

* [Settings] PoE2 Expedition price check uses saved prices, so it never waits on the internet: poe.ninja prices are updated in the background at most once an hour, and skill gem prices are kept for 3 days and searched again only every 6 hours.
- Starting the app after a break no longer holds up the first panel while poe.ninja prices download; the last saved prices are shown and newer ones replace them when they arrive.
- A gem whose saved price is being updated keeps showing that price instead of "…". Only a gem never priced before shows "…".
- Fewer trade site searches for gem rows.

## 1.0.214 - 2026-12-13

* [Settings] PoE2 Expedition price check shows prices much sooner: about half a second after the Runeshape Combinations panel opens, instead of up to 3 seconds. It remembers where the panel was and checks just that spot several times a second.
- The whole game window is still searched every 2 seconds for a panel that opened somewhere new (Island Rumours open where you click), but now beside the quick checks, never in their way.
- Prices, rumours, screen reading and the overlay are got ready when the price check starts, so the first panel no longer waits for them; older prices stay up while new ones load.
- Reading the screen is quicker: the whole window is no longer redrawn before reading, and the picture goes straight to Windows' OCR.

## 1.0.213 - 2026-12-13

* [Settings] PoE2 Expedition price check has a new look: one price column next to the panel, cheap rows faded, rows worth 20 ex or more in orange, and the best row filled.
* [Settings] Island Rumours now show each rumour's rewards, map and a short note (from the Mobalytics Grand Expeditions guide), including Crazed Chieftain.
- Skill and support gem prices from the trade site no longer hold up your own price checks; rows still searching show "…".
- Something Fishy now shows Amulets, and Warm but Risky shows Grazed Prairy.

## 1.0.212 - 2026-12-13

* [Settings] PoE2 Expedition price check: Runeshape skill and support gem rewards ("Skill Level 20: …", "Skill: …", "Support: …") are priced from the trade site as that gem, not as an uncut gem.
- Runeshape labels stay one row tall when every row is two lines.

## 1.0.211 - 2026-12-13

* [Settings] PoE2 Expedition price check: Runeshape Combinations prices show again when other text (a stream overlay, chat) sits under the panel.

## 1.0.210 - 2026-12-13

- PoE2 Expedition price check: labels move to the left of the panel when they would run off the screen.
- PoE2 Expedition price check: labels are as tall as a row again when some rows have no price (Unique Helmet and so on) or take two lines.

## 1.0.209 - 2026-12-13

* [Settings] Price check: the popup opens the moment you press the hotkey, and the price fills in once the game has copied the item.
- Before, it waited for the game's copy, which can take most of a second when the game is busy.

## 1.0.208 - 2026-12-13

* [Settings] PoE2 Expedition price check (was Reward prices) is on by itself: Runeshape Combinations prices and Island Rumour ratings show without marking anything.
- The Runeshape Combinations panel is found by its handwritten title, short rows like "3x Regal Orb" included.
- Prices go away as soon as the panel closes, and items lying on the ground are never priced.
- Marking areas and the ritual chime are gone.

## 1.0.207 - 2026-12-13

* [Settings] PoE2 Island Rumours: ratings now show for the rumours as the Atlas writes them ("Somethin' fishy..."), wherever the panel opens.
- Rumours are matched word by word, so the handwritten names are found even when they read badly.
- The rumour panel can no longer be marked: it is always found by itself, and found again as soon as it opens somewhere else.

## 1.0.206 - 2026-12-13

* [Settings] PoE2 reward prices find the Runeshape Combinations and Island Rumours lists by themselves: no marking needed. Marking still works for other lists, and the ritual chime still needs its counter marked.
* [Settings] PoE2 reward prices can show Chaos Orbs instead of Exalted Orbs. Rewards that are currency (3x Chaos Orb, a Divine Orb) stay in their own currency.
- The price labels are as tall as the rows, show the currency picture instead of "ex", and line up in one column.
- The most valuable reward is filled orange with a star, and framed in the list.
- Short rewards like "1x Glacial Rune" no longer miss their price when the game's font makes "1x" look like "Ix".

## 1.0.205 - 2026-12-13

* [Settings] PoE2: Reward prices. Mark the reward areas on screen once; while you play, an overlay shows poe.ninja prices next to each reward row, Island Rumour ratings, and a chime when the ritual tribute is full.
* [Price check] PoE2: the most physical DPS a weapon can reach (20% quality, Iron Runes) is now its own row, unticked and rounded down. Tick it to search weapons that already have that DPS.
- PoE2: jewel mods now search the jewel version of the stat on the trade site.

## 1.0.204 - 2026-12-13

* [Price check] PoE2: a physical weapon shows the most physical DPS it can reach, with 20% quality and an Iron Rune in each socket it can have.
* [Price check] PoE2: a magic item now searches magic items, with its mods ticked.

## 1.0.203 - 2026-12-12

* [Loot filter] PoE2: tier items by their poe.ninja price, like FilterBlade. On Currency, Emotions, Catalysts, Omens, Essences and Socketables, "Set category prices" shows a price for each tier in exalted or divines and what would move; Apply moves them.
* [Loot filter] PoE2: tick Auto-update on a price page to re-tier it every hour. What moved is shown on the Loot filter page, with Undo.
- Empty price boxes use what each tier's items cost now, so a Divine Orb stays in S.
- Fragments and uniques can be tiered by price too; they are off until you switch them on.

## 1.0.202 - 2026-12-12

* [Loot filter] PoE2: rare rank pages only switch rules on or off and change their look. Which bases are in a rank is set in Control Tiering, and every rule that copies a rank (rares and magic items by item tier, normal and magic items) now follows it too.
* [Loot filter] PoE2: pages and rules have plain names ("Rank A, item tier 5+", "500+ gold, up to area level 24"), and "Only when" lines are written in words.
- Pages that mixed different things are split: hiding by weapon or armour type, quality and sockets for rank bases or chancing bases, old levelling flasks.
- Rares in high and lower waystones now hold the same rules as on FilterBlade.

## 1.0.201 - 2026-12-12

* [Loot filter] PoE2: the loot filter page is laid out like FilterBlade's Customize menu, with the same categories, sections and names, in the same order.
* [Loot filter] PoE2: rank rare bases like on FilterBlade. Under Endgame Rares & Crafting, Control Tiering shows bases by defence type, class or rank; pick Rank A-D or Untiered and click or drag over bases. Hover a base to see its picture, stats and implicits.
- The filter chat, Edit categories and pins are no longer shown for PoE2.

## 1.0.200 - 2026-12-12

* [Campaign] PoE2: the campaign guide and the experience warning stay on the game window, like PoE Overlay II: they stay up while the game can be seen (also when you tab to your other monitor) and move with the game. Drag them where you want them on the game.
* [Builds] PoE2: hovering a support gem shows which Uncut Support Gem level it needs.

## 1.0.199 - 2026-12-12

* [Price check] PoE2: choose Crafting base, Quick price or Broad (−10%) at the top of the trade panel. Traps are priced as weapons (DPS, crit, attack speed), attribute totals are shown, and a fractured mod can also be searched fractured or not.
* [Campaign] PoE2: the campaign guide is smaller, folds to one line, and only shows while the game is the active window.

## 1.0.198 - 2026-12-12

* [Campaign] PoE2: the campaign guide is now a compact panel, finds your game on any drive, and starts at the zone you are in.
* [Campaign] PoE2: a level badge shows how far you are from the area's monster level, and a separate warning pops up when the area costs you experience, with how much you lose.
- The experience penalty uses PoE2's measured formula (from GuyThatDies' campaign experience guide).

## 1.0.197 - 2026-12-11

* [Builds] PoE2: import builds from Maxroll too. Paste a Maxroll build guide or planner link; each step of the guide becomes a part with its gems and passive tree, and it goes to Path of Building like any other build.

## 1.0.196 - 2026-12-11

* [Builds] PoE2: builds are listed by class, and each one shows its class and ascendancy. A new Open in Path of Building button starts Path of Building with the build open.
- PoE2: rename or remove a part of a build you imported (✎ and ✕ next to its tabs). New imports skip parts the guide left empty.

## 1.0.195 - 2026-12-11

* [Path of Building] PoE2: the passive tree on the Path of Building page shows the passive icons, frames and your class painting again, from Path of Building PoE2's 1.0 tree.
- Fixed: Send to Path of Building broke Path of Building PoE2's settings, so it showed "Settings.xml root element missing" on start.
- Fixed: builds sent to Path of Building PoE2 opened as an empty Ranger. Send them again to get the class, ascendancy, passives and gems.
- Path of Building PoE2 doesn't have the new Shadow skills (Ruzhan's Trap, Freezing Trap, Shroud…) yet, so those gems stay empty there until it is updated.

## 1.0.194 - 2026-12-11

* [Loot filter] PoE2: updated for 1.0. Strictness now follows NeverSink's 1.0 filter, and the Loot filter page is laid out like FilterBlade's: uncut gems split into skill, spirit, support and campaign, the new Special gems, and Wombgifts under Misc.
* [Builds] PoE2: gems on the Builds page show their picture, and pointing at one opens a card with what it does. There is a new Endgame tab: import a Mobalytics build into whichever tab is open.
- PoE2: gem tiers on the Loot filter page have readable names, like "Skill gems, level 18".
- PoE2: the league section is now called Current League: Conquerors of Wraeclast, as on FilterBlade.
- Fixed: the Full guide and Endgame guide links on the Builds page didn't open.

## 1.0.193 - 2026-12-11

* [Builds] PoE2: the Levelling page is now Builds. Import any PoE2 build from Mobalytics by pasting its link, and send any build to Path of Building (or copy its code). Each level band becomes its own tree and gem set there.
* [Builds] PoE2: the passive tree shows a slider and a list with the order to take the notables. Point at a gem to see what it does.
- PoE2: passive names now show only when you point at them, and the ascendancy sits in the middle of the tree.
- PoE2: the menu has its sections back (Loot, Wealth, Guides, Tools), and Campaign and Builds have their own pictures.
- Path of Building PoE2 must be up to date for patch 1.0 to open these builds.
- Fixed: a passive's tooltip could stay on screen after moving the mouse away (also on the Atlas page).

## 1.0.192 - 2026-12-11

* [Campaign] PoE2: a campaign guide for Acts 1–4. It follows the zones you enter and shows what to do in each one, with the rewards worth getting, in a banner along the top of the game (Alt+G). Click – on the banner to see only what you need.
* [Levelling] PoE2: a Levelling page with Fubgun's Shadow trapper guide. For each level band you see the skill gems and supports (+ new, − dropped) and the passive tree with your weapon set passives, the Infiltrator ascendancy and what is new since the last band.
- PoE2: the Levelling page picks the level band from the zone you are in, and has a button to copy the guide's vendor regex.
- PoE2: the passive tree, its icons and the class painting come from GGG's tree data on GitHub, downloaded the first time you open the page and checked once a week.
- The campaign guide's route is from domistae's PoE2 leveling guide.
- Fixed: right after a new release, the app now looks for the update again in 10 minutes instead of 4 hours.

## 1.0.191 - 2026-12-10

* [My collection] PoE2: My collection now works for Path of Exile 2. The game doesn't let apps read your PoE2 stash, so tick a unique by hovering it in game and pressing your price check key (Alt+E), or click it on the page. When you have every unique on a base and none is worth much, your PoE2 loot filter hides that base.
- PoE2: every category on the Loot filter page and every page in the menu has an item picture.
- Fixed: the Path of Building icon in the menu could turn into a plain icon after switching games.

## 1.0.190 - 2026-12-10

* [Loot filter] Fixed: in PoE2, the Loot filter page listed PoE1 items (Mirror Shard, Awakener's Orb, Eldritch currency…) as missing from your filter, and suggested PoE1 names when adding an item. It now only uses PoE2 items.

## 1.0.189 - 2026-12-10

* [Loot filter] PoE2: the Loot filter page is grouped like FilterBlade's PoE2 menu: Currency & Rewards, Endgame, Campaign and Miscellaneous.
- PoE2: price updates from PoE1 (cluster jewels, divination cards) no longer show on the PoE2 Loot filter page. Each game keeps its own list of price updates. The old list starts empty once.
- Fixed: undoing a price update didn't put cluster jewels back.

## 1.0.188 - 2026-12-06

* [Path of Building] Path of Building works in PoE2, with your Path of Building PoE2. Import your character there and save: the price check then shows what an item does to your build.
- PoE2: the Path of Building page, the item tester hotkey and the price check's build comparison use Path of Building PoE2, found by itself. Each game keeps its own Path of Building setup.
- PoE2 has no character snapshot (GGG only lets Path of Building itself read PoE2 characters). The build you saved last in Path of Building PoE2 is the one used.
- Not in PoE2 yet: the levelling guide, timeless jewels and finding a better item on trade.

## 1.0.187 - 2026-12-06

* Undo after importing someone's loot filter or app settings now brings back your own settings, even after importing two in a row.
* Fixed: a crash or power cut while the app was saving could wipe all your settings. A damaged file is now kept as a .bad copy in the app's data folder.
- Price checks no longer wait minutes when pathofexile.com or poe.ninja stops answering: a request gives up after 30 seconds.
- Net worth history takes about a fifth of the space on disk, so snapshots save faster.
- Path of Building: one failed start no longer makes the next request fail too.
- "GGG requests used today" starts again at your midnight, not at midnight UTC.

## 1.0.186 - 2026-12-06

* [Settings] A new look, Vaal: blood red on near black. Pick it in Settings → Appearance.

## 1.0.185 - 2026-11-28

* [Loot filter] Fixed: the filter chat's "Sign in" and "Install Claude Code" buttons showed "Claude could not be found" on some PCs.

## 1.0.184 - 2026-11-28

* [What to farm] What to farm works in PoE2: poe.ninja's PoE2 prices in exalted, one card per league mechanic (Abyss, Breach, Delirium, Ritual, Expedition, Essences, Runes, Soul cores and more), with the 7-day change.
* The Wraeclast and Vastiri looks are gone again: the app is back to Midnight (Settings → Appearance has the others).
- PoE2 What to farm: click a mechanic for every item's price and its price history. Only poe.ninja is asked, at most once an hour per list.

## 1.0.183 - 2026-11-28

* PoE1 and PoE2 each have their own look: Wraeclast (leather, old gold and rust) in PoE1, Vastiri (cold stone, bronze and rune blue) in PoE2. Settings → Appearance has the others.
* PoE2 has its own Overview: the league, the Divine Orb in exalted, shortcuts and your recent price checks, with a new picture for each game.
* [Chat macros] Chat macros work in PoE2, with their own F1 to F5 list.
* [Settings] Settings in PoE2 mode only show what PoE2 uses.
- New Overview pictures, painted for PoE Helper: a ruined cathedral on a sea cliff (PoE1) and a desert temple under an eclipse (PoE2). Each game can have its own picture of yours.
- In PoE2 mode the lab and Path of Building hotkeys are off, so those keys are free in game.
- PoE2 chat macro ideas leave out PoE1 places (Kingsmarch, Menagerie, Mine…).

## 1.0.182 - 2026-11-28

* [Settings] Path of Exile 2: a PoE1 / PoE2 switch at the top of the menu. In PoE2 mode the app is "PoE2 Helper" with a price check, loot filter and Tier designer for PoE2.
* PoE2 price check: the same hotkey and popup, priced from poe.ninja's PoE2 lists in exalted and divines, with the trade search on the PoE2 trade site.
* [Loot filter] PoE2 loot filter: pick NeverSink's (or FilterBlade's) PoE2 filter from My Games\Path of Exile 2 and change tiers, looks, strictness and new tiers like in PoE1. The filter chat works too.
* [Tier designer] The Tier designer works on PoE2 filters: tiers S to E are Tier 1 to 6.
- PoE1 and PoE2 each keep their own filter, tiers, looks, strictness and design. Switching the game never changes the other one.
- PoE2 filters get only the parts that work in PoE2: no base ranks, cluster jewels, talismans, Giga or other PoE1 items, which would stop the game loading the filter.
- PoE2 item pictures (Divine Orb and the rest) are PoE2's own.
- The PoE2 price check popup shows whether your PoE2 filter shows the item, with "Show in loot filter".
- PoE2 price check: runes, desecrated mods, spirit, rune sockets and waystone tiers are read; resistances, life and chaos resistance are searched as totals.

## 1.0.181 - 2026-11-27

* [Loot filter] Every filter gets its own Giga and Big belts tiers again. A filter you switched to started without them; it gets them now.
* [Loot filter] Filter chat: "how does Chaos Orb look" (and "show me…", "what does … look like") draws its label everywhere it's tiered, single drops and stacks, with its beam, map icon and sound.
- Filter chat: everyday words aren't "corrected" into item names any more ("does" stayed "does").

## 1.0.180 - 2026-11-27

* [Loot filter] Filter chat is easier to find: a blue "Ask the filter chat" button and a round chat button in the corner.
* [Loot filter] The chat knows nicknames (ex, divs, alch, alts, chrome, gcp, decks, small stacks…) and fixes typos ("seprate the beastiery thred") without Claude. "Hide every thread except Legion, Bestiary and Abyss" works too.
* [Settings] Claude in the chat: buttons to install Claude Code and to sign in, with the steps shown, and whether you're signed in.
- Filter chat: Claude remembers the last few messages and sees the filter's matching items, so "those three" and short names work; it's only asked when the set phrases can't do it.
- Filter chat: "abyss, bestiary and legion thread" means all three Threads; a new tier for several items is named after them ("Threads").

## 1.0.179 - 2026-11-27

* [Loot filter] Filter chat: "Separate Legion Thread, Bestiary Thread and Abyss Thread" gives each its own tier, and small typos in item names are understood.
* [Settings] Filter chat and Claude: see if Claude Code is found on this PC, check again after installing it, and test that it answers.
- Filter chat: a message it doesn't understand gets a short reply with examples instead of the whole list.

## 1.0.178 - 2026-11-27

* [Loot filter] Filter chat: press "Chat" and tell the app what to change, like "Separate Stacked Decks into a new tier", "Hide Scroll of Wisdom", "Make Stacked Deck red" or "Is Stacked Deck visible?". Type "help" for the list.
* [Loot filter] With Claude Code installed and signed in, the chat uses your own Claude subscription, so you can write anything. It can only change your filter, never the app.
- Filter chat: new tiers (with items or empty), moving and hiding items everywhere they're tiered (stacks too), showing items the filter hid, whole tiers (hide, show, off, stack size, rename), looks (colours, beam, map icon, sound, text size, copy a look), "how does it look" with the drop labels, and Undo.

## 1.0.177 - 2026-11-27

* [Loot filter] "Import a filter file": copy any loot filter (a friend's, a download, an online filter's file) into your filter folder and use it here.
* [Loot filter] Each filter keeps its own setup (what you hid and moved). A new filter starts with only what it hides itself; switching back brings your setup back. Your looks, strictness and unique collection are the same for every filter.
- Loot filter: currency moves between stack tiers with different stack sizes (5, 4, 3, 2) now; each tier keeps its own size.
* [Price check] A unique's own version is priced: Mageblood by its number of flasks, Lightpoacher and other abyss uniques by their sockets.
- Price check: Light of Meaning's line is ticked; a corrupted jewel's resistance isn't searched as "any element" any more (Harvest can't change it).

## 1.0.176 - 2026-11-26

* [Crafting] Opens on a start page: pick a base or import an item. "‹ All bases" takes you back there.
* [Crafting] Prefixes and suffixes side by side, and every kind of mod on one page: the base's, each influence's, Exarch and Eater implicits, and Veiled. The buttons at the top jump to a part. Your imported item opens in a popup with "Show item".
* [Map regex] Map mods: the 8 mods most builds skip (no Leech, steal charges, no regen, less cooldown recovery, less recovery rate, less block and armour, less aura effect, less max resistances) use poe.re's search pieces and start as favourites.
- Regex: a map search no longer skips Tier 17 maps by a T17 mod you didn't pick (an "ecov" piece was also in a T17 Leech mod), and its pieces have no "-" any more.
* [Atlas strategies] Ctrl+V a screenshot (Print Screen or Win+Shift+S) on the page to read your tree from it, or press "Paste screenshot".

## 1.0.175 - 2026-11-26

* [Crafting] A new look, like Craft of Exile: the base and "Import an item" at the top, a table for prefixes and one for suffixes (then one each for an influence you pick) with Tiers, item level, Weight, Type % and Weight %, and your item on the right as the game shows it. Your item's mods are marked in the tables. "Try crafts" is gone.
* [Regex] New Flasks page: tick the flask mods you'd keep (every tier, with the item level each needs) and choose "A prefix and a suffix", "Any one" or "Every one".
* [Regex] Map mods: Quality is back (quantity, rarity, pack size, currency, threads, divination cards), "Reach all / Any one" for the numbers and for quality, a P / S mark on each mod and "Prefixes / suffixes apart" to list them separately.
* [Regex] Map mods: the search pieces are a little longer and safer, like poe.re's: no more 2-letter pieces ("a d", "c m") that could also be in a rare map's random name and skip the wrong map. Checked against every map mod line the game has: each piece finds its own mod and no other.
- Regex: wanted mods are blue and skipped ones orange (they were green and red).
* [Crafting] Checked against Craft of Exile for every base type: the mods that were missing are in (the Elder and Shaper "Socketed Gems are Supported by…" and "Grants Level 22 Wrath Skill" mods and others), event-only mods are out, and Warstaves and Ghostflame Blade roll what they really roll.
* [Price check] An item that isn't fractured is no longer compared with fractured ones ("Not fractured", under More; a fractured one is compared with fractured ones).
- Crafting and Regex: Mycelium Core is no longer listed with the jewels.

## 1.0.174 - 2026-11-26

* [Price check] An item that isn't mirrored is no longer compared with mirrored copies ("Not mirrored", under More; a mirrored one is compared with mirrored ones).
- Price check: a Manifold Ring's open prefix and suffix count its "+1 Prefix / -2 Suffix Modifiers allowed" (it said 2 open suffixes).
* [Crafting] Cluster jewels (Small, Medium, Large), as on Craft of Exile: pick the small passives (the enchantment, read from your item when you paste one) and see which notables and other mods can roll and how likely. Try crafts works on them too: a Small one never gets a second notable, as in the game.
* [Price check] Fixed mods that couldn't be searched: "Grants Call of Steel", "Trigger Level 10 Void Gaze…" (the game hides an invisible character in skill names), "Critical Strikes with Spells inflict Impale", and two-line mods like Arn's Anguish's "Linked Targets…".
- Price check: a unique's quoted flavour text (timeless jewels) no longer shows as mods.
* [Price check] The Tides of Time: "Life Flasks gain 0 Charges" was read as 1.5. Small whole-number rolls (0-3 charges) search their own number, and a roll at the bottom of its range starts unticked.

## 1.0.173 - 2026-11-25

* [Atlas strategies] Read your tree from a screenshot: open the Atlas passive tree in the game, zoom all the way out and take a screenshot. Then click "From screenshot" at the top (a new strategy) or in a strategy (its tree), or paste it on the page with Ctrl+V. Several zoomed-in screenshots work too. Check it against the game after: notables with a choice still need it picked.
* [Price check] "Socketed Gems are Supported by Level 20 Hypothermia Support" (and other socketed supports) is found on the trade site in both of its spellings.
- Price check: a mod the trade site's list doesn't know is written to the log with its exact text, to find out why.

## 1.0.172 - 2026-11-25

* [Price check] A unique's lines are ticked one by one, even when the game puts them under one heading (Sublime Vision's aura effect, curse and aura are three ticks now).
- Price check: a unique's flavour text no longer shows as a mod when "Foil Unique" or "Shaper Item" follows it.

## 1.0.171 - 2026-11-25

* [Price check] A timeless jewel is searched by its exact number (Commissioned 28120 coins…), not "28120 or more".
* [Price check] A magic item's "magic" tag is ticked: the search is for magic ones only. Click the tag (or untick "Magic items only") to include rares.
* [Price check] Uniques that come in versions search for the same version: Sublime Vision's aura, Thread of Hope's ring, Forbidden Flame/Flesh's notable, Megalomaniac's notables, Impossible Escape's keystone, Aul's Uprising's aura, Split Personality's stats and more.
* [My collection] Fixed: a base your filter doesn't name (Imbued Wand) was left out of "Remove not valuable from loot filter". Gear bases on the trade site's item list now count as real names too.
- Loot filter: Update prices (by hand or automatic) and its Undo write the filter once, not once per tier.
- Loot filter: the ▲ / ▼ price arrows are blue and orange, like the rest of the app (they were green and red).

## 1.0.170 - 2026-11-24

* [Tier designer] A hidden currency tier now says when stacks of its items still show (NeverSink shows stacks of 3+, 6+… in their own tiers first), with "Hide the stacks too".

## 1.0.169 - 2026-11-24

* [Map regex] Fixed: maps with a curse could be hidden by mistake (a skipped mod's search piece matched the curse's reminder text, like "-15% to all Elemental Resistances"). Every piece is now checked against the reminder texts too, as poe.re does.
* [Map regex] 3.30 map lines: "Atlas Drops" (quantity) and "More Threads" searches work again, and 9 new 3.30 map mods are listed (Mirage, Wildwood, Beyond evocators, buried Sentinels, Mirror of Delirium).
* [Tier designer] Picking a sound (or dropping in your own, or moving the volume) saves it straight away: no Done and Save look needed.
* [WealthyExile] Sold or bought something in the middle of a session? Leave those items out (all or some) and the session's profit counts only what you farmed. Atlas strategies use the same numbers.
* [Atlas strategies] "Copy to My strategies" puts a guide's strategy in your own list, to change as you like.
* [Atlas strategies] The guide websites (poeatlasplanner.com and maxroll.gg) are checked once a week: new strategies there are added by themselves. "Check now" at the bottom of the list checks straight away.

## 1.0.168 - 2026-11-24

- Atlas strategies: a passive's tooltip no longer stays on screen after the mouse leaves the tree (switching windows, scrolling, or moving off fast).
* [Atlas strategies] Fixed: current poeplanner.com atlas tree links came in with almost no passives (poeplanner changed its link format). Older links still work.

## 1.0.167 - 2026-11-24

* [Atlas strategies] Find strategies by mechanic, name or author (type "legion": the ones with the most Legion passives come first). The list is split into "My strategies" and one folding section per website.
* [Atlas strategies] 11 farming strategies from maxroll.gg are added in their own section: Blight and Flora, Essences, Rare monster stacking, Stacked Deck Cloister, Bestiary, Harvest, Incursion, Map farming, league start, and Conqueror and Nightmare boss rushes, with their threads and maps.
- Atlas strategies: a maxroll.gg tree now leaves out passives its author took back out.
- Atlas strategies: each card shows its 3 biggest mechanics with their passive counts, who made it, its threads and its cost a map.

## 1.0.166 - 2026-11-24

* [Trade searches] New look: each search shows its cheapest listing in big numbers, and whether it's at your price (✓) or how far above it (↑ 23 div above your 220).
* [What to farm] New "Nightmare boss rush" group: Nightmare Map prices next to the uber boss fragments they drop (Cosmic, Reality, Devouring, Blazing, Echo and Memory fragments…) and Yoke of Suffering, with their 7 day moves.
* [Price check] A Foulborn unique's Foulborn mod starts ticked, with its roll.
* [Price check] Jewels (cluster, abyss and normal ones) are compared with jewels in the same state: not corrupted and not fractured, unless yours is. Both can be changed under More.

## 1.0.165 - 2026-11-23

* [Settings] "Make a report" puts the logs, your settings and your loot filters in one zip on your Desktop. When something is wrong, send that file to whoever helps you. Your login is never in it, and nothing is sent by the app.
* [Tier designer] Fixed: with "Show all currency" on, a currency tier you hid could still show in game (when your FilterBlade filter already hid it). Your Hide is now always kept, and tiers that "Show all currency" brings back say so.
* [Atlas strategies] 17 ready-made strategies from the poeatlasplanner.com guide are added to your list: league start trees, farming trees (Blight, Legion, red altars, Strongboxes…), Ultimatum and one-mechanic thread trees. Each says whose tree it is. Delete the ones you don't need.
* [Tier designer] Picking a strictness first lists what would change: every tier that would be hidden or shown again, by category, with its items. Switch from there or cancel.
- Tier designer: the "Off" button only shows on tiers your filter switched off, so you can switch them back; everywhere else it's Shown or Hidden.
- Report: the zip holds poe-helper.log, poe-helper-errors.log, settings.json (without your POESESSID, account name or contact), the filter you picked, the filter the game reads, and a short summary (version, Windows, strictness, hotkeys).

## 1.0.164 - 2026-11-23

* [Atlas strategies] A finished session has an "Open in WealthyExile" button that shows that session there.
- WealthyExile: the League and Price league boxes are gone from the top bar.
* [Atlas strategies] Pick the maps you run from a list: normal T16, Originator, Nightmare, Conqueror, Shaper guardian, Elder guardian and more. poe.ninja's price for them goes into the cost a map (type it for Originator maps).
- Atlas strategies: the map kind is a plain list (the old box only showed the kind already picked). A normal T16 map now counts its price too. Delirium Orbs are picked from a short list, cheapest first, with their prices; any other item can still be typed.
* [Atlas strategies] Paste a maxroll.gg farming strategy (the guide page or its planner link): its atlas tree, threads and map come in with it.
- Atlas strategies: a maxroll.gg strategy brings its fullest tree step, its choice passives, its threads (when the strategy has none yet), its map and its name (for a new strategy).
* [Map regex] Mods you skip are now caught on rare maps too: with several mods picked, a mod was sometimes only found by its name, which only magic maps show.
- Map regex: search pieces can use a number (\d+) or the end of a line ($), as poe.re does, so more mods get a piece of their own ("Monsters have #% increased Area of Effect" no longer also skips the Unique Boss's area mod).

## 1.0.163 - 2026-11-23

* [Atlas strategies] A strategy can use up to 3 kinds of thread a map, each with its own count. The item box suggests Delirium Orbs instead of scarabs and fragments.
- Atlas strategies: threads are set per kind (1 to 8 each, up to 10 with Unwavering Vision); a new row appears once the last one is used. The cost a map adds each kind of thread. A strategy saved with one thread keeps it.

## 1.0.162 - 2026-11-23

* [Settings] Crashes and errors are now written to an error log. If the app breaks, press "Open logs" in Settings and send poe-helper-errors.log and poe-helper.log.
- Error log: crashes of the app, its windows and Path of Building, errors on any page, a window that stops responding and a run that didn't close normally are written to poe-helper-errors.log with where they happened. Your POESESSID is never written. The log also notes when the filter is rewritten many times in a row, and what asked for it.
* Price check: an Originator map no longer shows the plain T16's 2c from poe.ninja (poe.ninja doesn't list Originator maps): the trade search gives its price.
- Price check and WealthyExile: Originator and Shaper / Elder influenced maps get no poe.ninja price (poe.ninja has no line for them, and the plain map's price was far too low). A map's trade search leaves out unique maps of the same tier.
* Price check: each Inscribed Ultimatum listing shows what it asks you to sacrifice and how many (Chaos Orb ×10), since the trade site can't search by the amount.
* Price check: an Inscribed Ultimatum that swaps for a unique searches only by that unique (reward type, sacrifice and monster life start unticked).
* Price check: an Inscribed Ultimatum's "more Monster Life" (30, 70, 120 or 200%) is searched at exactly its value, shown first in bold with "★ raises the reward", with buttons for the other values.
- Price check: on an Inscribed Ultimatum, "more Monster Life" (more monster life, bigger reward) is ticked at exactly its value, listed first and marked. It only comes as 30, 70, 120 or 200% (checked on the trade site); buttons under it search another of these. "Increased Monster Damage" is listed with its number too, unticked.

## 1.0.161 - 2026-11-23

* Price check: Inscribed Ultimatums are searched on the trade site by their reward and sacrifice (and the unique for a unique reward); the challenge and each modifier can be ticked too.
- Price check: an Inscribed Ultimatum was sent to the bulk exchange. It now gets a normal search with the trade site's Ultimatum filters: reward type and sacrificed item ticked, the reward unique ticked for a unique swap, the challenge type and area level unticked, and its modifiers listed (unticked).

## 1.0.160 - 2026-11-23

* Price check: maps compare with maps like them: a not corrupted map searches not corrupted ones, and an Originator map no longer finds Originator maps that are also conqueror, Elder guardian or Shaper / Elder maps.
- Price check: a map that isn't corrupted searches "not corrupted" (it can be changed in the search). The special map implicits a map doesn't have are left out of its search: conqueror citadels, Elder guardians, Shaper or Elder influence and the Originator's Memories. A plain T16 no longer finds these special maps, and each special map only finds its own kind.

## 1.0.159 - 2026-11-23

* [Loot filter] "Always show": select items in a category and click "◉ Always show". They keep moving with their price, but never into a hidden tier: the lowest shown tier is as low as they go.
* [WealthyExile] A map stash tab GGG sends no items for is named under the tabs, so it doesn't just look empty; maps in a normal or quad tab are counted.
- Loot filter: "◉ Always show" in the bar under selected items (click again to undo). The price review and hourly auto-tiering still move these items up and down with their price, but stop at the lowest shown tier instead of hiding them; one that is hidden now moves to the lowest shown tier straight away. They have a blue ◉ mark. Moving one to a hidden tier yourself still works.
- WealthyExile: GGG's stash request gives back no items for a map stash tab. The page now says so under the stash tabs instead of showing the tab at 0. The log notes what GGG sends for an empty tab, to look for a way to read map tabs.

## 1.0.158 - 2026-11-23

* [WealthyExile] Maps are priced right: a plain T16 at its own price (it was priced as a conqueror map), conqueror and Elder guardian maps at theirs, Nightmare and Vaal Temple maps too.
* Price check: a conqueror map (Map contains Baran's Citadel…) gets the conqueror map price, not the plain map's.
- WealthyExile and price check: poe.ninja lists each 3.30 map base several times (the plain map, its four conqueror maps and four Elder guardian maps). The map's implicits now decide which line it is; a plain map takes the plain line. Before, every T16 map in your stash counted 35c (a conqueror map's price) and the price check gave a conqueror map the plain 2c.

## 1.0.157 - 2026-11-23

* Price check: a Foulborn unique's Foulborn mod is purple with a "Foulborn" mark, and "Foulborn only" can be ticked or unticked (the Foulborn chip in the header does it too).
- Price check: a Foulborn unique is searched as Foulborn ("Foulborn only", ticked); untick it to compare with every copy of the unique. Its Foulborn mod is shown in purple with a mark and starts ticked.

## 1.0.156 - 2026-11-23

* [Crafting] A search box for the mods: type "attack speed", "fire res", "Elder"… and every list shows only the matching mods.
* [Crafting] Searing Exarch and Eater of Worlds implicits at the bottom: what each Ember or Ichor tier can give the base, with its chance.
- Crafting: the mod search looks through every tier's text, the tags and the influence of each mod, in the prefixes, suffixes, influence, eldritch and veiled lists. All the words you type must match, in any order.
- Crafting: body armours, helmets, gloves, boots and amulets list their Searing Exarch (Eldritch Ember) and Eater of Worlds (Eldritch Ichor) implicits. Pick the orb tier (Lesser to Perfect); each implicit shows its roll at that tier and its chance, and the "while a unique enemy / pinnacle boss is in your presence" ones from the tiers that can give them. Opening one lists it at every tier.

## 1.0.155 - 2026-11-23

* [Base ranks] Fated rares with an influence are hidden by your rare ranks too.
* Price check: a mod with two lines ("Supported by Burning Damage" + "increased Burning Damage", Urchin's armour + life, crafted gem level + area) is one row with one tick box.
* Price check: weapons have physical, elemental and total DPS rows; each is ticked only when the weapon has a good mod for it (tier 3 or better).
- Price check: the lines of one mod (influence mods like "of the Elder", hybrid mods, two-line crafts) are one row: the tick box and the tier once, in the middle, each line with its own min and max.
- Price check: a weapon's DPS is three rows (physical, elemental, total), each at 90% of the weapon's number at 20% quality. Physical DPS starts ticked when an increased or added physical damage mod is tier 3 or better, elemental DPS when an added fire, cold or lightning damage mod is, and total DPS when both are. Nothing good: none ticked. Read from the item's mod list (the price check hotkey copy).
- Base ranks: the "fated rares below rank" hide left out fated rares that also have an influence, so a Fated Turquoise Amulet (Tier 2) with an influence icon still showed. A fated rare now counts as its base whether it has an influence or not.

## 1.0.154 - 2026-11-22

* [Atlas strategies] Trees from poeatlasplanner.com can be imported (with their multiple-choice picks).
* [Atlas strategies] More map kinds (Conqueror, Elder and Shaper guardian, Vaal Temple…), or type your own; a map that isn't a normal one adds its poe.ninja price to the cost a map.
- Atlas strategies: map kinds Conqueror maps, Elder guardian maps, Shaper guardian maps, Nightmare (Valdo) maps, Vaal Temple maps and tier 16 Blighted / Blight-ravaged maps are priced from poe.ninja (the middle price of the four Conqueror maps); the price shows next to the kind and is added to the cost a map, which now lists what it is made of. Type your own price to use that instead. Any kind can be typed in.

## 1.0.153 - 2026-11-22

* Price check: a temple's area level is searched too (at least its own, ticked; you can change it).
- Price check: a Chronicle of Atzoatl's search has an "Area level" row, ticked, with the temple's level as the minimum (the trade site's Area Level filter).

## 1.0.152 - 2026-11-22

* Price check: unidentified uniques with quality ("Superior Lich's Circlet") are found again.
* Price check: temples (Chronicle of Atzoatl) are searched on the trade site by their rooms; Apex of Atzoatl, Locus of Corruption and Doryani's Institute are ticked when open.
- Price check: a Chronicle of Atzoatl lists its open and obstructed rooms; each one can be ticked and is searched as that room, open or obstructed. Before, it went to the bulk exchange.
- Price check: an unidentified unique with quality shows its base as "Superior <base>"; the word is now taken off, so the uniques on that base are listed and the trade search finds it.

## 1.0.151 - 2026-11-22

* [Atlas strategies] New page: Atlas strategies. Save each way you farm with its atlas tree (imported from a link or clicked together), threads and maps, and start sessions that WealthyExile measures.
- Atlas strategies: paste an atlas tree link from pathofexile.com, poeplanner.com, hypostasis.faith or wealthyexile.com. The tree is drawn (drag, zoom), and pointing at a passive shows what it does; click a multiple-choice passive to pick its option. The tree's effects are added up and grouped by league mechanic; pointing at a group lights up its passives in blue.
- Atlas strategies: "Edit the tree" lets you make or change a tree by hand. Point at a passive to see the path it would take (dashed) and how many points; click to take it. Clicking a taken passive removes it and the passives only linked through it (shown dashed orange first). Undo, Clear tree, and a points counter (150 max). A tree made here gets a pathofexile.com link.
- Atlas strategies: pick the thread and how many a map (with today's poe.ninja price), the map kind (Originator, Mirage, Nightmare…) and other items you put in each map; the cost a map is shown.
- Atlas strategies: "Start session" starts a WealthyExile session for that strategy (a snapshot now and when you stop). The strategy lists each session's time, gain, gain per hour and, with Client.txt set, maps run and gain per map. Links to open the tree on pathofexile.com or copy a hypostasis.faith link.
- The atlas tree comes from GGG's own atlas tree data on GitHub, read once a week; node pictures from GGG's image server, like the rest of the app.
* [Loot filter] Items from an old league that are still in your tier changes (last league's scarabs…) are pointed out, with a button to remove them.
* [Loot filter] Cluster jewel auto-tier no longer moves a jewel back and forth every hour when its price sits near a line.
* Price check: a Large Cluster Jewel's two-line enchant (Claw and Dagger, Axe and Sword…) can be ticked and searched again.
* Price check and WealthyExile price new currency poe.ninja doesn't list yet (Originator's Exalted Orb…) from the bulk exchange.
* [Loot filter] When a newer NeverSink filter is out, the Loot filter page tells you to update yours on FilterBlade.
- Loot filter: the page reads the NeverSink version in your FilterBlade filter and, once a day, the newest release on GitHub. If yours is older, it says so with an "Open FilterBlade" button. Without internet, it warns once the filter is over 90 days old. "Not now" hides it until the next NeverSink version.
- Price check and WealthyExile: currency, fragments and cards poe.ninja has no price for yet get the 3rd cheapest online price on the bulk exchange, marked "Bulk exchange". Each one is checked at most once an hour, and a snapshot checks at most 5 new ones.
- Price check: a cluster jewel enchant written on two lines (Claw + Dagger, Axe + Sword, Staff + Mace, Bows, Trap + Mine, flask Life + Mana) is one row, ticked, and searched as that enchant.
- Loot filter: tier changes for items neither your FilterBlade filter nor this league's poe.ninja knows are listed at the top of the page with "Remove them"; nothing is removed unless you click it. The log notes left-out names only when they change, not on every write.
- Loot filter: cluster jewel auto-tier changes a jewel's level only when its price is clearly past the line (20%), and keeps it when poe.ninja has no price that hour. Before, jewels around 10c or 50c flipped every hour.
- Loot filter: the Uniques page lists uniques whose base is in none of your unique tiers (new bases like Eye Gouger or Vaal Aspect get only the catch-all look); click one and pick a tier.
- Path of Building closing itself after 5 minutes unused is logged as that, not as a stop while working.
- Price check: more lines are found on the trade site: "75% slower" (stored as faster, The Infinite Pursuit), a shield's "+5% Chance to Block", a Medium Cluster Jewel's "1 Added Passive Skill is a Jewel Socket", and map mods like "Monsters Inflict Withered" (100% chance).

## 1.0.150 - 2026-11-20

* [What to farm] Click a league mechanic to see the price of everything it drops. The page now shows league mechanics only.
* [Loot filter] The Currency catch-all tier lists the items that land in it (new ones like Originator's Exalted Orb too), so you can drag them into a tier.
- Loot filter: a catch-all tier ("Items not listed in another tier land here") shows the currency or fragments your filter doesn't list in any tier, with their poe.ninja price ("new" when only the trade site knows it yet). Drag one into a tier to give it that tier's look; it's added to your filter as written.
- What to farm: "All N prices" (or the mechanic's name) opens every item of that mechanic with its price, 7-day change and how much trades; sort, search, and a price graph per item.
- What to farm: league mechanics only (Eldritch altars, Breach, Legion, Delirium, Harvest, Ultimatum with the catalysts, Blight, Essence, Delve, Ritual, Kingsmarch, Expedition, Necropolis, Wickerman, Bestiary, Incursion, Incubation); plain currency, scarabs and cards are gone from it. Big price moves are blue (+) and orange (−).

## 1.0.149 - 2026-11-20

* [Loot filter] Fixed: with "Show all currency" on, small stacks of hidden currency (Clear Oil…) showed up in the Big stacks look.
- Loot filter: "Show all currency" no longer switches on the filter's empty stack tiers (Big stacks Tier 6…). With no item list, they showed every stack of 6 or more currency, hidden ones too.

## 1.0.148 - 2026-11-20

* [WealthyExile] New Changes tab: what changed between two snapshots and where the profit came from. It opens after you take a snapshot.
- WealthyExile → Changes: the change since the snapshot before (or 1 hour, 24 hours, a week, a session's start, any snapshot), split into loot, spent or sold, and price moves. Below: the categories it came from, the new loot, what's gone, and the price moves of what you held.
- Price check: invitations (Incandescent, Screaming and the others) are searched with instant buyout instead of the bulk exchange, whose offers for them are mostly fake. Item level no longer counts for them.
- Price check: Corpse Rose's "+3 to maximum Blooms" is found and ticked, and "after spending 17% of your Maximum Life" is searched as 18% or less (less is better).

## 1.0.147 - 2026-11-19

* [Crafting] New "Try crafts" tab: craft on your own item or a fresh base with currency, the bench, Harvest and fossils, and click the mods you want to get the best fossils for them.
* [Loot filter] You can move currency between the stacked tiers (Big stacks, Small stacks, scrolls) again.
- Crafting → Try crafts: a craft emulator. Paste your item (or start from a base), then use Transmutation to Divine Orbs, bench crafts (including "Prefixes / Suffixes cannot be changed" and "Cannot roll Attack / Caster"), Harvest (reforge with a tag, add a tagged mod, change a resistance, influence reforge) and resonators with up to 4 fossils. Undo, a log and a count of what you used.
- Fossils: click the mods you want and it finds the best set of up to 4 fossils for them (every set is checked), with the chance of hitting them all in one resonator against a Chaos Orb. "Use these" picks that set.
- Tier designer: the preview shows real items from your own currency tiers (the best-known one in each), so moving Chaos Orb to a lower tier moves it in the preview too.
- Loot filter: the stacked currency pages take drags, "Add an item" and new tiers again. Every tier there has the same stack rule, so moving an item between them is safe.

## 1.0.146 - 2026-11-19

* Price check works for Blighted and Blight-ravaged maps again, magic ones included.
- Price check: Blighted and Blight-ravaged maps are priced from poe.ninja by tier, and the trade search finds them by their blight implicit (anointed up to 3 times for Blighted, 9 for Blight-ravaged) and tier.

## 1.0.145 - 2026-11-18

* [Settings] Two new hotkeys under Price check: one Alt + left click, and one left click, where your mouse is. One click per key press, only while the game is in front.
- Settings → Price check: "Alt + left click" and "Left click" hotkeys. Off until you set a key. Each press does one click where the mouse is, and only while Path of Exile is the window in front.

## 1.0.144 - 2026-11-18

* [Crafting] Tick the mods you want: Best blockers shows which bench craft raises your chance of hitting them the most.
* [Crafting] New sections: each influence's own mods, and what Veiled mods can unveil into.
- Crafting: a blocker takes a slot and stops its kind of mod rolling; hybrid crafts stop two kinds, and "Cannot roll Attack / Caster Modifiers" stops every attack / caster mod on both sides. Each blocker shows its cost, what it blocks and the chance before and after. Blockers that would block what you want are left out.
- Crafting: Influence mods (pick Shaper, Elder, Crusader, Hunter, Redeemer or Warlord) and Veiled mods (with the chance each is among the 3 you're offered).

## 1.0.143 - 2026-11-17

- Loot filter: if you made a Stacked Deck tier in Currency, stacks of Stacked Decks (3 or more, 6 or more) get their own Stacked Deck tier too, with the same look.

## 1.0.142 - 2026-11-17

- Price check: normal cluster jewels get their poe.ninja price (by their enchantment, passive count and item level).

## 1.0.141 - 2026-11-17

* Mercenary Warrants are searched the way Awakened PoE Trade does it: primary skills always, supports only on their own skill and at their tier or better, weak "brick" skills left out.
* [WealthyExile] Threads, invitations, Wickerman parts, 3.30 maps, normal cluster jewels and shards are now counted.
- Warrant price check: skills tagged Primary, Secondary, Utility or Brick; tick secondary and utility skills and their supports to compare against closer listings. A skill with all 5 supports can be searched as "all 5, at least N at Tier 3". Your build's skills that yours lacks can be ruled out (bricks are, from the start), and your mercenary level can be required. Each support still shows what ticking it does to the cheapest match.
- WealthyExile: Abyss, Bestiary, Ultimatum… Threads (poe.ninja's new Thread prices), Incandescent and Polaric Invitations, Wickerman parts by their buff, "Blighted Map (Tier 1)" style maps, normal cluster jewels by their enchantment, and Alteration / Transmutation Shards and Scroll Fragments.
- Price check: Threads and Wickerman parts get their poe.ninja price.

## 1.0.140 - 2026-11-17

* Price check a Mercenary Warrant: see what warrants like yours are listed for, and what each of its supports does to the price.
* Price check a captured beast: its poe.ninja price.
- Mercenary Warrants: searched by the build and skills; tick supports to compare against closer listings. Each support shows what ticking it does to the cheapest match and how many of the 20 cheapest have it.
- Price check: a socketed support's level (Hypothermia level 20) is searched at its own level.
- Price check: unique flasks' own lines ("Lasts 8 Seconds") and flavour text aren't treated as mods, and a mod wrapped onto two lines (Dreadmaidens' Sacrament) is found.
- Crafting: Shaper and Elder mods that add a socketed support (Hypothermia) show that line and are found on your item at the right tier; "Item Rarity" no longer shows game code.

## 1.0.139 - 2026-11-17

* [Crafting] New Crafting page, like Craft of Exile: every mod a base can roll at an item level, how likely each one is, every tier, and the mods' tags.
* [Crafting] Load your own item (paste it, or press Craft on a price check) to see which mods it has, what can still roll and how likely.
- Crafting: pick a base on the left (or find one), set the item level and up to two influences. Prefixes and suffixes are side by side with the chance that a new one is each mod; click a mod for its tiers. Click a tag (Life, Fire, Attack…) to see how likely a new mod has it.
- Your item: its mods are marked with their tier, the kinds already on it can't roll again (the others' chances go up), and each side shows its free slots.
- Regex → Items: mod list updated from the latest game data.

## 1.0.138 - 2026-11-17

- Loot filter: Syndicate drops no longer show in the identified-mod look (yellow with a blue border) when they fall. Items with a veiled mod are left to Base ranks → Veiled.

## 1.0.137 - 2026-11-17

* [Loot filter] New Talismans page (Rare items): give each beast talisman base an S tier, A tier, FilterBlade's look or hide it, and hide every one you haven't picked.
- Loot filter: the identified mod looks from 1.0.136 also caught quality, item tier and Memory Strand rules, and FilterBlade's low priority veiled rules, so too many items showed in the blue look. Now only rules for identified items with great mods are used; veiled items are left to Base ranks → Veiled.
- Currency → "every currency tier shows" no longer shows tiers you hid yourself (e.g. Omen tiers).

## 1.0.136 - 2026-11-17

* [Loot filter] Identified items with great mods (FilterBlade's identified mod rules) are no longer hidden by Base ranks, and have their own look: yellow label with a blue border, blue beam, blue star on the minimap.
- Loot filter: Base ranks hid identified rares on low-rank bases before FilterBlade's identified mod rules could show them (e.g. a weapon with Merciless, Tyrannical and of Celebration). Those rules now come first, with their own look; FilterBlade's sounds stay.
- Regex → Beasts: rare beasts with made-up names (Gristlebite the Hulking) no longer match the search; every piece now has a space or comma that can't be in such a name.

## 1.0.135 - 2026-11-17

- Regex → Beasts: the search no longer picks up beasts by their mods (Gorechewer's "Fenumal Presence" matched the piece for Fenumal Plagued Arachnid). Pieces now avoid every beast mod name, so a few are a letter longer.

## 1.0.134 - 2026-11-17

* [Loot filter] Cluster jewels have four steps now: S tier, A tier, FilterBlade's basic look, then hidden. Auto-tier by price sets all of them.
* [Settings] Streaming the game in Discord? Open the stream window (tray icon, or Settings → Price check) and share it instead: it shows the game with your price checks on top.
- Cluster jewels: new "Basic" step with FilterBlade's own cluster jewel look, between A tier and hidden; auto-tier puts jewels from 5c there by default (clear the box to turn it off). Top and Good are now called S tier and A tier.
- Stream window: shows only the game's part of the screen, popups included; nothing of your desktop while the game isn't running. It has no sound, so game sound doesn't come with it. Use Windowed or Windowed Fullscreen.

## 1.0.133 - 2026-11-17

* [Loot filter] Cluster jewels are auto-tiered by price every hour, like your other auto-tier categories: top look from 1 div, good look from 20c, cheaper ones hidden.
- Loot filter → Cluster jewels: "Auto-tier by price" sets every priced jewel at every item level from its poe.ninja price, and can hide the cheaper ones. Your own clicks still win.
- It runs with the hourly auto-tier; what moved shows in the price update card and can be undone. Turn it on or off on the Price review tab.
- "By size" is now called "Size rule": your filter's own rule for jewels poe.ninja has no price for.

## 1.0.132 - 2026-11-17

* [Tier designer] Cluster jewels now use your design's looks, in the filter and in the Cluster jewels table.
- Loot filter: cluster jewel tiers follow your Tier designer design: by enchantment, Top is Tier 1 and Good is Tier 2; by size, the best passive counts are Tier 3, high item level Tier 4, the rest Tier 5. Your current filter is switched once, when the app updates.
- Cluster jewels table: Top and Good cells (and the jewels you set yourself) use your design's Tier 1 and Tier 2 looks, not FilterBlade's orange.

## 1.0.131 - 2026-11-17

* [Trade searches] Cluster jewels show the same loot filter look as in game for every kind of small passive.
* [Trade searches] "Show in loot filter" on a cluster jewel opens the Cluster jewels price table at that jewel.
- Price check: the loot filter look of a cluster jewel now reads its small passives by the game's own names ("15% increased Critical Strike Chance" is "Critical Chance", Claw and Dagger is "Dagger and Claw Damage", and so on), so it matches the label on the ground.
- Price check: "Show in loot filter" on a cluster jewel opened a page you couldn't use. It now opens the Cluster jewels price table, at the jewel's item level band, scrolled to its row with its cell (size, kind, passives) marked.

## 1.0.130 - 2026-11-17

* [Trade searches] Fixed the price check failing ("The game didn't copy an item") right after an update, and an older search changing the next item's price.
* [Trade searches] The price check's top is tidier: the item's whole name on its own line, then its picture, details and price.
* [Trade searches] Foulborn uniques and vestigial items are priced and searched as what they are.
- After an update restarts the app, its window opens without taking the focus from the game, so the next price check copies the item.
- Price check: a search still running when you check the next item (an unidentified unique like Split Personality) no longer changes the new item's price or picture.
- Price check: the "Which unique is it?" search box no longer takes the keyboard by itself; click it to type.
- Price check: the top of the window is rearranged. The item's name has a line of its own across the window and is never cut short (a long name wraps); under it are the picture, the details in one row, and the price on the right. Pin and close sit next to the name.
- Price check: a twice corrupted item now says "twice corrupted" at the top.
- Price check: a Foulborn unique ("Foulborn The Infinite Pursuit") is priced as poe.ninja's Foulborn version with the same Foulborn mods (not the normal one), searched by its name with the trade site's Foulborn filter, and its Foulborn mods start ticked.
- Price check: a vestigial item ("Vestigial Tricorne") is searched as its base (Tricorne) with the trade site's Vestigial filter, and its vestigial implicit starts ticked. Before, the trade site didn't know the base name.
- Price check: an unidentified unique jewel shows a unique's picture until you pick which one it is: The Red Dream (Crimson), The Green Nightmare (Viridian), Apex Mode (Cobalt), Emperor's Mastery (Prismatic), Lethal Pride (Timeless), Natural Affinity (Small Cluster).

## 1.0.129 - 2026-11-17

* [Trade searches] Unidentified Voices: the price top right is what unidentified ones sell for, and each identified version (1, 3, 5, 7 passives) has its own price.
* [Trade searches] "Which unique is it?" has a search box.
- Price check: an unidentified unique's price top right comes from the search for unidentified ones (typical price and how many are listed), not poe.ninja's range of identified versions ("Versions differ" is gone).
- Price check: when the base has one unique (Voices), its identified versions are listed by passives, each with its own poe.ninja price.
- Price check: "Which unique is it?" has a search box: type part of a name and only those show; Enter picks the first.
- Price check: the hotkey sometimes said "The game didn't copy an item" when one of the app's windows had the focus (after clicking in the price check, or right after an update restarted the app). The app now gives the focus back to the game before copying.

## 1.0.128 - 2026-11-17

* [Trade searches] "Which unique is it?" shows each unique's picture; unidentified uniques no longer list every unique and its price.
- Price check: the uniques in "Which unique is it?" have their pictures. Once you pick one, the list folds away to just that unique (with Change), its prices show, and the window's picture becomes that unique.
- Price check: for an unidentified unique, the "sell for 1 to 76 050 chaos" line and the "Uniques on this base" list are gone; "Which unique is it?" covers them.
- Price check: jewels no longer show the My collection list (a jewel base has dozens of uniques); tick them on the My collection page.

## 1.0.127 - 2026-11-17

* [Loot filter] Voices (any unique Large Cluster Jewel, unidentified too) now gets the top unique look and its tink.
* [Trade searches] Unidentified uniques: pick which unique it is and the price check searches that one, as Awakened PoE Trade does. An unidentified Voices is recognised by itself.
- Loot filter: Voices is the only unique Large Cluster Jewel, so every unique on that base, identified or not, is moved to the top unique tier (its look, beam and tink sound), whatever tier FilterBlade had it in.
- Price check: an unidentified unique shows "Which unique is it?" with every unique its base can be (the trade site's own list), like Awakened PoE Trade. Pick one and it's searched by name, unidentified ones only. When the base has only one unique (Voices on a Large Cluster Jewel), it's picked and searched at once.

## 1.0.126 - 2026-11-17

* [My collection] Your Unique stash tab is checked by itself every 3 hours; pick how often (or only on the button) next to "Tick from my Unique stash tab".
* [WealthyExile] Stash tabs are now on top: click a tab to see only it. The chart, categories and items all follow.
* [WealthyExile] Fragments like An Audience With The King are now counted.
- My collection: new "Check" choice: only when you press the button, or every 1, 3 (new default), 6, 12 or 24 hours. It goes through PoE Ladder (no GGG requests), only adds ticks, and tells you when it ticked new uniques. It needs your account name in Settings.
- WealthyExile: the stash tabs moved from beside the item list to a bar on top. The first click shows only that tab; then click tabs to add or leave them out. The net worth chart, its total, the categories and the items all show only the chosen tabs.
- WealthyExile: fragments the game keeps as normal items (An Audience With The King, and others poe.ninja prices by name) were left out of snapshots. They are counted now.

## 1.0.125 - 2026-11-17

* [Trade searches] Facetor's Lens can be price checked, by the experience stored in it.
- Price check: a Facetor's Lens is searched on the trade site (not the currency exchange, which doesn't list it) by its stored experience, from 10% below yours, in millions.

## 1.0.124 - 2026-11-16

* [Trade searches] Twice corrupted items are price checked as twice corrupted, by their corruption implicits.
* [Trade searches] The trade site's new long search links can be saved.
- Price check: "Twice Corrupted" items were read as not corrupted, so the search looked for uncorrupted ones and the flavour text showed as mods. They are now searched as twice corrupted (the trade site's own filter), with their corruption implicits ticked.
- Price check: an identified unique is no longer searched from its item level up; it only hid cheaper listings.
- Trade searches: the trade site's newer long links (…/trade/search/Covens/H4sI…) can be saved. The search is read from the link itself, without asking GGG, and the item's name is used when you don't give one.

## 1.0.123 - 2026-11-16

* [Trade searches] Imbued gems are now searched with their support; the trade site showed it as "Unavailable Stat" before.
- Price check: an imbued gem's support was sent to the trade site in a form it didn't know ("Unavailable Stat"). It is now sent as the site's own "Imbued" stat.

## 1.0.122 - 2026-11-16

* [Trade searches] Imbued gems: the built-in support is now found on the trade site, so it can be ticked.
- Price check: an imbued gem's support could show greyed out ("can't be searched") when the game's copy had odd spaces or link marks in it. It is now matched loosely, by the support's name.

## 1.0.121 - 2026-11-16

* [My collection] Uniques you don't have yet are no longer hidden by your filter's cheap unique tiers.
- Loot filter: FilterBlade hides cheap unique tiers by base (Lakishu's Blade on an Elegant Sword at Semi-Strict). With a unique collection, a base that has a unique you don't have yet is now shown with the same look. It goes by base: another unique on that base shows too.

## 1.0.120 - 2026-11-16

* [Trade searches] Imbued gems can be price checked: the search finds the same gem with the same built-in support.
- Price check: an imbued gem's built-in support ("Supported by Level 1 Spell Echo") is read, shown under "Imbued support" and ticked, so the search finds the same gem with that support. Its poe.ninja price is the one for that support, not another one.
- Price check: league mods the trade site lists on their own (veiled, mercenary, imbued, Delve) are now shown in the price check; before, they were searched but not shown.

## 1.0.119 - 2026-11-16

* [Trade searches] A map's yellow mods (Area contains an Evocator of Ghorr, a buried Apex Sentinel, a Mirage…) are always ticked in the price check.
- Price check: every "Rare-only" map mod (the yellow line on the map) starts ticked, since it's what the map sells for. Before, only the Mirage was.

## 1.0.118 - 2026-11-16

* [Tier designer] 6-socket items always use FilterBlade's white look, whatever design you pick.
* [Rare looks] Magic items are now shown in the game's magic blue, like rares in yellow.
- Loot filter: 6-socket items (the 7 Jeweller's Orbs vendor recipe) keep FilterBlade's white look (white text and border on grey, grey beam and minimap hexagon) in every Tier designer theme, so they don't pass for a rare or currency.
- Rare looks: with Game rare yellow on, magic items get the game's magic blue (blue text or label, blue beam, blue circle on the minimap). FilterBlade's gear and crafting base rules take normal, magic and rare items in one rule; a magic-only blue copy now goes before each, stronger for better ranks and higher item tiers. "My theme's colours" turns it off.

## 1.0.117 - 2026-11-16

* [Rare looks] Rares are now shown in the game's rare yellow, so they never look like currency or fragments. Better ranks and higher item tiers get a stronger yellow, a beam and a yellow diamond on the minimap.
* [Base ranks] High ilvl bases now also hides unidentified magic and normal items without an item tier, below the rank you pick.
- Rare looks: new "Rares" choice: Game rare yellow (new default) or My theme's colours. Plain rares, with or without an item tier, use the yellow; the base rank sets how strong it is and the item tier makes it louder (Tier 4 and 5 of the best ranks get a beam). Untiered rares are a step quieter. Influenced, fractured and other rares keep your theme.
- Base ranks: an unidentified magic or normal item without an item tier (like a magic Majestic Pelt) was left to FilterBlade. Your High ilvl bases choice now hides its lower ranks too.

## 1.0.116 - 2026-11-16

* [Base ranks] Untiered now really hides unidentified rares without an item tier, below the rank you pick.
- Base ranks: the 1.0.115 rule for unidentified rares without an item tier matched nothing in game. It now sits right after FilterBlade's item tier rules, so it only takes what those leave.

## 1.0.115 - 2026-11-16

* [Base ranks] Untiered now also hides unidentified rares that have no item tier, below the rank you pick.
- Base ranks: an unidentified rare with no item tier (its copy says "Unidentified", not "Unidentified (Tier 3)") was left to FilterBlade, because no item tier choice takes it. Your Untiered choice now hides its lower ranks too.

## 1.0.114 - 2026-11-16

* [Trade searches] Maps with "Area contains a Mirage" are searched with the Mirage ticked.
* [Trade searches] Fractured mods on magic items are searched as fractured, and fractured mods show in the game's fractured colour.
* [Base ranks] Changing an item tier no longer widens the lower tiers: a tier set to Nothing stays Nothing. Tier 0 is now called Untiered.
* [Trade searches] Price check shows cluster jewels with the same loot filter look as in the game.
- Price check: the loot filter look of a cluster jewel now reads its number of passives and its small passive kind (for example "Attack Damage while Dual Wielding"), as the filter does.
- Base ranks, Unid item tier: a choice only narrows the lower tiers that show more than it. Setting Tier 5 to Only S leaves a lower tier at Nothing; setting Tier 1 to Nothing sets Untiered to Nothing too.
- Base ranks: Tier 0 (rares without an item tier) is renamed Untiered, here and on the price check.
- Price check: a Wickerman buff with a fixed number in its text ("…in the past 2 seconds", Greater Golemic Stone) is searched without that number as a minimum.
- Price check: a fractured mod copied with Ctrl+Alt+C ("{ Fractured Suffix Modifier … }") was read as a normal mod, so a fractured magic item was searched without its fractured mod. It is now searched as fractured.
- Price check: fractured mods are shown in the game's fractured colour, with a small "fractured" mark.
- Price check: a negative "damage taken" roll (Lesser Poacher's Leg: "-25 Physical Damage taken from Hits by Animals") is searched as a maximum, since lower is better. It used to find worse rolls too.
- Price check: "Area contains a Mirage" on a map is ticked, like the map's influence.
- Price check: when a mod isn't in the trade site's mod list (often a mod new this league), the app gets a new list, at most once a day.

## 1.0.113 - 2026-11-16

* [Trade searches] Wickerman parts are searched by their buff as an implicit, as the trade site lists them.
- Price check: a Wickerman part's buff (Hydra's Head: "Arrows Pierce all Targets after Forking") was searched as an explicit mod, so the search found nothing. It is now searched as an implicit.

## 1.0.112 - 2026-11-16

* [Trade searches] Wickerman parts like Greater Golemic Stone can be price checked.
- Price check: Wickerman parts are searched by the name the trade site uses. Some, like Greater Golemic Stone, are listed by their full name, others ("Hag's Stomach") without Lesser / Greater.
- Price check: a long Wickerman buff that the game copies on two lines is shown as one line.

## 1.0.111 - 2026-11-16

* [Trade searches] Price check finds the gem on Replica Dragonfang's Flight (and other "+3 to Level of all … Gems" items) and searches for it.
- Price check: "+3 to Level of all Purity of Elements(...) Gems" was not recognised because of the "(...)" the game adds. It is now read, shown and ticked, since the gem sets the price.
- Price check: on Replica Dragonfang's Flight every one of the 287 gems is searched with the trade site's own Dragonfang stat. Raise Spectre and Raise Zombie used to search a different item's stat, and Kinetic Fusillade (listed twice on the trade site) now finds either.

## 1.0.110 - 2026-11-16

* [Trade searches] Price check shows the 3 cheapest listings first. Click Show more to see the rest.
- Price check: the loot filter line (Shown · …) moved to the bottom, under the search.
- Price check: the results show the 3 cheapest listings, with a Show more button for the rest.
- Price check: a long seller name is cut short (hover it for the whole name) instead of pushing the window wider and cutting off the buttons on the right.

## 1.0.109 - 2026-11-16

* Price check: the base, item level and defences (or a weapon's DPS) are at the top, and ticked when a defence mod is tier 2 or better

- Price check: the base, the item level and Armour / Evasion / Energy Shield at 20% quality (or a weapon's DPS) are the first lines, above the totals and mods.
- Price check: mods with fixed numbers in their text read the right value: "6% increased Elemental Damage per 1% … above 75%" is searched as 6, not 27.3 (the average of 6, 1 and 75).
- Synthesised items ("Synthesised Void Sceptre", like Nebulis) are read as their base (Void Sceptre) plus synthesised, so the loot filter and the trade site find them.
- Price check: the defences start ticked when the item has a tier 1 or 2 defence mod; otherwise unticked (they said little about the price).
- Price check: Linked sockets only shows on body armours and two-handed weapons, and the "Rare items only" line is gone (rares are searched among rares and magic items of the base, as before 1.0.104).

## 1.0.108 - 2026-11-16

* [Loot filter] "Update prices" button: see what would move at today's prices, one category at a time, and apply it

- Loot filter: an "Update prices" button next to the Tiers / Price review / Check an item tabs opens a popup with every change poe.ninja's prices suggest. Pick a category (Currency, Divination cards, Fragments…) to see only its changes, untick what you want to keep, and apply them.
- Price review: the same category chips at the top; Apply moves only the category you're looking at.
- Price check: fragments the currency exchange doesn't list (Blood-filled Vessels) get the normal trade search by name instead of an empty exchange search.

## 1.0.107 - 2026-11-16

* [WealthyExile] Fixed: items listed under the wrong stash tab, and tabs read wrongly after you moved tabs
* Price check: search results show at the top, no scrolling needed
* [Loot filter] Cleaner tiers: prices and arrows only show when you press Check prices; a price update shows one short list of what moved

- Price check: the search results show at the top, right under the item, and the window scrolls up to them when you search from further down.
- WealthyExile: Income / d is the change over the day before each snapshot, and only shows once snapshots are an hour apart (no more one-dot charts); a session's profit per hour shows after half an hour. The time labels under a chart no longer pile up when the snapshots are minutes apart.
- Midnight look: "PoE Helper" in the top left uses the game font, as in Atlas.
- Loot filter: the tiers show just the items. Prices, ▲/▼ and price-spike badges, and the "items priced like a different tier" bar only show after Check prices (or Review suggestions).
- Loot filter: after a price update (Apply all price changes, or the automatic one) a short card at the top lists what moved: the item, its old tier → new tier, ▲ or ▼ and its price, most valuable first. Undo puts them all back; ✕ hides the card until the next update.
- Loot filter: Divination Cards have Check prices and Set category prices too, like currency and fragments.
- WealthyExile: the tabs you track are remembered by GGG's tab id, not by their position, and each snapshot reads the tab list as it is now (1 more request, none if the list is less than a minute old). Before, moving or adding a tab made a snapshot read the wrong tabs and put items under the wrong tab names. Snapshots taken before this keep their wrong tab names; the next ones are right.

## 1.0.106 - 2026-11-16

- Price check: every Ritual base is searched by its base and implicit only, the helmets (Blizzard Crown, Archdemon Crown, Sorrow Mask…) and gloves (Nexus, Aetherwind and Leyline Gloves) as well as the boots.

## 1.0.105 - 2026-11-16

* Item pictures on Base ranks, in the loot filter's tiers and in the price check
* Price check: a cleaner window with the price big in the header, the loot filter in one line, and Search always in reach
* Price check: each mod shows its tier (T1 best); listings get a Whisper button
* Hover a chart point for its value and time; dark dropdowns and tooltips everywhere; a cleaner Loot filter page

- Price check: the price is big at the top right with how sure it is (plenty / some / few listings); the item's picture is on the left; a thin line on top in the item's rarity colour.
- Price check: the loot filter is one line ("Shown · Currency, Tier 1") with Change (moving or hiding the tier) and Show in loot filter; the tier controls only open when you want them.
- Price check: the Search row stays at the bottom of the window while the mods scroll; Enter searches; smaller min / max boxes, so more fits without scrolling. The sound in the header is just its ▶ (its name is in the tooltip).
- Price check: with the Ctrl+Alt+C copy every mod shows a tier badge (T1–T2 blue, T3–T4 grey, T5 and lower orange).
- Price check: each listing has a Whisper button that copies the message to the seller.
- Charts (WealthyExile, Overview, What to farm): hover for the exact value and time of a snapshot.
- Look: dropdowns and hover tooltips are dark, matching the app, instead of the plain Windows ones.
- Loot filter page: plain section titles, tier cards with more room and softer edges, item chips in the new style, and the category list stays in view while you scroll.
- Price check: Ritual boots (Stormrider Boots, Brimstone Treads, Dreamquest Slippers and the rest) are searched by their base and implicit only; their other mods and evasion start unticked.
- Price check: corpses are searched by their name only, without their monster mods or item level.
- Item pictures: every base on Base ranks, every item in the loot filter's tier lists and the item in the price check's header show their picture (from GGG's image server, found through poe.ninja's lists). Items poe.ninja has no picture for show without one.

## 1.0.104 - 2026-11-16

* Price check: jewels count 2 prefixes and 2 suffixes, every mod can be ticked where it is, and "rare" in the header ticks "Rare items only"
* Cleaner pages: explanations are behind a small ⓘ, with the same header and spacing everywhere

- Price check: jewels show "1 of 2" prefixes / suffixes (magic items 1, other rares 3).
- Price check: mods in the Prefixes and Suffixes lists are normal tick boxes again, also the ones counted in a total.
- Price check: the "prices from…" and "Tick the mods…" lines are gone; All / none sits next to Search.
- Price check: clicking "rare" in the header ticks "Rare items only" (else magic items of the base count too).
- Midnight look: buttons have a dark textured look instead of white; the main buttons have a blue edge.
- Look: every page has the same clean header; its explanation is behind a small ⓘ (hover or click it) instead of a paragraph on top. Long section explanations went behind an ⓘ too.
- Look: one spacing and heading style on every page, wider pages on big screens, line icons instead of symbols on WealthyExile, and a short fade when you switch pages.
- Look: prices show as a bold number with a small grey unit (12.4 div), changes as small blue / orange pills with + or −; trade listings are small cards; cards lift a little under the mouse; loading shows a soft placeholder instead of a line of text.

## 1.0.103 - 2026-11-16

* [WealthyExile] New look: net worth chart with your sessions, a categories donut and every item with its stash tab
* [WealthyExile] Sessions: start one before you farm and see its profit, profit per hour and what each tab gained
* [Settings] New Midnight look: darker and more modern (the old looks are still under Appearance)
* [Rare looks] A higher item tier always looks more expensive; Tier 0 rares show their rank in the border

- WealthyExile: a bar on top with the league, last snapshot and session; the net worth chart (or income per day) shows your sessions as bands; categories as a donut or a list (click one to list only its items).
- WealthyExile: the items of the last snapshot in a table you can sort, search and filter by stash tab, with each item's tabs shown. New snapshots remember the tabs; older ones don't.
- WealthyExile: "Start session" takes a snapshot and starts counting; pick a session to see its profit chart, profit per hour, time played and the change per tab. "Stop session" takes the last snapshot.
- WealthyExile: tracked tabs, automatic snapshots and deleting history are under the ⋯ button.
- The app has a new default look, Midnight: near black, neutral greys, clean text and rounded cards. Atlas, Hideout and Dark are still in Settings → Appearance.
- Rare looks: rares without an item tier (Tier 0) no longer copy the item tier looks. They get the quiet "any base" look, and their rank shows in the border: gold for rank S, silver for A, grey for B (S and A keep a minimap icon). So an item tier 5 always looks more expensive than any Tier 0 rare. "Use my theme's colours" does the same.

## 1.0.102 - 2026-11-15

- My collection: "Tick from my Unique stash tab" finds your PoE Ladder ladder when the league's names differ ("Covens" on poe.ninja is "Covens of Umbra" on PoE Ladder).

## 1.0.101 - 2026-11-15

* Price check: conqueror maps (Al-Hezmin's, Baran's, Drox's, Veritania's Citadel) search by their citadel
* Price check: magic items are compared with magic ones of the same base, at their own roll

- Price check: a map that contains a conqueror's Citadel is searched with that Citadel ticked. Its two lines are one mod on the trade site, so it couldn't be ticked before.
- Price check: magic items search their real base ("Vivid Crimson Jewel" is a Crimson Jewel), magic only, with their mods ticked at the roll they have (7% maximum Life is searched as 7% or more).

## 1.0.100 - 2026-11-15

* [Base ranks] Fated rares follow your Tier 0 rank choice, identified or not

- Base ranks: fated rares on bases below your Tier 0 rank are hidden now, unidentified ones too. Before, only identified ones were, so unidentified fated rares on any base still showed.

## 1.0.99 - 2026-11-15

* Price check: corpses and Wickerman parts can be price checked

- Price check: Necropolis corpses get their poe.ninja price and a trade search (by name and item level).
- Price check: Wickerman parts search by their plain name ("Greater Hag's Stomach" is a "Hag's Stomach" on the trade site) with their buff ticked; before, the site said the item didn't exist.

## 1.0.98 - 2026-11-15

* [Base ranks] Veiled rares have their own row, like Fractured and Influenced: pick the lowest rank to show

- Base ranks: a new "Veiled" row for identified rares with a veiled mod. Pick the lowest rank you want to see (all ranks at first); they show in your filter's veiled look, and lower ranks are hidden.

## 1.0.97 - 2026-11-15

* Gold has its cross on the minimap again
* [My collection] "Tick from my Unique stash tab" now works: it reads your Unique tab through PoE Ladder (join poeladder.com once)

- My collection: GGG only shows the Unique tab to sites it approved, so the button now asks PoE Ladder (poeladder.com), which reads it with your permission. Join PoE Ladder once with your Path of Exile account and your league's ladder; after that one click ticks every unique you have. No request to GGG.
- Loot filter: gold's minimap icon is a cross again (it had become a circle, the same as currency).

## 1.0.96 - 2026-11-15

* [Base ranks] Unid item tier: a choice is copied to every lower tier, so making Tier 5 stricter is one click

- Base ranks, Unid item tier: picking which bases a tier shows now sets the same for every lower tier (Tier 0 too). Before, a higher tier couldn't be made stricter until the lower ones were changed first.

## 1.0.95 - 2026-11-15

* [My collection] "Tick from my Unique stash tab" ticks every unique you have in your Unique tab and hides the cheap collected bases

- My collection: a new button reads your Unique stash tab on pathofexile.com (with your login from Settings) and ticks every unique in it. It only adds ticks, never removes one. Bases where you now have every unique and none is worth much are hidden in your filter right away (if "Remove not valuable from loot filter" is on).

## 1.0.94 - 2026-11-15

* Price check: Exarch / Eater implicits and mods like item rarity no longer start ticked
* Price check: mods are split into prefixes and suffixes, the search comes first, and the header facts (item level, base, links) tick that part of the search when clicked
* Price check: veiled mods can be searched
* Chat macros (F1…) no longer open the last price check

- Price check: Searing Exarch and Eater of Worlds implicits start unticked (they rarely make the item); tick them yourself for a good one.
- Price check: mods nobody pays for (item rarity, light radius, stun and block recovery, lower attribute requirements, accuracy, reflect, mana / life on kill) never start ticked, whatever their tier.
- Price check: the item's mods are listed as Prefixes and Suffixes (with how many of the 3 are used); crafted and fractured mods are marked.
- Price check: the search is at the top and "Show in loot filter" at the bottom; the filter text is gone for gear (DPS stays).
- Price check: the header no longer shows Searing Exarch / Eater of Worlds. Click item level, the base, links, influences or corrupted in the header to tick or untick it in the search; ticked ones show ✓.
- Price check: a "Veiled Prefix" or "Veiled Suffix" can be ticked and starts ticked.
- Chat macros: pressing F1 (or any macro) no longer pops up the last price check.

## 1.0.93 - 2026-11-15

* Price check ticks the mods that sell a rare: tier 1–2 mods, tier 3 key mods (like movement speed on boots) and special mods (mercenary, eldritch, Breach…)
* Fractured items are price checked by the fractured mod on the exact base, overquality items by the base and quality
* Jewels: the base and up to 3 useful mods; a resistance on a jewel counts as any element (Harvest swap)
* Every price check searches from the item's own item level up
* No more daily limit on pathofexile.com requests; the app still keeps every request inside GGG's own rate limits

- Price check on rares and magic items (with the Ctrl+Alt+C copy, which has the tiers): tier 1 and 2 mods start ticked, like Awakened PoE Trade, and tier 3 too when it's a mod that sells that kind of item (movement speed on boots, +levels to gems, spell suppression, crit multiplier on jewellery…). A total (movement speed, attributes) counts with its best mod's tier. At most 5 are ticked, best first, so the search doesn't come back empty.
- Special mods (mercenary, imbued, veiled, eldritch implicits, Breach, crucible, scourge…) always start ticked and aren't folded into the totals.
- Cluster jewels: the notables start ticked, and a cluster's "Added Small Passive Skills also grant: …" line is read as a mod again (it was taken for an item property, and that hid the notables). Voices: the number of jewel sockets is ticked, exactly.
- Rare and magic jewels: the exact base (Cobalt, Crimson, Viridian, Prismatic, Abyss…) and at most 3 useful mods start ticked: % life, crit multiplier, damage over time multiplier, energy shield, suppression, attack / cast speed, minion damage, flat added damage (abyss). Resistances, attributes and plain damage mods start unticked.
- Jewels: a single fire / cold / lightning resistance or maximum resistance is searched as any of the three at that value (Harvest can swap it). Maximum resistance is the most useful jewel mod.
- Overquality items (more than 20% quality, not flasks): the search is the exact base and the quality, nothing else.
- Watcher's Eye: the aura mods start ticked (from just under your roll); the life, mana and energy shield mods don't.
- Unidentified uniques search uniques of that base only (before, rares of the same base could show up).
- Every price check searches from the item's own item level up (86 and over counts as 86), so a lower item level item doesn't set the price. Maps (their tier counts), gems, heist contracts and Wickerman parts are left out.
- Special mods are also known by their name in the Ctrl+Alt+C copy: delve ("Subterranean"), incursion, veiled, essence, bestiary ("of Farrul"), Foulborn and influence mods ("Elevated Hunter's", "of the Crusade") all start ticked. The list comes from PoE Overlay.
- Enchantments on gear (labyrinth and others) start ticked.
- The daily limit on pathofexile.com requests is gone, and so are the request counters (sidebar, Overview, price check, Settings). GGG's own rate limits are still followed, so you can't get locked out.
- Searches use fewer requests: a price check reads the 10 cheapest listings in one request (a second only when they're all one or two sellers), the same search again within 3 minutes uses none, and only identified uniques are searched before you press Search.
- Corrupted items: the corruption implicit (from a Vaal Orb, like +1 to socketed gems or +1 maximum power charge) starts ticked.
- Fractured rares and magic items: the search is the fractured mod (as fractured) on the exact base; the other mods, totals, item level and DPS / defences start unticked. The fractured mod is no longer folded into a total.

## 1.0.92 - 2026-11-15

* [Chat macros] Chat macros press Backspace twice before the text, so a stray ^ no longer ends up in front of /hideout

- Chat macros: Enter, Backspace, Backspace, then your text. The Backspaces drop a waiting ^ (or another accent key). A tick box on the Chat macros page turns it off.

## 1.0.91 - 2026-11-15

* [My collection] My collection looks like the game's Unique stash tab, with a tile and a percentage per category
* [My collection] Replicas and unique maps are in My collection too
* [Regular maps] Hide white maps now means Tier 1–5, Hide yellow maps Tier 6–10
* [Settings] What's new shows only what changed since your last update, with a button to each place

- What's new (after an update): one short list of everything that changed since the version you had, without version numbers. Hover a line for the details, and the button next to it opens that place in the app. The full notes are still there, folded.
- My collection is laid out like the game's Unique stash tab: a row of category tiles (flasks, amulets, rings, claws, daggers, wands, one and two hand weapons, bows, staves, quivers, belts, gloves, boots, body armours, helmets, shields, jewels, maps, relics, tinctures), each with a picture and how much of it you have. Click a tile to show only that category.
- My collection lists Replica uniques and unique maps too. Replicas don't count towards hiding a base.
- Regular maps: "Hide white maps" hides Tier 1–5 maps and "Hide yellow maps" Tier 6–10 (by the map's tier, as the game colours them, not by rarity). The map cards say which ones are hidden.
- Tier designer → Text size is tidier: one small − / + control for everything, and only the categories you change are listed (pick one from "Change one category…").

## 1.0.90 - 2026-11-15

* [My collection] New page: My collection. Tick the uniques you own, with pictures
* [My collection] Cheap bases where you own every unique can be removed from your filter

- New page: My collection (under Wealth). Every unique that drops, with its picture, grouped into weapons, armour, jewellery, flasks, jewels, relics and tinctures. Click one when you have it (ticked ones get a ✓ and full colour). Show all, only missing or only the ones you have; sort by name, base or price; search. It shares the list with the price check, so a base where you have every unique and none is worth more than your limit is hidden in your filter, and the page marks those bases.
- My collection has a "Remove not valuable from loot filter" switch (on by default) with the price limit next to it, and every unique card has a tick box.

## 1.0.89 - 2026-11-15

* [Unique items] The Unique items page is laid out like FilterBlade's: S, A, B+C, D and High variety
* [Tier designer] Make every drop smaller or bigger, or just one category, in the Tier designer
* Price check: rares and magic items are only searched when you press Search

- Loot filter → Unique items looks like FilterBlade's page: compact rows with a tick box (shown in game), the name and the look (click it to edit). Predictable tiers: S, A, B+C and D (FilterBlade's three D tiers are one row). High variety tiers: jewels, top multi-bases, multi-bases, boss drops. Open a row to see its uniques; special cases (6-links, Kaom's, synthesised…) are one folded line.
- Moving uniques: select some, then pick the row in the bar at the bottom (no long list of FilterBlade's extra tiers).
- My collection: the price check on a unique lists every unique on its base with a tick box. Tick the ones you own. When you own every unique on a base and none is worth more than 5c (you can change it on the Unique items page), your filter hides that base. Foulborn and Replica uniques still show, and a base comes back if one of its uniques gets expensive.
- Tier designer → Text size: make every drop smaller or bigger with a click (A− / A+, 4 points a step), or one category on its own (currency, uniques, divination cards…). It goes on top of your theme; the game's biggest size is 45.
- Price check header: the item's facts (rare, item level, influence, fractured, corrupted…) sit next to the rank badge, where you see them first.
- Price check on rares and magic items: no poe.ninja base price and no search until you press Search (it said little about the item and cost GGG requests). Identified uniques are still searched at once.
- "Show in app" is now a blue "Show in loot filter" button.
- Price check: the "Search as: finished item / crafting base" choice is gone (it always searches the item as it is), and "+ My bases" and "Hide…" are quieter buttons.

## 1.0.88 - 2026-11-15

* [Rare looks] Rare looks follow your Tier designer theme
* [Rare looks] Influenced and fractured items get their own look instead of the rank colour

- Rare looks take your Tier designer theme's colours on their own now (once on update, and every time you apply a theme). The button is still there to do it again.
- Base ranks → Unid item tier and Memory Strands: no more "Filter decides / My choice"; your choice is always on, starting from what FilterBlade shows at Semi-Strict.
- Influenced and fractured items your Base ranks show get the influenced / fractured look (the one on Rare looks) instead of the rank colours, so an influenced rank D shield no longer looks like a plain dark red D base.
- Tier 0 lists its choices in the same order as the item tiers: Only S bases, A and up, B and up, C and up, Every base, Nothing.

## 1.0.87 - 2026-11-15

* [Rare looks] Use your theme's colours for every kind of rare with one click
* [Base ranks] Choose whether ranked bases show only rares, rares and magic, or every rarity
* [Base ranks] The rare categories covered by Base ranks and Rare looks are gone from the list

- Loot filter, Rare items: Rares by base, Unidentified & stranded gear, Chancing bases and Highlight specific bases aren't listed any more. Base ranks sets which bases show; Rare looks sets their looks.
- Rare looks has three more cards: Chancing bases, Fated gear highlight and FilterBlade's size highlights for rares.
- Rare looks → "Use my theme's colours": every rare and gear kind gets your Tier designer theme's looks: unidentified Tier 5 and rank S rares its Tier 2 look, then Tier 3, 4, 5, 6 down to "any base". Applying a theme in the Tier designer does the same, so rares follow your palette.
- Tier designer: unidentified item tiers and rares by base got the wrong level of a theme ("Tier 5" took the 5th look, rank S rares the white Tier 1 look); they're mapped by how good they are now, and FilterBlade's size highlights keep their own look.
- Rare looks cards fit narrow windows (the name and button go under the preview).
- Loot filter → Unique items works like FilterBlade's: one tier each for S, A, High variety, B+C and D (hidden), in value order, plus your own tiers. FilterBlade's extra tiers of the same letter (A - jewels, boss drops, early league…) fold under it, and its special cases (6-links, Kaom's, synthesised, corrupted…) fold at the bottom. A "Jump to" bar stays at the top.
- Base ranks: a "Ranked bases show as" switch right under the brushes: Rares only, Rares and magic, or White, magic and rare (FilterBlade's way, so S tier white bases show too). It starts on Rares only.
- Moving uniques: click bases to select them; the bar at the bottom has one-click S, A, High variety, B+C and D (hidden), next to the full list.

## 1.0.86 - 2026-11-15

* [Rare looks] New Rare looks page: one look for each kind of rare (item tiers, strands, influenced, fractured…)
* [Unique items] High variety uniques are fixed: cheap bases no longer fill it, and you can see which unique makes a base valuable
* Price check shows your base rank and the item tier at the top

- Uniques → High variety: the price review had filled "top multi-bases" with bases whose uniques are all about 1c (it went by the cheapest unique). High variety tiers now keep a base only while one of its versions is worth it (20c+ for top multi-bases, 5c+ for multi-bases), counting only prices with 5 or more listings. The next price review moves the others back to where FilterBlade had them.
- Unique bases on the Loot filter page: hover the price to see every unique on that base, most valuable first, with thin listings marked. The range uses prices with 5+ listings.
- Price check on an unidentified unique lists the uniques on its base, most valuable first.
- Filter check on normal (white) items: they have an item tier too, which the copy doesn't show, so the check now says what your filter does at each tier instead of "hidden".
- Filter check: rules for identified items no longer count white items (the game doesn't either), so white bases you show by item tier no longer say "hidden".
- Price check header: your base rank as a coloured badge and the item tier ("A  Tier 5 - Unidentified"). Hover it for the details.
- Loot filter → Rare items → "Unidentified & stranded gear": the looks of the unidentified item tier rules and the Memory Strand rules (the green look unidentified rares get). Edit them there; which bases and tiers show stays on Base ranks.
- Loot filter → Rare items → **Rare looks**: one card per kind of rare and gear drop: unidentified item tiers 5 / 4 / 3 / 2, any base, rares by base Tier 1–4, Memory Strands (and many strands), influenced, fractured, veiled, Exarch / Eater, quality and overquality, crafting bases by item level, special bases, corrupted and enchanted, identified with good mods, 6-links. Edit a look once and it goes on every FilterBlade rule of that kind; no base lists to wade through. "Use the FilterBlade look" puts them back.

## 1.0.85 - 2026-11-15

* [Base ranks] Pick how many Memory Strands you want to see per rank
* Price check reads quality unidentified rares and Memory Strands correctly

- Price check: unidentified rares with quality ("Superior Phantom Mitts") are read as their base, so the filter check, base rank and Show in app work for them.
- Filter check counts Memory Strands, so items shown by FilterBlade's Memory Strand rules no longer say "hidden".
- Base ranks has a Memory Strands row under Unid item tier: for rank S, A, B and every other base, pick the fewest strands you want to see (or hide them). It uses your ranks and keeps FilterBlade's looks. Stranded gear is no longer hidden by "rares below rank …".

## 1.0.84 - 2026-11-15

* [Regular maps] Hidden map tiers are marked on the map cards
* Price check finds the right filter rule for unidentified items
* Divine Vessel gets its fragment look again
* [Base ranks] Unidentified rares of lower ranks are no longer hidden by mistake

- Regular maps: the tiers the hide buttons cover are marked in the app ("✕ Hidden (below Tier 16)", "✕ Yellow hidden"), and below-Tier-16 cards are crossed out.
- Price check on unidentified items reads the new "Unidentified (Tier 5)" line. The filter check now finds the rule the game uses (for example "Shown: Unidentified Tier 5 and up, rank A bases") instead of saying it's hidden.
- Price check → Show in app on any armour, weapon or jewellery with a base rank opens Base ranks with that base marked.
- Divine Vessel (and other fragments that now drop as currency) gets its Fragments look and sound again. It fell into the pink "everything else" currency rule.
- Rares: with unidentified item tiers, "Base ranks: rares below rank …" now only hides identified rares. Before, it also hid unidentified rares of lower ranks that FilterBlade shows at Tier 4 and 5 (102 rank B bases in a Semi-Strict filter).
- Filter check knows each base's drop level, so it no longer says a high-level base is hidden by FilterBlade's "low drop level" rule.

## 1.0.83 - 2026-11-15

- Loot filter → Regular maps shows just the map tiers, Tier 16 first (the highlight rules aren't listed any more; "Special mods" maps moved to Special maps).
- Regular maps has three buttons at the top: Hide white maps, Hide yellow maps and Hide below Tier 16. Blighted maps and unique maps are never hidden by them.
- Price check → Show in app on a rare now opens Base ranks at the right weapon or armour list, scrolls to the base and marks it with a white frame and a ▶.
- Price check: "+30% to Item Rarity" (Le Heup of All and other uniques) can be ticked and searched now.

## 1.0.82 - 2026-11-15

- Base ranks → Unid item tier has a Tier 1 too (FilterBlade has no rule for it: the lowest rule of the rank then takes Tier 1 as well).
- Price check: an unidentified item's copy doesn't say its item tier, so "Hidden by the hide layer" could be wrong for something you see on the ground. It now says what your filter does at each tier ("Tier 3 and up shown (Unid item tiers); Tier 1–2 hidden (Hide layer)"), and the label at the top shows the look it gets when shown.

## 1.0.81 - 2026-11-15

- Base ranks → Unid item tier has a Tier 0: plain rares without an item tier (identified ones). Pick which bases you still see (every base, C, B or A and up, only S, nothing, or let the filter decide); they keep FilterBlade's look. It replaces the separate "Rares" row.
- Loot filter: the "big price changes this week" list is gone from the category pages. The tiers follow prices anyway (Price review and auto-tier).

## 1.0.80 - 2026-11-15

- Scrolls look exactly the same in every rule, whatever the tier: Portal Scroll bright blue, Scroll of Wisdom dark red, white text and border, full size. The Loot filter page shows them that way too (it showed the tier's own look before).

## 1.0.79 - 2026-11-15

- Portal Scrolls (bright blue, white border and text) and Scrolls of Wisdom (dark red, white border and text) now look the same in every rule that shows them, in every category and tier, also where they share a rule with other items. Nothing is shown or hidden differently.
- Fragments lists its pages as Threads, General, Splinters, Simulacrum, then the stacked splinters.
- Threads page: only the tiers that hold threads are listed (no more empty tiers), and the price notes are about threads only. Other fragment tiers are still there under "Move to".

## 1.0.78 - 2026-11-15

- Base ranks → Unid item tier is now set per item tier: for Tier 5, 4, 3 and 2 you pick which bases you see ("Every base", "B and up", "Only S bases" or "Nothing"). For example Tier 4 and up for every base, Tier 2 only for your S bases. A higher tier always shows at least what a lower one does.
- Tidier looks: the minimap icon's shape now says what kind of item dropped (currency circle, stacks hexagon, gear and bases diamond, gems triangle, maps and fragments square, cards kite, uniques star, jewels pentagon). Colours still say the tier, so a Tier 2 currency and a Tier 2 base no longer look the same on the minimap. Nothing is shown or hidden differently.
- Lifeforce and scrolls keep their own colour in every theme: Vivid lifeforce is yellow, Primal blue and Wild red; Portal Scrolls are blue and Scrolls of Wisdom dark red (background, and beam and minimap icon where the rule has them). Their tiers still decide size, border and sound.
- Fated rares follow the rank of their base: a Fated Imperial Claw is ranked like an Imperial Claw (S in FilterBlade's fated Tier 1, A in fated Tier 2, the rest like plain rares).

## 1.0.77 - 2026-11-15

- Base ranks → Unid item tier: unidentified items now use FilterBlade's own item tier rules and looks, with your ranks. Your S bases go in FilterBlade's best row, A in the second, B in the third; for each rank you pick the lowest item tier you want to see. C and D bases share one choice (FilterBlade's "any base" rules).
- Loot filter: "Other fragments" is now "Fragments", with a new "Threads" page under it listing every thread (Abyss Thread, Breach Thread...) in the fragment tiers.
- Threads are put into the fragment tiers by their poe.ninja price once (FilterBlade had them all in one tier). The price review keeps them right after.

## 1.0.76 - 2026-11-15

- Price check: the app waited far longer than the trade site needs. Searches seen from your browser or other tools counted as if they were all just made, so the 5-minute limit looked full for 5 minutes. A price check you click may now use most of GGG's allowance; the price watch and other background work still keep to half.
- Price check: the "wait" message no longer pops up over the buttons, so "Open on trade site" can be clicked straight away.

## 1.0.75 - 2026-11-15

- Rares go into FilterBlade's rare tiers by your base ranks: S bases Tier 1, A Tier 2, B Tier 3, C Tier 4, D left to the rest of the filter. They keep FilterBlade's look for that tier.
- Price check: gear shows its base rank and where the base sits on the Base ranks page ("Base rank: A for Prophecy Wand (Wands), so rares of it go into the filter's rare Tier 2").
- Price check: the top line also says fractured, synthesised, Searing Exarch, Eater of Worlds, Foulborn, mirrored, split and unidentified (with the item tier when the game shows it).
- Loot filter: FilterBlade's rare tiers by base have their own category, "Rares by base" (they were under Vendor recipes).
- Price check: normal, magic and rare gear says its rarity ("magic, Amethyst Ring, item level 84"), and the filter line says the rule is for it as a magic item.
- Price check: when the trade site makes the app wait (or the search fails), "Open on trade site" is still there and opens the same search in your browser.

## 1.0.74 - 2026-11-15

- Path of Building → Upgrades: "Best anointment for your amulet". Every notable an amulet can be anointed with is tried on yours (your own anointment taken off first) and listed by what it adds to DPS, effective HP or life, with the three oils. ▲ marks the ones better than yours.

## 1.0.73 - 2026-11-15

- Settings → Share your app settings: export your hotkeys, chat macros, price check and overlay choices, Regex page, saved trade searches and lab overlay to one file, and import someone else's (with Undo). Your account, login, league, folders, history and net worth are never in it.
- Price check: mods counted in a total, the weapon DPS or the defences (attack speed, critical strike chance, added damage, single resistances...) are no longer left out. "+ Show more mods" lists them, so you can tick them yourself.
- Price check: mods the trade site writes in the singular ("Chain an additional time") are found when your item has a number ("Chain 2 additional times").

## 1.0.72 - 2026-11-14

- Wickerman parts (Viscera) can be price checked: the trade search looks for the same part with its buff at your roll or better. If the trade site doesn't list them, the price check says so.
- Fixed: the price check showed the last item you copied when the game didn't copy the one under the mouse. It now says the game didn't copy an item.

## 1.0.71 - 2026-11-14

- Normal (white) items of a high item level keep your filter's own look too. Base ranks only hide the ranks below your choice.

## 1.0.70 - 2026-11-14

- Magic items of a high item level keep your filter's own look, like rares. Base ranks only hide the ranks below your choice. Normal (white) high item level bases still get the rank colours.

## 1.0.69 - 2026-11-14

- New theme in the Tier designer: Bubblegum, hot pink with soft lilac.
- Price check copies items more reliably when the game runs slow (busy maps): the copy keys are held for a moment instead of tapped, the app waits a little longer for the game, and tries once more before saying "Hover an item".

## 1.0.68 - 2026-11-14

- Map price check: only the map tier and the influence ("Area is influenced by The Elder") start ticked. Quantity, rarity, pack size and the map's mods start unticked, and maps no longer show open prefix / suffix rows.
- Maps no longer list "Close matches".

## 1.0.67 - 2026-11-14

- Rares in maps keep your filter's own tiers and look. Base ranks only hide the bases below the lowest rank you pick for rares.
- Other items FilterBlade draws in one of its tier colours (Dead Man's Sulphur stacks, Lifeforce, Simulacrum splinters, cluster jewels, relic keys and more) now take that tier's colours from your design, in every theme.
- Stacked currency (stacks of 3 and 6, supplies, splinters) now uses your tier design's colours. Its size, sound, beam and icon stay as FilterBlade has them.

## 1.0.66 - 2026-11-14

- Strictness, like FilterBlade's: Loot filter has a row from Soft to Uber Plus Strict. Each step hides more low value items. Your own tier changes stay on top, and each filter remembers its own strictness (yours and a friend's). Shared filter settings take it along.
- What your FilterBlade filter hides now stays hidden:
  - The price review no longer moves hidden items into shown tiers. Items it moved before are hidden again.
  - Folding currency Tier 7 and lower into Tier 6 no longer shows hidden tiers.
  - "Show all currency" is switched off once. You can switch it back on.
- Plain rares in maps are left to FilterBlade again, so it hides the poor ones. Showing every ranked rare showed them all. Your unidentified item tiers by rank and the other base rank kinds stay.
- Price check: open prefixes and suffixes are offered whenever a rare or magic item has room ("2 open prefixes"), not only when one slot is left.
- Tier designer: every look is full size and solid. Themes only change colours, sounds, beams and icons. Your current looks were updated to match.

## 1.0.65 - 2026-11-14

- Fixed: the price review could fill your own tiers (a "Giga" tier, say) with hundreds of items, cheap ones included. Your own tiers are now only filled by you. Items the review put there go back to their FilterBlade tier when you start the app.
- Fixed: moving an item to another tier also took it out of special cases like 6-link Tabula, Shaper + Elder uniques and big Dead Man's Sulphur stacks. Those stay now.
- Fixed: items moved into a tier FilterBlade left empty were shown by the loud "anything else" rule. That tier now switches on.
- Fixed: the "any Heist gear / brooch / tool" tiers were switched off in your filter. They are back.

## 1.0.64 - 2026-11-14

- Fixed: trade search for transfigured gems ("Unknown item base type"). They are now searched as their base gem with the transfigured version, the way the trade site lists them.
- Price check in the Labyrinth's Divine Font and other windows that only allow a plain copy: when the copy with mod tiers gives nothing, the app tries a plain copy.
- The price guess for rares is gone: poeprices.info has shut down (its address now points to a domain sale page).

## 1.0.63 - 2026-11-14

Price check works like Awakened PoE Trade now:
- **Copies with mod tiers** (Ctrl+Alt+C), so it knows each mod's tier, prefix or suffix, and roll range.
- **Totals instead of single mods**: elemental resistance, chaos resistance, life (Strength counts half), mana, attributes, attack and cast speed, crit, damage, life regeneration. The mods they add up from leave the list.
- **Armour, evasion and energy shield at 20% quality**, ticked on bases with one defence; weapon physical DPS at 20% quality too. The local mods that make them up are counted in.
- **What starts ticked**: on a rare, the life and resistance totals plus the defences or DPS, for any base of that type. On a unique, only the rolls that can change, with a min a tenth of the roll's range under yours (a perfect roll exactly); all of them when there are three or fewer.
- **Has an open prefix / suffix**: can be searched on a rare with five mods.
- **Crafting base**: an unfinished item worth crafting on (item level 82+, influenced, fractured or synthesised) can also be searched as a base: exact base, item level, influences, implicits and fractured mods.
- **Results**: the 20 cheapest, the same seller at the same price as one row with ×count, how long ago it was listed, and whether the seller is online, AFK or a merchant tab.
- **Uniques and unidentified items are searched at once**; rares wait for Search. Turn this off in Settings.
- Fewer requests: the next 10 listings are only fetched when the first 10 are mostly the same few sellers; the same search or listings again within 3 minutes cost nothing; and a search the trade site would make you wait more than 10 seconds for says so instead of hanging.
- A not corrupted rare or magic item is compared with not corrupted ones; influences are only ticked in the crafting-base search.
- **Live exchange** for currency, fragments, scarabs, divination cards and other stackables: what sellers online ask for one, paid in chaos or in divines, with stock, seller and how long ago (1 request).
- **Price guess for rares** from poeprices.info: a low-high range, how sure it is, and which mods count most. Turn it off in Settings (it sends the item's text to poeprices.info).
- **Cluster jewels**: the passive count searched the useful way (4 = at most 5, 3 / 6 / 10–12 = at least…), the small passives' bonus, item level brackets, jewel sockets hidden.
- **Flasks**: the exact base, top-tier mods ticked, harvest / instilling enchantments hidden. **Maps**: quantity, pack size, rarity (not when the map drops more scarabs, currency or cards) and "More Scarabs / Currency / Cards". **Heist contracts**: the job level and a priceless target.
- Fixed: stats with choices (like a cluster jewel's "Added Small Passive Skills grant") were searched wrong.

## 1.0.62 - 2026-11-14

- Find a better item on the trade site: the page now says what it's doing (working out stat weights, waiting for the trade site's rate limit, searching, testing listing 3 of 10…) instead of one message the whole time.
- When the trade site says the search is too complex, the app remembers how many stats it took, so the next search goes through the first time instead of being refused again.
- Testing the listings in Path of Building stops after a minute; any left are listed untested.
- Fixed: while that search waited for the trade site, the rest of the Path of Building page (the levelling guide, the tree, the stats) couldn't load. Path of Building is now only busy while it really works.
- When the trade site asks to wait more than 20 seconds, the search opens on the trade site in your browser instead of waiting.

## 1.0.61 - 2026-11-13

- Find an upgrade on trade (Path of Building): the **Weighted Sum** minimum is now your own item's sum, worked out from its mods the way the trade site counts a listing. Before, it used how much your whole item adds over an empty base of the same type, which was far too high and hid items as good as yours.
- Price check on a weapon (Alt+E): shows its **physical, elemental and total DPS** (its damage times attacks per second, as the game shows them).
- Trade search for a weapon: search by **Physical DPS, Elemental DPS or Total DPS** with a minimum (90% of yours to start). It's on by default, picks physical or elemental by which is higher, and leaves the damage and attack speed mods unticked, since the DPS already counts them.
- Melee weapons (axes, swords, maces, staves, claws, daggers) start with only **Physical DPS** ticked in the trade search: no mods, no same base, no item level. Tick more if you want.
- Price check compare with your build: shows only **Average Damage** and **Effective Hit Pool** (builds without an Average Damage line show their DPS instead).
- A **New snapshot** button in that compare: takes a fresh snapshot of your character (your gear now) and compares the item again with it.
- Weapons only ask for mods their type can roll: no more "+# to Level of all Minion Skill Gems", spell damage or cast speed on a two-handed axe or mace.

## 1.0.60 - 2026-11-13

- Path of Building: hover a gem to see where you get it while levelling, for your build's class: its quest reward, the first vendor that sells it, and Lilly Roth in Act 6. Transfigured, Vaal and Awakened gems say where they come from instead.
- Gem pictures now also show in a brand new league: poe.ninja has no gem lists for the first hours, so the pictures come from Standard until then.

## 1.0.59 - 2026-11-13

- **New league found at once**: PoE Helper now asks pathofexile.com which league is running (once at start and every 3 hours), so price checks, trade searches and net worth switch to a new league from its first minute instead of staying on Standard until poe.ninja adds it. You get a notification when it switches.
- Standard, Hardcore, Solo Self-Found and Ruthless are never picked as the current league. You can still choose any league yourself in Settings.

## 1.0.58 - 2026-11-13

- Tier designer: the theme sounds now show in the editor too (Tier 2: game sound 1, Tiers 3 to 6: game sound 2), for every theme you pick. Choosing "No sound" for a tier keeps it silent.

## 1.0.57 - 2026-11-13

- Tier sounds in every theme: Tier 2 plays game sound 1 and Tiers 3 to 6 game sound 2. Tier 1 keeps the Divine sound (game sound 6). Tiers a theme already styled get the new sounds now; a sound you picked for a tier yourself stays.
- Path of Building: every gem shows its picture next to its name, on the Build tab and in the levelling guide. The pictures come from poe.ninja's gem lists.

## 1.0.56 - 2026-11-13

- Loot filter: a new **Current league: Covens of Umbra** group with **Viscera**, **Allflame embers & map enchant currency** and **Fated items** (Fated rares, rings and amulets, belts, and the Fated gear look).
- Idols, coins, sulphur and ducats from earlier leagues moved to **Miscellaneous**.

## 1.0.55 - 2026-11-13

- Levelling guide: the list shows only your levelling guides now, not every Path of Building build.
- Levelling guide: the paste box is hidden until you press **Add a new guide**. After importing, you can name the new guide straight away.
- Levelling guide: a guide always opens at its first tree, gems and items (for example Level 1-12).
- Levelling guide: **Save gems as a gem search** saves the gem setup shown. The choice of setups is gone.
- **New page: Trade searches** (under Wealth). Save your pathofexile.com trade searches and live searches with a name, and open them in one click.
  - **Price watch:** type the most you want to pay and how often to look. PoE Helper runs the search again, cheapest first, and sends a Windows notification when something is at or under your price. Click the notification to open the trade site.
  - Each listing is only told once. A check takes 1 or 2 pathofexile.com requests, and the page shows how many a day your watches use. It runs while the app is open, also in the tray.
- **Overview** has a new look: a banner with Caspar David Friedrich's painting *The Abbey in the Oakwood* (1810, public domain) behind the title and your numbers. Pick your own picture there with **Change picture**, or remove it.
- Price check (Alt+E) with the build comparison is sturdier:
  - If Path of Building gets stuck, it restarts by itself on the next press, so you no longer have to restart the app.
  - If Path of Building is busy with a long job, the price still shows straight away and the comparison says so after 30 seconds, instead of waiting forever.
  - Hotkeys come back by themselves if recording a new hotkey in Settings is left unfinished.
- The app keeps a small log (poe-helper.log next to its settings) to help find problems. It never holds your POESESSID.
- Loot filter, ready for the new 3.30 FilterBlade filters:
  - **Viscera** and **Allflame embers** have their own pages under League mechanics. Allflame embers get poe.ninja prices and are part of the price review.
  - The new **unidentified item tier** rules are on the **Base ranks** page: for each rank, pick the lowest item tier you want to see (for example S from tier 2, C only at tier 5). Leave it on "Filter decides" to keep FilterBlade's own rules.

## 1.0.54 - 2026-11-13

- **Two levelling guides come with the app**: **Zerker** and **Minion slam** are imported into the Levelling guide by themselves a few seconds after the app starts (once; it needs Path of Building installed and an internet connection). If you already have them, nothing is added, and one you remove doesn't come back.

## 1.0.53 - 2026-11-13

- **Rename and Remove** on the Levelling guide, for guides you imported (and snapshots): Rename gives the guide a new name, Remove puts it in the Recycle Bin. Your own Path of Building builds can't be renamed or removed here.
- The build lists on the Path of Building page are read again each time you open a tab, so a levelling guide or snapshot made in the background shows up without restarting the app.

## 1.0.52 - 2026-11-13

- **FilterBlade's sounds everywhere**: every tier plays the sound FilterBlade gives it again: Tier 1 currency the Divine sound, uniques their own, maps by tier, and so on. Themes and the tier designer change looks only and keep each tier's FilterBlade sound (they used to put their own sounds on Tier 1-4 and none on Tier 5-6). Your filter gets this once on the update; sound files you added yourself stay. In the sound picker, each game sound now says what FilterBlade uses it for.
- **Gem searches from a build**: the Levelling guide has "Save gems as a gem search": the gems of the build (all its gem setups, the ones up to the setup shown, or only that one) saved on the Regex page's gem list under the name you give it.
- **Copy gem search** on the Levelling guide's Gems panel: copies a vendor search for every gem in the gem setup shown; paste it in a vendor's search box to light them up. When they don't fit in one search (250 characters), each press copies the next part.
- A `setup.json` in PoE Helper's data folder is read once at start and then deleted: it can set the Levelling guide build, import levelling guides from links and add saved gem searches (handy for setting up a copy for a friend). The Levelling guide list shows your imported guides first.

- **Levelling guide** replaces the levelling plan on the Path of Building page: import a levelling build (paste its Path of Building code, or a pobb.in, poe.ninja or Maxroll link) or pick one of your builds, then choose its trees and gem setups and see the tree and every gem with its supports. Picking a tree also picks the gem setup with the same name. It is only for looking: upgrades, the item tester and the price check never compare against it.
- **Your build stays picked**: the build you pick at the top of the Path of Building page, or your newest snapshot, stays the one in use (also after a restart) until you pick another or save a new snapshot. Upgrades, the item tester and the price check comparison always use it, so looking at another build, like the levelling guide, doesn't change it.
- The old levelling plan (tree order, gems per stage) is removed.

## 1.0.51 - 2026-11-11

- **Every tree and setup of your own Path of Building builds**: the Tree, Items, Skills and Config pickers on the Build tab now work for your own PoB builds too (they used to be greyed out), so a build with a levelling tree, a mapping tree and an endgame tree, each with its own gems and supports, can be looked at and used in every tab. For your own builds the choice is kept by PoE Helper and your PoB file is never changed; snapshots and imported builds save it in the build as before. Divider sets like "-------" can't be picked. Switching the skill set or tree puts the main skill back to that setup's own.

## 1.0.50 - 2026-11-10

- **One price check hotkey**: Alt+E prices the item and, under it, shows what it does to your build (what Ctrl+E did). Settings → Price check → the compare switch turns the build part off; then Path of Building isn't run and Alt+E only prices. The separate compare hotkey is gone, and so is "Price check with mod tiers" (the normal price check reads the mods anyway).

## 1.0.49 - 2026-11-10

- **Chat macros** (new page in the menu, under Tools): F1 to F5 each press Enter, type your text and press Enter again in game. F1 is **/exit** (log out to character select) and F2 is **/hideout** to start with; F3 to F5 are yours to fill, with ideas like /kingsmarch, /menagerie, /delve or @last as you type. Untick **Send** to only type the text, e.g. "@last " to start a reply. The keys only work while Path of Exile is the active window, so F1 to F5 keep working normally in every other app, and your clipboard is put back after each macro. One key press sends one message, the same as typing it yourself. Turn them all off with "Use chat macros".

## 1.0.48 - 2026-11-10

- **Compare items with your build in game (Ctrl+E)**: hover an item and press Ctrl+E. The price check pops up as usual, and under it Path of Building shows what the item does to your build, like the item tester: DPS, life, resistances and the rest, per slot it fits. It uses the build you last picked on the Path of Building page. The normal price check (Alt+E) never starts Path of Building, so it stays fast. Settings → Price check → "Compare items with my build" turns it off; then the hotkey does nothing and nothing is calculated. The hotkey can be changed there too.

- **Builds with several trees and setups**: an imported build (or a snapshot) that has more than one passive tree, item set, skill set or config set, like a levelling tree and an endgame tree, keeps all of them, and the Build tab gets **Tree**, **Items**, **Skills** and **Config** pickers to switch between them. Picking a tree also switches to the item, skill and config sets with the same name, like Path of Building's loadouts. Your choice is saved in the build, and every tab (Calcs, Tree, Upgrades, Support gems) uses it.

## 1.0.47 - 2026-11-10

- **Taskbar icon, the real fix**: the icon file stored its small sizes (16 to 48 pixels) as compressed PNG pictures. The title bar could read them, but the taskbar often can't, so it showed a blank square. The small sizes are now classic bitmaps that every part of Windows reads; only the 256 pixel size stays PNG. The same goes for the classic icon and for your own picked icon. After updating, quit PoE Helper from the tray and start it again.

## 1.0.46 - 2026-11-10

- **Stacked currency is simpler**: Small stacks come first, then Big stacks. Transmutes and Augmentations no longer have categories of their own: Orb of Transmutation and Orb of Augmentation join the lowest tier of Small stacks (3 or more), and FilterBlade's own blocks for them are switched off safely, so the filter still loads in game.
- **The menu is grouped**: Overview on top, then **Loot** (Loot filter, Tier designer), **Wealth** (WealthyExile, What to farm) and **Tools** (Path of Building, Regex, Daily lab), with Settings at the bottom.
- **Patch notes** show the last 5 versions, with a link to every release on GitHub.
- **Item tester** sits in its own column to the right of the stats on the Build tab (under them on a narrow window). There's no Test button any more: press Ctrl+V anywhere on the tab with an item copied and it is tested straight away. Gains and losses in Path of Building's tooltips are blue and orange too.

- **Taskbar icon, second try**: Windows ignored the icon PoE Helper gave the taskbar unless a "relaunch command" came with it, so the taskbar could still show a blank square. Now both are set, the window gets its icon from the real .ico file, and a copy run from the source folder gets its own taskbar identity so it never borrows the installed app's.
- **Small icons are clearer**: the tray and the small sizes of the app icon use a version drawn for small sizes (closer on the flask, brighter red, no smoky texture), and the menu shows the bare flask with a soft red glow instead of a dark square on the dark menu.

## 1.0.45 - 2026-11-10

- **Colour-blind friendly everywhere**: gains, losses, on and off are now blue and orange across the whole app (Compare snapshots, net worth per hour, prices, regex picks and more), like the tree. The + and − signs stay.
- **Overview**: a net worth chart for the last day (from snapshots you already have, no extra requests) and one-click cards for your most used pages. The empty bar under "Requests today" is gone until there are requests.
- **Menu**: the app's icon sits next to its name; the version, release date and install date each get their own line; the theme dots are labelled "Look".
- **Buttons**: small and plain buttons use the normal font instead of the game font, so long labels like "Log in again on pathofexile.com" read easily.
- **Settings → Speed** says what it means: "Normal (half of what GGG allows)".

- **New icon**: a tall, square life flask in a brass frame, seen from the side at an angle, with murky blood-red liquid and a red glow, in a worn brass border. The old gold diamond is still there: Settings → Tray and app icon → **Classic**. If you picked your own icon, yours stays. Windows may show the old icon for a while until it refreshes its icon cache.

## 1.0.44 - 2026-11-10

- **Cleaned out leftovers** from removed features: the old item test page, the automatic fractured tiering, a few unused background requests and settings, and about 40 unused styles. Nothing you use changes; the app just carries less.

- **The taskbar icon stays**: Windows sometimes showed a blank icon for PoE Helper (after it was hidden in the tray, or after an update). The taskbar now takes the icon straight from PoE Helper.exe, or from your own icon if you picked one, and it is set again each time the window comes back.

## 1.0.43 - 2026-11-10

- Notes for developers who work on PoE Helper (how it is built and released). Nothing changes in the app itself.

## 1.0.42 - 2026-11-10

- **Tree changes stand out**: nodes the optimiser takes get a bright blue ring with a glow, nodes it gives up an orange ring and a cross; a + or − badge says which is which. Both sit on a dark band so they show over the node art. The connections it takes are blue and the ones it gives up dashed orange. Pointing at a swap dims the rest of the tree.
- **Passive points match your level**: the tree counted every quest point at any level (51 at level 28). Now it counts level − 1 plus the quest points of the acts you have probably done by that level (as in the levelling plan), and the bandits' point after act 2: 32 at level 28. Hover the points to see which act it assumes. Ascendancy points follow the labyrinths the same way. The optimiser's "Use unspent points" uses this too.

- **Skill parts, like in Path of Building**: under Main skill on the Build tab you can now pick the skill of the group (Summon Sacred Wisps or Kinetic Blast), its part (Kinetic Blast: Projectile or Explosions; Explosive Arrow: fuses or the arrow), stages, active mines, and for minions the minion and its skill. Snapshots keep your choice, and the Build, Calcs, Tree, Upgrades and Support gems tabs all use it.

## 1.0.41 - 2026-11-10

- **Tree changes are colour-blind friendly**: new nodes are blue, nodes given up have a dashed orange ring, and the path to a node is a dashed white line (it was red and green before). The optimiser's lists and the tree tooltips use the same blue and orange.
- **Buffs you have under a condition are ticked when it holds**: "You have Tailwind if you have dealt a Critical Strike Recently" ticks Tailwind when you crit often enough (also Onslaught, Arcane Surge, Unholy and Chaotic Might, Fortification, Adrenaline, Elusive).
- **Have you Crit Recently** is ticked with at least 40% crit chance, and **Have you dealt a Non-Crit Recently** below 90%.
- **The enemy's conditions are ticked too** (For Effective DPS), as an estimate from your main skill: **Shocked** with a good chance to shock or mostly lightning hits, **Chilled** with a fair share of cold, **Frozen** with a high chance to freeze, **Ignited** and **Burning** with a good chance to ignite, and **Blinded, Intimidated, Crushed, Unnerved, covered in Ash or Frost, on Consecrated Ground** when your tree, gear or gems inflict it. Only options you haven't set; **Tick from my build** does it for a snapshot you have.

## 1.0.40 - 2026-11-10

- **Upgrades and Support gems start with your main skill** in "For the skill", and links default to the most links your build has.
- **Support gems uses the character level of the build you pick**, and **Gem quality is a choice of 0 (new gems) or 20**.
- **Upgrades: a search the trade site won't take from the app opens on the trade site by itself** (with every weight filled in), without a message about it.
- **Configuration: the sections are packed in columns**, so a short section (Skill Options, say) no longer leaves an empty gap next to a long one.

## 1.0.39 - 2026-11-10

- **Fixed: "No such node"** on the Tree tab: pointing at a node or clicking it asked Path of Building about the wrong node, so the stats of a node and changing the tree didn't work.
- **Fixed: "Path of Building stopped (3221226505)"** for builds with a timeless jewel (or other conquered passives): unpacking Path of Building's timeless jewel tables went through a call from Path of Building back into the app, which could crash it. The tables are now unpacked once into the app's own folder beforehand (Path of Building does the same with its .bin files). If Path of Building ever stops, the message now says what it was doing, and it starts again by itself.
- **Stats is now the Build tab**, right after Snapshot, and **Save snapshot opens it** with the new snapshot.
- **The item tester is on the Build tab and looks like Path of Building's Items tab**: paste or copy an item and you get Path of Building's own tooltip, the item on the left and "Equipping this item in … will give you" with every stat it changes on the right, for each slot it fits.
- **Snapshots tick the Configuration for you**: charges you generate (power, frenzy, endurance), Onslaught, Arcane Surge, Unholy and Chaotic Might, Fortification, Tailwind, Adrenaline, Lifetap and Consecrated Ground when your tree, gear or gems give them, **Rage at its maximum** when you can gain Rage, a flask when you have one and a warcry when you use one. Only options you haven't set are changed, and your own ticks still carry over to the next snapshot. **Tick from my build** on the Configuration tab does the same for a snapshot you already have.
- **Full screen tree**: the button in the tree's corner fills the window with it (Esc leaves).
- **Optimiser: point at a swap to see it on the tree** (new nodes green, given-up ones red); click it to go there.
- **The tree has the real art now**: every passive's icon and frame, allocated or not, like in Path of Building. They come from your Path of Building folder (the passive tree files GGG publishes for tools like it), read when you look at the tree; the app doesn't ship them.

## 1.0.38 - 2026-11-10

- **Path of Building → Tree**: your passive tree from Path of Building, with what you allocated, jewels in their sockets and your ascendancy. **Point at a node** to see its stats and what it does to your build, like Path of Building's tooltip ("Allocating this node will give you…", also with the whole path to it, which lights up). Search, drag to move, scroll to zoom.
- **Change the tree of a snapshot**: click a node to allocate it with the path to it, click an allocated one to remove it (and what hangs on it), click a mastery to pick its effect. Points used / available are shown, what the change did shows at the bottom, and **Undo** takes it back. The snapshot is saved with the new tree.
- **Path of Building → Levelling plan**: how to get to the build from level 1. Path of Building works out the order to take its passive tree in (each time the path worth most per point for damage and life, only through nodes of the build), shown in stages (level 12, 22, 32, 40, 50, 60, 68, 75…) with the points you have by then (quests counted), the notables to take, the ascendancy points by labyrinth, and, if you ask, the best support gems you can use at each stage.
- **Upgrades and Support gems for any skill** ("For the skill" on both tabs): type a skill gem (Sunder in act 1, say) and the gear upgrades, the weighted trade search, the best mods and the best supports are worked out for it at your level, with its sockets filled with the best supports you can use (links by level, or pick them). If your weapon can't use it, a plain weapon it can (the best base for your level) is used, and the app says so. Nothing is saved.
- **Levelling plan: pick your levelling skill** (any skill gem, say Rolling Magma or Splitting Steel). It gets the best supports at every stage (2-link before 12, 3 until 31, 4 until 60, then 5), with its gem level at that character level; the tree is ordered for it until you switch, and the plan says where to switch to your build's skill (when that one does more, or at the level you choose).
- **Timeless jewel finder** (Path of Building → Tree → Timeless jewel): pick one of your jewel sockets and a jewel (Glorious Vanity, Lethal Pride, Brutal Restraint, Militant Faith, Elegant Hubris, Heroic Tragedy). Path of Building puts the jewel in with **every seed**, conquers the passives in radius like the real jewel, and ranks the seeds by what they do to your DPS, life or effective HP. **Show** lists what your notables become (and marks them on the tree), **Search the trade site** opens the best seeds cheapest first, and **Use it** puts the jewel in the snapshot. Most jewels take a second or two; Glorious Vanity a few minutes.
- **Share and import builds** (Path of Building → Snapshot): **Copy build code** puts the build's Path of Building code on the clipboard; **Share on pobb.in** uploads it and copies the link. **Import** takes a code or a link (pobb.in, poe.ninja, pob.codes, Maxroll, Pastebin, Rentry, poedb), saves it with your snapshots and opens it, so Stats, Tree, Calcs, the optimisers and Open in Path of Building all work on it.
- **Open in Path of Building**: a button next to the build picker starts Path of Building with that snapshot (or build) open. (Path of Building opens the build it had last, so the app sets that in its settings first; a copy of the settings is kept as Settings.xml.poehelper-backup.)
- **Path of Building → Support gems**: finds the best support gems for your main skill. Every support that can support it is tried in place of each of yours, **at the highest gem level you can use at your character level** (or a level you type in, to plan ahead), and Path of Building keeps the set with the most DPS. It shows what to take out and put in, the gain, the mana cost, and the next best gems for every socket. Gems that need a higher level than the one you plan for are counted as not usable, and their sockets get gems you can use. Tick gems to keep them (Fortify, say); Awakened and exceptional gems are optional. **Put these in the snapshot** applies them.
- **Tree optimiser** (Tree → Optimise): with the same points, it gives up the nodes worth least and takes paths worth more, one swap at a time, for DPS, life or effective HP, while the limits you set hold (life, effective HP, DPS, resistances, and your gear's attribute requirements). Every swap is checked by Path of Building and listed; new nodes show green on the tree and the ones given up in red. Nothing is saved until you press **Keep this tree**; **Go back to my tree** leaves the snapshot as it was.
- **Tree heatmap**: colours every node by how much DPS, life or effective HP it adds on its own (Path of Building's node power), so the best next picks stand out; allocated nodes that add nothing to it are dimmed.
- **Path of Building → Calcs**: Path of Building's Calcs tab for your main skill, laid out the same way. **Point at a number** to see how it's worked out: the base, the multipliers and the table of every modifier with its source (tree node, item, skill), like in Path of Building. Click to keep it open.
- **Configuration: map modifiers are tick lists** at the bottom of the page: tick the prefixes and suffixes your map has (up to 4 each, like Path of Building's slots) instead of picking them from 8 menus.
- **Configuration shows what a change did**, right away at the bottom of the window: DPS, life, effective HP, defences and the rest, before → after.
- **Search the trade site:** when the trade site still says "Query is too complex", the app searches again with fewer stats instead of stopping, and **Full search on the trade site** opens the trade site with every weight filled in (logged in there, it allows the bigger search).

## 1.0.37 - 2026-11-10

- **Scrolls are a subcategory of Currency**, right below General: Wisdom scroll, Wisdom scroll 3+, 5+, 10+, then Portal scroll, 3+, 5+, 10+, then Scroll fragment. The campaign scroll rules stay in Levelling currency.
- **Levelling currency is under Campaign** in the category list.
- **Tier designer: Smaller / Bigger** changes the text size of Tier 2 to Tier 6 at once (2 points a press, within the game's 18-45). Tier 1 keeps its size.

## 1.0.36 - 2026-11-10

- **Path of Building → Configuration**: Path of Building's Configuration tab in the app (charges, Onslaught, Fortify, enemy is Shocked, boss type, map mods, shrines and the rest), only the options that matter for the build unless you ask for all, with search. Changes are saved into the snapshot and recalculated right away. **A new snapshot keeps them**: it starts with the ticks of your last snapshot of that character, whether you set them here or in Path of Building.
- **Path of Building → Stats: point at a gear row** to see the exact item, like the game's tooltip.
- **Path of Building uses its own icon** in the menu (from the Path of Building.exe on your PC) and sits right above Settings.
- **Search the trade site: "Query is too complex" fixed.** The search is sent with your login (POESESSID, to pathofexile.com only) so the trade site allows the bigger search Path of Building makes; without a login it keeps the 8 stats worth most.
- **WealthyExile: the snapshot comes first.** Take snapshot and what your stash is worth are at the top; below it every snapshot is listed with its change, and clicking one shows your stash as it was then. Tabs and automatic snapshots are folded away once set up.
- **Loot filter:** Check prices and Set category prices are only on currency, fragments and league mechanics, not on gear bases. Show in app from the price check scrolls the category list to where you are.

## 1.0.35 - 2026-11-10

- **Currency has six tiers.** FilterBlade's currency Tier 7, 8 and lower go into Tier 6, so the six looks of a tier design cover all of it. This is worked out again from every FilterBlade download, and a move into Tier 7 or lower (yours or price review's) lands in Tier 6.
- **Scrolls page** under Currency: every Portal Scroll, Scroll of Wisdom and Scroll Fragment rule of your filter in one list (stacked, campaign and the plain ones), biggest stacks first. Each keeps FilterBlade's look; show, hide or restyle them there.

## 1.0.34 - 2026-11-10

- **Base ranks only in maps.** In the campaign bases keep FilterBlade's own look; the rank looks (and hiding bases below your rank, as before) start at area level 68.
- **Search the trade site (Path of Building → Upgrades):** the search is now sent exactly the way Path of Building sends its own (search engine and weapon categories as PoB has them). If the trade site still refuses a search, PoE Helper now shows the reason the trade site gives instead of just "GGG 400".

## 1.0.33 - 2026-11-10

- **Fixed: the item tester, Upgrades and Search the trade site stopped with "attempt to call method 'Item'".** The released Path of Building makes items differently from its newest code; PoE Helper now works with both.
- **Snapshots take the skill that does the most damage as the main skill.** Path of Building's import picks the socket group with the most gems, which is often your aura link (Grace instead of Flicker Strike).
- **Stats: pick the main skill** at the top. It is remembered for that build, and the item tester and Upgrades use it too.
- **Compare is now Compare snapshots**, the last tab.

## 1.0.32 - 2026-11-09

The Path of Building page now does Path of Building's maths, not only snapshots. It has tabs, and every tab works on a snapshot or on any build in your PoB builds folder:

- **Item tester**: copy an item in game (hover it, Ctrl+C) and the Item tester shows what it does in each slot it fits: DPS change in %, life, energy shield, effective HP, resistances, attributes. No price check hotkey needed; the last items you copied stay as buttons to flip back to. You can also paste an item, or set the item tester hotkey to copy and open it in one press.
- **Stats**: everything Path of Building's side panel shows: DPS (and each skill in full DPS), average hit, speed, crit, life, ES, mana and regen, effective HP and the biggest hit you can take of each type, armour, evasion, block, suppression, resistances with how far over the cap, attributes and charges. Plus your gear and your gem links.
- **Compare**: two builds side by side, like yesterday's snapshot and today's: every stat with the change, the gear that changed and the gems that were added, removed or levelled.
- **Upgrades: find a better item on the trade site**, like Path of Building's trade search. Pick a slot, what matters (damage, defence or both), the highest level requirement and the most you want to pay. Path of Building puts a blank item of the same base in that slot and tries each stat on it, so every stat gets a weight for what it adds to your build (a resistance you need counts a lot, one over the cap nothing). The trade site lists items by the weighted sum of their stats, and Path of Building tests the 10 best in your build: DPS and effective HP change, the rest of the changes, the price, a Copy whisper button and Open in the item tester. 2 trade requests per search. Below it, Best mods for your items shows which single mod would help each of your rare items most.

A third ring slot and abyssal sockets only show when your build has them.

## 1.0.31 - 2026-11-09

- **Fixed: snapshots failed with "Path of Building didn't start: _SimpleGraphic.def.lua: No such file or directory".** An installed Path of Building doesn't have that file, so PoE Helper now brings its own copy.
- **Loot filter search shows the category of each base** it finds, under the name: "Regal Orb, Tier 5, Currency: Big stacks" instead of three Regal Orbs you can't tell apart.

## 1.0.30 - 2026-11-09

- **Path of Building → Snapshot: characters grouped by league.** The current league is first, then your other leagues. Standard and Hardcore characters are hidden until you tick Show Standard and Hardcore, and Only <league> shows just the current league. Your choice is remembered.

## 1.0.29 - 2026-11-09

- **Path of Building has its own page** in the menu (under Regex), instead of a section in Settings.
- **Snapshots of your character** (Path of Building page): like Path of Building's Import tab, it reads your gear, gems, passive tree and jewels from pathofexile.com with your login (private profiles too) and has Path of Building make them into a build, saved as a new file in `PoE Helper snapshots` in your builds folder. Open it in Path of Building like any build; older snapshots stay. Pick a character or leave it on the one you played last, press Save snapshot now, or set a hotkey to save one from in game; it's in the tray menu too. Path of Building only runs while it makes a snapshot.
- **The price check no longer compares items with your Path of Building build**; that part was getting in the way of the price check.
- **The price check says where the item is in your filter**: "Shown by line 65 of your filter: Base ranks: rares, rank D", or the category and tier, or the section of the FilterBlade file. Show in app opens that place on the Loot filter page (Base ranks, My bases, Campaign or the tier), also for items whose base isn't in a tier list.
- **Copy and paste a look** on the Loot filter page: Copy look on any tier (or in the look editor), then Paste look on another tier gives it the same colours, size, sound, beam and icon. In the look editor, Paste puts the copied look in the editor first, so you can adjust it before Save look. Works for My bases too.

## 1.0.28 - 2026-11-09

- **Path of Building in the price check** (new, Settings → Path of Building): turn it on, pick one of your builds, and checking a piece of gear shows what it does to your build in each slot it fits: DPS (or full DPS) change in %, life, energy shield, effective HP, resistances, attributes and more, instead of what you wear now. It's worked out by your own installed Path of Building (Community), run in the background, the same way its item tooltip does. Save your build in Path of Building and press Reload to compare with the new version.
- **Regex → Gems: Copy search on every part** (Act 1 · Nessa, Act 2 · Yeena…): copies a search for just the gems you picked in that part, so you can search one vendor at a time; your picks and the full search stay as they are.

## 1.0.27 - 2026-11-09

- **Regex → Gems: a Picked view** (next to the act tabs): only the gems you picked on that tab, whatever the colour, kind or search filters say, still in parts by vendor. Click one to drop it.
- **Regex → Gems: "Copy picks from Act 1"** (on the Act 2 tab, and so on): adds the gems you picked in the act before to this act's picks.
- **Regex: Beasts has no Harvest beasts switch any more**: every beast is a Harvest beast now.

## 1.0.26 - 2026-11-08

- **Regex: saved gem searches, per act.** On the Gems page, Save as new keeps the gems you picked (and your class) under the act you're on; each act tab has its own list to load, update or delete.

## 1.0.25 - 2026-11-08

- **Regex: Gems** (new): every gem in the game, 855 of them (skill and support gems, transfigured, Vaal and Awakened), to click into a search for vendors (Lilly and the act vendors) or your stash. Filter by colour, skill or support, a name or a tag (fire, minion…); pick everything shown at once. Each gem gets the shortest piece of its name that no other gem has ("^fireb"; "Ice Nova" doesn't find "Ice Nova of Frostbolts"), and when they don't fit in one search you get several to copy one after another.
- **Gems: where to get them in the campaign.** Pick your class and every gem shows the first vendor that sells it to you ("A1 Nessa", "A3 Siosa", "A6 Lilly"); hover it for its quest reward and every vendor. Tabs for Act 1, 2, 3, 4 and 6+ list only the gems your class can have by then, and each act keeps its own picks, so you have a search ready for every vendor. Skill gems and supports sit side by side, each in parts by where you get them first (Act 1 · Nessa, Act 2 · Yeena, Act 3 · Clarissa, Act 3 · Siosa, Act 6 · Lilly Roth, quest rewards only, not sold), with a Pick all for each part. (Vendor and quest data from exile-leveling.)
- **Regex: Shields are with Quivers under Off-hand** in the item type lists.
- **Regex: the page doesn't jump any more** when you tick a tier or pick a mod: only that row and the search change, and the bar at the top keeps its height.

## 1.0.24 - 2026-11-08

- **Regex: Campaign items** (new): for levelling, pick an item type and the mods you want (movement speed, life, resistances…); the search finds them on any item, normal, magic or rare, by the mods' own text, at every tier or from a tier you pick ("T3 or better"). Any one of them or all of them, and searches can be saved.
- **Regex: Magic item mods shows the amounts** (T1 +91–100, T2 +77–90…) instead of the mod names (they're in the tooltip), and **ticking T2 ticks T1 too** (unticking a tier unticks the worse ones).
- **Item types come in parts** (Armour, Jewellery, One-handed and Two-handed weapons, Flasks, Jewels) in both lists.
- **Rapiers count as One Hand Swords everywhere:** Regex, Base ranks (one column and one Hide whole groups button) and Campaign → Hide item types. A group you hid as "Rapiers" before can still be brought back under "Hidden earlier".
- **The app's own sounds are gone from your filter:** the chime, sparkle and tinks the app put on tiers (Tier designer looks, Base ranks S and A, My bases, fractured bases, economy rules) are replaced by FilterBlade's own sound for each tier, or the game's alert sounds for the app's own rules. Sounds you added yourself stay. The look editor has "The filter's own sound (FilterBlade)" to pick.
- **WealthyExile: essences nobody trades right now have their picture too** (poe.ninja doesn't list them, so GGG's own picture of the essence is used).
- **WealthyExile: divination cards have their picture** (poe.ninja has none for cards, so the stash's card picture is used).

## 1.0.23 - 2026-11-08

- **Price check: "Show in app"** (was App) opens the Loot filter at the item's tier, with the item picked and the tier lit up, so you can move or restyle it right there.
- **Price check: "Shown by line …" knows campaign from maps**: rules for the campaign only count for an item from the campaign (by its item level; currency and cards count as maps).
- **Show all currency** (a button on the Currency page of the Loot filter): for the league start, every currency tier shows, also the ones your filter hides (Portal and Wisdom scrolls, Augmentations…) or switched off for your strictness, each with its own look. Press it again to go back to your filter's choices.
- **Scarabs are gone from the Loot filter list** (and from Price review), as they leave the game. Your filter's own scarab rules stay as FilterBlade wrote them.
- **Regex: Magic item mods** (was Item mods), redone for rolling magic items: pick the item type (and for armour the defence: Armour, Evasion, Energy Shield or a mix; every base of one type rolls the same mods) and tick any of T1 to T4 of the mods you want. The search uses the mods' names, which a magic item has in its own name ("Searing Goat's Horn of Success"), and the item must have every mod you tick. No item level or match options any more, and searches can be saved like the map ones.
- **Folded category list: subcategories open in a small menu** next to the icon you click (a little corner mark shows which icons have them). Esc or a click elsewhere closes it.
- **Atlas and Hideout: dropdown lists are readable** (they opened light grey with light text).
- **Regex: Beasts has no red / yellow choice any more**: every beast you can capture is a red beast now.
- **Hide item types: "Rapiers (thrusting swords)"** is spelled out, and every button shows a few example bases when you hover it. Rusted Spike and the other rapiers are their own item type in game, so One Hand Swords doesn't hide them.
- **WealthyExile shows the missing pictures:** gems, astrolabes, runegrafts, essences, divination cards and the rest now look in the right poe.ninja list, including items that have no price right now.

## 1.0.22 - 2026-11-06

- **Campaign → Hide item types** (new, in the Loot filter list): click the item types your build doesn't use (claws, wands, shields, body armours…) and their normal and magic drops are hidden while you level. Greyed out = hidden, click again to show. Choose up to which area level (67 = the whole campaign), keep linked items (4-links and more by default), and hide rares of those types too if you like.
- **Base ranks → Hide whole groups is a switch now.** A hidden group is greyed out; click it again and every base gets back the rank it had (bases that are also in another hidden group stay hidden with it). This replaces the Undo button and is remembered.
- **Regex: Item mods.** Pick an item class, a base and its item level (and up to two influences) to see every prefix and suffix it can roll with their tiers. Click the mods you want, pick "T3 or better" and the like, and choose Any one of them, All of them, or A prefix and a suffix. The string lights up the item in your stash search while you roll it. All mods of gear, flasks and jewels come with the app (from the game data).
- **Regex: Beasts.** Search strings for the beasts you want in the Bestiary or among itemised beasts in your stash: red (recipe), yellow and Harvest beasts, a price range from poe.ninja, family and group, and a click on any beast adds it or leaves it out. Each beast gets the shortest piece of its name no other beast has; when they don't fit in one search (250 characters) you get several to copy one after another.
- **Regex sits right below WealthyExile** in the menu.
- **Atlas is the default look now.** You're switched to it once with this update (if you picked Hideout, you keep it). Dark is still in Settings → Appearance.
- **Fold the Loot filter's category list down to its icons** with the « button next to the search box (» brings the names back). Hover an icon to see its name; a click opens that category (the subcategory you were on, or its first one). The app remembers your choice.

## 1.0.21 - 2026-11-06

- **Two new looks, Hideout and Atlas** (Settings → Appearance, or the three dots at the bottom of the menu). Hideout is dark stone with bronze trim and gold headings; Atlas is night blue with silver-blue trim. Both use the game font for headings and buttons. Dark stays the default, and items keep the colours your filter gives them.
- **Cards & gems sit right below Fragments** in the Loot filter list.
- **Abyss jewels in parts like normal jewels:** Normal, Special (corrupted) and Levelling, with the four abyss jewels as tick boxes. Jewel tiers only show the item level slider (no area level or quality).
- **The area level slider is only on campaign tiers** (levelling flasks, rares, currency, gems…), where it sets the area level they stop at; endgame tiers (flasks, tinctures, RGB, maps…) don't show it.
- **Settings: Updates sit right below Requests**, so Check now is in view straight away.
- **Rares, Crafting bases and Special bases moved to Miscellaneous** at the bottom of the list (Base ranks does most of that work now).
- **Gems, FilterBlade style:** Generic first, then Special, then Exceptional. Each page is in FilterBlade's sections (gems with gem levels, with quality, +1 gems, the campaign; top gems; the exceptional tier list S/A/B/C; transfigured and special cases), the tiers have FilterBlade's names (Level 21+, Level 20, Level 18-19, Level 2-17, Quality 23%+…), and gem level, area level and quality have sliders. Tiers without a list show a gem (Blight) instead of the category name.

## 1.0.20 - 2026-11-06

- **Base ranks: the kinds of drop are Rares, High ilvl bases, Fractured and Influenced**, in that order, and all start at "All ranks". Synthesised items are left to your filter. ("Crafting bases" is now called High ilvl bases.)
- **Base ranks: more views**: Caster weapons (wands, sceptres, staves), Melee weapons (axes, swords, claws, rapiers, maces, daggers), Bows (bows and quivers) and Minion (Convoking Wand, Bone Helmet, the spirit shields…). They're for looking only: every base keeps its one rank.
- **Share your loot filter settings** (Settings): Export saves everything you set up for the filter (tiers and looks, base ranks, my bases, clusters, your rules, category prices, the tier designer and your own drop sounds) to one file. A friend presses Import and gets your setup; their account, league and filter file stay theirs, and Undo import brings their own back.
- **Divination cards: Stacked cards are their own subcategory** instead of sitting above Tier 1.
- **Set category prices**, on every priced category's page: the Price review table (a price per tier, Include, the moves it suggests) for that category only, right above its tiers. ("Auto-tier…" used to take you to the Price review tab.)
- **Tiers show the price you set** ("39 bases, 20d+") instead of the typical price, once you've typed one.
- **Special bases: the Fractured part is gone from the list**; Base ranks decides fractured items.

## 1.0.19 - 2026-11-06

- **Jewellery ranks fixed.** They were one rank off: Vermillion, Amethyst, Prismatic, Two-Stone Ring, Onyx, Agate, Citrine, Turquoise Amulet and Stygian Vise are S; Cerulean, Steel, Diamond Ring, Heavy Belt, Bone Ring and the rest of that list A; Seaglass Amulet, Gold Ring, Chain Belt, Rustic Sash… B; nothing in C; the rest D.
- **Stygian Vise is a belt** on the Base ranks page (it was listed with the amulets).
- **Base ranks: always sorted by rank.** Every column shows S first and D last.
- **Regex: map types are left out of the stash search.** Shaper, Elder, Conqueror, Originator and blighted maps have their own sections in the map stash, so the search is shorter; they still go into the trade search.
- **Flasks and tinctures, FilterBlade style.** Their tiers show item level, area level and quality (at least / at most / exactly / any, with a slider), rarity, and their bases as boxes you can untick. Tincture and flask labels show a real item instead of the category name.
- **Tiers FilterBlade left empty take items again** (Tier 1 of essences, say): drag or add items into them; an empty one never catches everything.
- **Flasks & jewels are no longer in Base ranks** either.
- **Heist and Ritual bases are no longer in Base ranks**: your filter's own Heist and Ritual settings show them.
- **No separate Minion tab**: minion bases are in Armours and Weapons or Jewellery; "All minion bases" in Hide whole groups still hides them all.

## 1.0.18 - 2026-11-06

- **WealthyExile works again.** The page stayed empty since 1.0.15 (a part it needs went missing when the Price check history page was removed).
- **Base ranks: Armours and Weapons, Jewellery and Minion.** Three tabs on the page. Jewellery starts from the usual ranking (Vermillion, Amethyst, Two-Stone… S; Cerulean, Steel, Vanguard Belt… A; Gold Ring, Chain Belt, Rustic Sash… C); rings, amulets and belts you ranked yourself keep their rank. Minion shows the minion bases (Convoking Wand, Bone Helmet, Bone Ring, the spirit shields…) with their rank.
- **Hide whole groups, rearranged:** Off-hand (Shields, Quivers), one-handed and two-handed weapons, All minion bases, and armour bases by defence.
- **Base ranks: an item level for every kind of drop.** Fractured, Synthesised, Influenced, Crafting bases and Rares each have an "Item level ≥" slider (and a box to type it); 1 means any.
- **The loot filter file options moved to Settings** (Loot filter file): the filter you build on, Write filter, rewriting on a new download and the filter folder.
- **Loot filter: nothing is pinned by default.** Currency, Divination cards, Scarabs and Uniques are no longer pinned for you; pin what you like.
- **Regex: the search is always your whole setup.** Every wanted mod and every number you fill in must be on the map, together with the mods you skip; the "Any one / All" switches are gone.
- **Regex: Shaper, Elder, Conqueror, Originator, Blighted and Blight-ravaged maps are skipped by default**, with a line between them and the map's rarity.
- **Regex: favourite mods.** Click the star of a mod to keep it at the top of the list in every search (it isn't skipped or wanted by that).
- **Updates install without the installer window.** After you press Restart to update, the new version installs quietly in the same folder and the app opens again by itself. (This update itself still shows the window one last time.)

## 1.0.17 - 2026-11-06

- **Regex: "Reach all / Any one"** replaces the "Any one is enough" switch in Numbers, so it's clear the map must reach every minimum unless you pick Any one.
- **Regex: "Skip all shown" and "Unpick shown" are gone.**
- **Base ranks: hide whole groups.** Move all shields, a weapon type (all staves, all bows…) or the armour bases of one defence (all pure Armour, all Armour / ES…) to D in one click, with Undo.
- **Regex: saved searches can be changed.** Load one, change what you like and press Update; Save as new keeps it under another name. Delete works on the loaded one (it didn't before).

## 1.0.16 - 2026-11-06

- **Base ranks have five ranks and start from the usual ranking.** S, A, B, C and D (untiered, the lowest and the default). Every base starts where FilterBlade's ranking puts it (Royal Plate S, Vaal Regalia B…); Reset all brings that ranking back. "All ranks" is now D and up, and "C and up" is new.
- **Regex: Nightmare maps.** Tier 17 maps are called Nightmare maps now. They're always rare and never influenced, so those choices are left out for them; corrupted and identified still apply.
- **Regex: the quality box is gone**, and the Nightmare mods of regular maps are called Originator mods, so they aren't mixed up with Nightmare maps.
- **Regex: saving a search works.** Type a name next to the Save button.
- **Regex: quick buttons for the trade search**: Tier 16 and 8 mods, instead of typing them.

## 1.0.15 - 2026-11-06

- **New Regex page, starting with Map mods.** Click the mods you can't run to skip maps with them (right click the ones you want), set the quantity, rarity, pack size, more maps / currency / scarabs / divination cards and quality you want, pick the map type, rarity, corrupted and identified, and copy the search for the stash or map device box. One short piece covers several mods where it can (every curse in one), and it warns you past the game's 250 characters. Regular and Tier 17 maps each have their own list; Nightmare mods can be shown too. Save your searches by name.
- **Buy maps like these:** the same choices as a trade site search (instant buyout, cheapest first, the tier you pick), opened in your browser, including more maps / currency / scarabs / divination cards, and "at least 8 mods" for fully rolled maps.
- **Map warnings are gone**, from the overlay and from Settings, with their saved list.
- **Base ranks** replace the base visibility table. Every base has a rank, S (best) to C (the lowest and the default). Left click a base for a rank up, right click for a rank down, or drag to paint with the S/A/B/C brush, just like the cluster jewel grid.
- **Lowest rank shown, per kind of drop**: Fractured, Synthesised, Influenced, Crafting bases (normal and magic at item level 82+, adjustable) and Rares each pick S only, A and up, B and up, all ranks, hide all, or leave it to your filter. "Rares: S only" with "Fractured: B and up" hides a B rank Vaal Regalia as a plain rare but shows it fractured. Uniques and 6-socket items are never hidden by this.
- **Show by rank**: one column per rank for the bases you're looking at, or "All bases" to see every base by rank, so you can see what's in and what's out.
- **Rank by base order** ranks every column in one go (best base S, next two A, next two B, the rest C).
- Your old fractured choices move over: the top look becomes S, the fractured look B, and Fractured is set to "B and up".
- **Tier 1's border is the colour of its text** instead of white, on the white Tier 1 label (your themes and filter are updated once). The "Keep white with the Divine sound" switch is gone: Tier 1 always keeps the white look and FilterBlade's sound; you still pick its text colour and size.
- **Game sound previews moved to the Tier designer**, below the design, where you pick the sounds.
- **The Price check history page is gone from the menu.** Your recent checks are on the Overview.
- **Daily lab works when poelab turns the app away.** poelab is behind Cloudflare, which sometimes answers plain requests with "poelab answered 403" (a new PC or network, say). The app now opens poelab like a normal browser instead, in a hidden window. If Cloudflare wants you to tick "Verify you are human", that window shows itself for you to click, then closes. The pass is kept, so it's needed only now and then.

## 1.0.14 - 2026-11-05

- **The category list really stays put now.** Opening Cluster jewels, Base visibility or Your bases showed an empty page for a moment while their data loaded, which threw you back to the top. The new page is now built first and swapped in at once, so the list on the left stays exactly where it was.

## 1.0.13 - 2026-11-05

- **WealthyExile is a dashboard.** Your worth by category (Currency, Scarabs, Divination cards, Uniques…) as cards with pictures, value, share and their top items; click one to list only its items, or search. Every item shows its picture, amount, price each and value, and your tabs are compared as bars. New snapshots keep each item's picture from your stash.
- **Loot filter: the add box only takes items of that category.** Typing in Delirium suggests delirium orbs, not every item in the game; a name from another category is refused, with the closest matches to pick from.
- **Loot filter: the category list stays on screen.** It's pinned to the top while you scroll the tiers, so picking a category (Belts, say) no longer throws you back up the page; the new category opens at the top of its tiers.
- **Fractured bases have their own palette.** A new top look for the best fractured bases (big, orange beam, star), next to the fractured look. In Base visibility, "Fractured: keep only the best" sets it all at once: in every column the 2 best bases get the top look, the next 3 the fractured look, and the rest are hidden when they drop fractured. There's a "Fractured: top" brush too. Plain copies are left alone, so you can hide a base and still see it fractured.
- **Cluster jewels: left and right click.** Left click moves a cell one step up (hidden → filter decides → good → top), right click one step down; an enchantment or a passive count does it for the whole row or column. Dragging still paints with the brush.
- **Tier designer: 8 more themes and Random.** Rose gold, Emerald, Arctic, Toxic, Royal gold, Crimson night, Sunset and Cyber, plus a Random card that rolls a new colour palette each time; Save as theme keeps one you like.
- **Settings: map warnings can be deleted,** one by one or all at once, and the usual list can be brought back.
- **Settings: Updates come before the patch notes.**
- **Reset everything.** Settings → Start over puts every look, tier, base, cluster, sound, hotkey and setting you changed back to a fresh install, and rewrites your filter to match. Your account, league, filter choice, history, net worth, saved themes and game sound copies stay. It can be undone once.
- The GitHub test build writes its release notes first, so it no longer fails.

## 1.0.12 - 2026-11-05

- **Tier designer: no more jumping to the top.** Changing a sound, colour or anything else keeps you where you are on the page.
- **Tier designer: no Apply button any more.** "Use this theme" puts the theme into every category of your filter straight away, and your changes to a tier go in by themselves a moment after you make them. "Undo last change" and "Save as theme" stay.

## 1.0.11 - 2026-11-05

- **Hear the game's own drop sounds.** PoE Helper finds your Path of Exile install and makes preview copies of its item filter sounds: Game sound 1 to 16 and the named ones (ShDivine, ShMirror, ShExalted…). Every ▶ for a game sound now plays the real sound, in the price check, the Loot filter page and the designer. It happens by itself at start, again after a game patch, and from Settings → Game sound previews ("Find my game", or pick the folder if it's somewhere unusual). Nothing from the game comes with the app: each PC makes its own copies from its own install. Your own recordings still work and take over where you added one.

## 1.0.10 - 2026-11-05

- **Corrupted 8-mod maps show their real look in the price check.** NeverSink gives corrupted maps with 8 or more mods a purple look; the app counted the rule's search letters instead of the map's mods, so it showed the plain tier look. The tier's rule now reads "corrupted and identified and 8 or more mods".
- **Giga and Big belts are back.** Resetting a category (or everything) also wiped the app's own tiers in every other category, and they were never made again. They come back once now, and a reset only touches the categories you reset: resetting Currency or Uniques brings back the default Giga or Big belts tier. A tier you delete yourself stays deleted.

## 1.0.9 - 2026-11-05

- **Fixes the empty window in 1.0.8.** A typo in the Tier designer page stopped the app's pages from loading, so the window stayed blank. Everything from 1.0.8 is still in.

## 1.0.8 - 2026-11-05

- **Tier 1 currency has FilterBlade's Divine sound again.** Themes had replaced it with the app's own "Divine tink" file; Tier 1 (and Giga) now play the game's alert sound 6, the sound FilterBlade gives your top currency. Your current filter and your saved designs are switched over once.
- **Items you hid can be brought back from the price check.** An item you hid with Hide used to say it "isn't in any tier" and offer unrelated tiers. Now it says it's hidden by you and lists every tier of its category, the one your filter had it in first; "Show here" puts it back.
- **Maps show their real tier in the price check.** The game now writes a map's tier only in its name ("Map (Tier 16)"), so the app read every map as having no tier and showed "Everything else". It reads the tier from the name now.
- **Unidentified items.** The price check offers only the mods you can see (implicits and enchantments), and has a new "Identified or not / Identified only / Unidentified only" choice, set to Unidentified only for an unidentified item. The map help text ("Travel to a Map of this tier or lower…") is no longer listed as a mod.
- **Forbidden Shako can be price checked by its supports.** The list of possible gems the advanced copy adds after each support ("Ice Bite(Greater Multiple Projectiles-Hallow)") is left out, the supports are searched with the trade site's support stats, and they're ticked from the start at your gem level or higher.

## 1.0.7 - 2026-11-05

- **Menu with game pictures.** Overview: Exalted Orb, Loot filter: Chaos Orb, Price check history: Mageblood, WealthyExile: Divine Orb, What to farm: Mirror of Kalandra, Daily lab: Offering to the Goddess, Tier designer: Orb of Alteration, Settings: Blacksmith's Whetstone. "Price check" is now "Price check history" and "Net worth" is "WealthyExile".
- **Expedition has its own category** under League mechanics, below Delve, with the logbook picture: Expedition currency (Astragali, Exotic Coinage, Scrap Metal, Burial Medallion), its big and small stacks, and Logbooks. The currencies still sit in your filter's currency tiers, so moving one there moves it in Currency too.
- **Mirrors no longer look like Divines.** The Giga tier takes Tier 1's look reversed: Tier 1's colour as the background with gold text and border, a beam and star in that colour and its own sound. It follows every theme, and the theme previews show it. Before, both were the same white label.
- **One Cluster jewels entry.** It opens the enchantment grid; "Edit the size looks" there opens the size tiers ("Large: the rest" and so on).
- **The cluster tables line up:** the passive columns of the large, medium and small tables sit under each other.
- **Readable tier names everywhere.** Every tier of the filter has a proper name now, like "4-link rares", "Corrupted maps", "Tier 1, item level 86+" or "12 passives, item level 84+: top", instead of ids like "Fourlinkedrares". The price check uses the same names as the Loot filter page.
- **Price check: moving an item to another tier.** The tier list shows each tier's typical price ("Tier 2, typically 46c"), picking a tier shows its look on the item at the top, and after Move the popup stays open with the item in its new look.
- **Price check: maps by tier.** A regular map like Map (Tier 16) shows the tier that takes it by map tier, with a button to hide or show that tier, instead of offering an unrelated tier like Valdo's maps.
- **Mageblood can be price checked by its flask count.** "Leftmost 4 Magic Utility Flasks…" didn't match the trade site, which writes it in the singular; mods now match whether singular or plural. On Mageblood it's ticked from the start, at exactly your number.
- **Price check: implicits from Ctrl+Alt+C.** Mods under an implicit header (like a corruption implicit "+1 to Maximum Frenzy Charges") are searched as implicit mods, not explicit.
- **Expired website login: click to log in again.** When pathofexile.com no longer accepts your login (GGG answers 403), you get one message instead of one per snapshot. Click it and the login window opens; the snapshot runs again as soon as you're logged in.
- **The price check stays open on the way to it.** Passing over other items while you move the mouse to the popup no longer closes it; it closes when the mouse is far from both the item and the popup, or when you click elsewhere.

## 1.0.6 - 2026-11-05

- **Daily lab works.** 1.0.5 showed "this.fetch is not a function" instead of the layout; it now downloads today's layout from poelab.
- **Clearer menu.** Bigger entries with icons, a marker on the page you're on, and Loot filter right below Overview.
- **Wider category list.** On the Loot filter page, drag the right edge of the category list to make it wider (double-click it to reset). The page also uses the full window width now.
- **Big belts looks like the multi-base uniques,** a bit louder: bigger text, a beam, a larger minimap star and a sound. It keeps following the "High variety - multi-bases" look, also through themes and the designer, until you edit Big belts yourself.
- **Giga follows your theme.** The Giga currency tier now takes the look of the top currency tier in every designer theme or theme you apply, a bit louder, until you edit Giga yourself. Before, it kept the original look whatever theme you chose.
- **Cluster enchantments shows the size tiers too.** Cells your economy tiers don't cover now show the look of the filter's size tier that catches them (like "Large: 12 passives, item level 84+"), or a dashed strike-through when that tier hides them. Hover a cell to see which tier it is.
- **"By enchantment (economy)" is gone from the list:** the Cluster enchantments grid already covers it. Cluster jewels has the Large Cluster Jewel picture.
- **Picking a category no longer jumps to the top of the page** when you'd scrolled down; it only scrolls back up to the tier list if you'd scrolled past it.
- **Stacked** starts with Big stacks and Small stacks.
- **New category pictures:** an Elder guardian map for Influenced maps, a Nightmare map for Nightmare maps, a tier 16 map for Regular maps and a Stacked Deck for Divination cards.

## 1.0.5 - 2026-11-05

- **Daily lab.** Press Alt+L in game, pick the lab (1-4) and today's layout from poelab.com shows in a window on top of the game. Press Alt+L or Esc to hide it. Star a lab as your favourite and Alt+L opens it straight away. If poelab hasn't uploaded today's layout yet, it says so, shows the newest one and checks again every 10 minutes. Also on the new Daily lab page in the menu.
- **What to farm.** A new page ranks the league mechanics by how much their loot gained in value this week on poe.ninja, with each one's most valuable, rising and falling items. Click any item for its 7-day price graph.
- **Big price changes are marked.** Items that doubled or halved this week get a badge in their tier and in Price review, with the old and new price and a 📈 graph button.
- **Base visibility, like FilterBlade's matrix.** Rare items → Base visibility lists every base FilterBlade knows: armour by defence type or class, weapons, jewellery, flasks and jewels, Heist bases and Ritual bases. Paint bases with a brush: Hide, Fractured: show or Fractured: hide. Hiding works in maps only unless you untick it, and "Keep item level 86 and above" keeps the good ones. Uniques, influenced, synthesised, corrupted, mirrored and 6-socket items are never hidden by it.
- **Cluster jewels by enchantment.** Jewels → Cluster enchantments shows every enchantment against its number of passives, per item level band, with poe.ninja's price in each cell and what your filter does with it. Paint cells with the top or good look or hide them, or mark them all by price ("top from 1 div, good from 20c").
- **Jewels have their own section:** Normal jewels, Abyss jewels, Cluster jewels (by enchantment and by size) and Cluster enchantments.
- **Heist tidied up:** Blueprints, Contracts, Rogue's Markers, Equipment (cloaks, brooches, gear and tools in one place) and Heist bases. Ritual bases are under Ritual, and Heist targets moved to a new Quest items category.
- **Thresholds in chaos or divines.** Each auto-tier row has two boxes, "Over [ ] c or [ ] div". The one you typed in last counts; the other shows the converted price.
- **Big belts.** Unique items get a "Big belts" tier above S tier with Heavy Belt and Leather Belt, created once.
- **Bigger label previews,** close to the size they have in game.
- **Hide hidden bases when they're fractured too:** "Also when fractured" and "Also when synthesised" under a gear category's tiers.
- **Logging in is more reliable:** the login window opens your account page itself after you log in.
- Dead Man's Sulphur and League exclusive moved to Current league; map categories show a map picture; clearer tier names for cluster jewels and Heist cloaks.

## 1.0.4 - 2026-11-05

- **Uniques tiered like FilterBlade.** S tier, A tier, A tier - jewels, B+C tier, the D tiers and the High variety tiers, grouped by letter. "Combine into one A tier" (and so on) moves every base of a letter into its first tier.
- **Stacked** is its own category under Currency: Big stacks, Small stacks, Portal scrolls, Wisdom scrolls, Transmutes and Augmentations. Every stacked tier has a "Stacks of at least" box to change its stack size.
- **Levelling currency** is its own category at the bottom of Currency.
- **Heist** is a league mechanic now: contracts, blueprints, Rogue's Markers, tools, gear, brooches and cloaks.
- **Maps** has its own section: Regular, Influenced, Nightmare, Blighted, Special maps (enchanted, corrupted, implicit and Vaal temple maps) and Other map items.
- **Ducats** moved to Current league, which now sits with the league mechanics.
- **Log in instead of copying your POESESSID.** Settings → "Log in on pathofexile.com" opens the official login page in its own window. Log in there yourself; when your account page shows, the app saves the session (encrypted, as before), fills in your account name if it's empty, and closes the window. The app never sees your password.
- **Look editor:** the preview shows the text size you pick, and the sound is one line at the bottom; press Change to pick another or drop in your own.

## 1.0.3 - 2026-11-05

- **Thresholds with their own unit.** In the auto-tier tables type "200c", "1 div", "1,5 div" or "0.5 ex" in any box and press Enter (or just click away). Mix chaos and divines in the same category; a plain number means chaos.
- **Apply all price changes.** A button at the top of the Loot filter page checks poe.ninja for every priced category and moves every item to the tier its price fits, in one go. Price review → Undo last run puts it back.
- **"Check prices" only marks what's wrong.** Only items that belong in another tier are coloured; the rest stay plain.
- **Jewels category** with normal, abyss and cluster jewels, and **Cluster jewel rules**: highlight or hide cluster jewels by base (small, medium, large), item level and number of passives.
- **Flasks & tinctures** is its own category now, in Rare items.
- **Names:** "Sanctified relics" is now Sanctum, and League-specific's first subcategory is Vials.
- **Simpler tabs.** Extra rules and Price tiers are gone: My bases covers adding bases, and the auto-tier tables cover prices. The old Price tiers highlights are switched off once, because they drew over your tiers. Rules made with "Hide…" in the price check are listed on the My bases page.

## 1.0.2 - 2026-11-05

- **Category pictures load for every category.** poe.ninja's exchange lists send each item's picture and real name in a separate list that wasn't being read, so only a few categories had pictures. Now Scarab, Delirium, Harvest, Blight, Ritual, Essence, Kingsmarch and Delve show theirs too.
- **Exact item names from poe.ninja.** Exchange items (scarabs, essences, oils, fossils, omens, tattoos and more) now use the names poe.ninja spells out, instead of names rebuilt from web addresses, so prices and tiers match those items more reliably.

## 1.0.1 - 2026-11-05

- **New category layout.** Currency; Fragments (Scarab, Other fragments with the splinters); League mechanics (Delirium, Harvest, Blight with the oils, Ritual with corpses and omens, Essence, Kingsmarch with tattoos and runegrafts, Delve with the fossils); Cards & gems; Rare items (My bases, Rares, Crafting bases, Special bases, Chancing bases, Vendor recipes, Jewels/flasks/tinctures, Highlight specific bases); then Uniques & endgame, Campaign and Miscellaneous. Each category shows the in-game picture of a fitting item.
- **Price tiers in divines.** On the Price tiers tab, switch "Prices in" to Divine and type thresholds like "at least 1 divine". They're converted with poe.ninja's current Divine Orb price every time the filter is written, and the page shows that price.
- **Preview the game's own drop sounds.** Settings → Game sound previews has a slot for each built-in sound (Game sound 1 to 16). Drop in your own recording once and every ▶ for that sound plays it, in the tier list, the look editor, the designer and the price check. Previews only: your filter keeps the real in-game sound.

## 1.0.0 - 2026-11-04

The first release on GitHub. From now on PoE Helper updates itself.

- **Automatic updates.** The app checks GitHub when it starts and every 4 hours, downloads new versions in the background, and offers "Restart to update". It also installs when you quit.
- **Version and patch notes in the app.** The version, its release date and when your copy last updated are at the bottom of the menu. Click them, or open Settings, to read these notes.
- **Price check (Alt+E).** Every mod with tick boxes and min/max, instant buyout listings by default, gems searched by level, quality and corruption, a popup you can drag and pin.
- **Loot filter tiers like FilterBlade.** Move, hide or switch off tiers, edit their looks, a Giga tier above Tier 1 for mirror-level currency, your own tiers, and "My bases" for the bases you collect.
- **Categories you can organise.** Rename them, add your own, move subcategories between them, with item pictures or your own icons.
- **Auto-tiering by poe.ninja prices.** A per-category table with Include and "worth at least", and hourly auto-update for the categories you choose.
- **Tier designer** with six themes; Tier 1 always stays white with the Divine tink. Drop in your own sounds.
- **Safe filter writing.** Unknown item names are corrected or left out so the game always loads your filter, and a synced filter the game saves under a new name is found again.
- **Net worth** from your stash tabs, tracked over time.
