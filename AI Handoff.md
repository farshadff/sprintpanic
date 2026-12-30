# Continue developing Sprint Panic!

I’m attaching the **Sprint Panic!** project export. Continue from the existing game and implement the changes I give you below. If I haven’t supplied any new changes yet, tell me you’ve loaded the project and ask what I want to change.

## Project and deliverable

- `src/game.js` contains the game loop, input, scoring, employee behavior, and cinematics. `src/office.js` contains the office layout, character models, and props. `src/effects.js` contains landing zones, the lash swoosh, impact stars, light beams, and the target arrow. `src/game-page.html` contains the HUD, controls, and styles.
- Use the existing JavaScript and Three.js code. Edit the source and rebuild with the instructions in `README.md`.
- Return the updated source and a rebuilt `play/Sprint Panic.html`. The HTML should open directly in Chrome and run offline with desktop and mobile controls. Keep the included sound effects embedded.
- Test the changes, especially hit detection, touch controls, and whether the sprint clock and movement correctly pause and resume around cinematics. Tell me what you changed and what you verified.

## Art direction

- Bright, toy-like 3D platformer diorama: the office sits on a floating island. BackHome navy, turquoise, and cream lead, with coral and saffron as accents.
- UI follows the BackHome design system: Vazirmatn only, sentence case, turquoise buttons with navy labels. `src/brand` holds the official logo files. Never redraw or recolor them.
- Role colors: Backend cobalt, Frontend turquoise, QA saffron, Design rose, CPO green. They appear on laptop lids, chairs, and name-tag dots.
- Each desk carries a small prop that hints at its owner's special move. Laptops stay low so faces remain visible.
- Every hazard shows a floor zone that fills up until impact. Lasting effects also get a timer under the health bar.
- Performance: static scenery is merged with `fuse()` and thrown props are cloned from templates. Keep new scenery inside those paths.

## Current game

It’s a stylized 3D office arcade game based on my office. I play **Farshad**, the CTO. I move with WASD or the arrow keys and click or press Space to swing the black lash, which cracks on every swing. On mobile I use a joystick and tap a coworker or the lash button. Lash inputs are instant, can be repeated without a cooldown, and use a generous reach and click area.

**There is no desk order.** The player can hit any adult teammate at any time, and Backend, Frontend, and QA tickets can be finished in any order or in parallel. All three are needed to ship the sprint. Teammates in the same role share tickets. Design is an optional health and score bonus, and Aidin’s Product ticket is an optional 3 extra seconds. Hits on an adult still land and can earn combo points after their tickets are complete. A combo starts on the second rapid hit on the same person, with a 1.1-second window and a cap of 80 bonus points per hit. The three base sprint clocks are 26, 28, and 30 seconds. Completing the required tickets opens bonus time, where each lap of all three desks, in any order, earns extra points.

Farshad screams when hit and starts crying at **90 HP**. He stops crying when healed above 90. Hit reactions are cartoon slapstick. Adult lash targets can show a bruise and small red floor splashes that fade as they recover.

## Cast and specials

| Character | Role and behavior |
| --- | --- |
| **Farshad** | Playable CTO. |
| **Mahdi** | Friendly Frontend. Iron massage: he comes over, massages the CTO’s shoulders, and fits him with iron armor. The armor blocks ten hits, including individual cat swipes. It lasts until the tenth hit or the end of the shift. A status chip counts the remaining hits. |
| **Mahshid** | Frontend. Every fifth consecutive successful hit on her triggers Office Earthquake: a real recorded scream (`mahshid-scream.wav`) and a shock wave, then an earthquake (`earthquake.wav`) that rattles every desk, drops rubble, and tears cracks across the floor. Everyone is scared, the CTO is briefly slowed, and the cracks close after 5 seconds. Karaoke Break: climbs on the desk and sings while a disco ball drops, the lights dim, and everyone dances, the CTO included. For 10 seconds nobody throws, and a lash on the beat (the spotlight under the CTO pulses with it) earns 20 extra points. |
| **Naghme** | Junior Frontend and a 12-year-old coding-club guest. Immune to hits. Accept All Cookies: clicks “Accept all” on a giant cookie banner, and giant chocolate chip cookies roll through the office, bounce the desks, and bowl the CTO over (6 HP). Three tracking cookies with faces stay for up to 13 seconds and chase the CTO (5 HP per bump). Two lashes crumble one for 30 points, and its crumbs can be eaten for health. |
| **Soheil** | Backend who is always pointing. Randomly summons a towering fire demon (`src/specials.js`) that dims the office and strikes the CTO for 14 HP. Night of the Bats: a dark swarm circles the office and flies at the screen (8 HP). Fourteen bats stay on the screen for 9 seconds with only a pool of light around the CTO. Each lash scares two away, and clearing them all earns 50 points. Silent film turns the screen black and white with grain and scratches, and silences all game audio for nine seconds of play. |
| **Ali** | Bald Backend trader. Fake Money Machine: melts gold bars and home-printed dollars in one pot, climbs a stack of gold, and pours it over the CTO (8 HP). The CTO is solid gold for 7 seconds: half speed, but throws bounce off for 5 points each. Bills rain down for 9 seconds. Green ones are worth 40 points, and about a third are pink fakes that cost 20. Cash cannon: Ali fires eight bills from a party money gun at the CTO. Each bill deals 1 HP or uses one armor block. |
| **Naser** | Bald CPO in green, immune to the lash. Sometimes turns red, shouts “Hiiiiiishhhh!”, and bonks a random adult coworker with an oversized banana, favoring Design. The hit splashes yellow banana pulp across the screen for about two seconds. |
| **Mahsa** | QA. Two moves. Failed QA runs three checks, then slams a giant rubber stamp on the CTO (6 HP), who stays paper-thin for 6 seconds while throws fly past. Express Delivery drops a flying truck on the CTO (10 HP), launches them across the office, and leaves seven parcels to open for points, health, or a surprise bug. |
| **Neli** | Designer. Claw Rush summons a giant yellow-brown tabby that pounces and claws the CTO ten times in quick succession (1 HP per swipe), then leaves the CTO dazed for 3 seconds. |
| **Mohadese** | Designer. Drag and Drop: a giant design cursor selects the CTO, drops the CTO across the office, and scales them to 50% size and 50% movement speed for 7 seconds (shorter reach, easier dodging). |
| **Aidin** | Product manager (she/her) who used to run a café, at her own desk beside Naser. Her optional ticket cuts scope: finishing it adds 3 seconds to the sprint clock and 40 points. Boyfriend Airlines: she calls her boyfriend, whose propeller plane tows a “Be nice to Aidin!” banner and crashes into the CTO (12 HP). Pizza Delivery: she tosses a pizza bigger and bigger, then drops it on the CTO’s head (5 HP). It stays on as a hat for 11 seconds, and eight slices on the floor heal 4 HP each. About 80% of her ordinary throws are pizza slices. |

Signature moves use original freeze-and-zoom cinematics. The sprint clock, player controls, and other ongoing action pause while the move plays. All of them play at 70% speed, sounds included (`filmPace` in `src/game.js`). Several moves also affect the CTO for a few seconds (`setbacks` in `src/game.js`): slower steps (Ali’s Fake Money Machine, Aidin’s pizza, Naghme, karaoke, Mohadese), dazed and weaving (earthquake, truck, plane, banana, Neli’s cat), or half lash power (demon, bats, Failed QA). A status chip shows the time left. Ordinary hazards include tomatoes, shoes, paper balls, smelly socks, donuts, keyboards, hot tea, banana peels, sonic screams, and temporary armor. Use the existing setup unless I ask to change it. About 5% of throws are furniture (printer, monitor, laptop, or chair): slower, with a bigger orange ring, for 15 to 20 HP.

In Wi-Fi play, every signature move and extra ability starts with a zoom on its caster (`introduce` in `src/game.js`). Player specials go through one shared queue (`playerSpecial` and `playQueuedSpecials`), and lashes never reset a player’s cooldown. Each ability has a fixed number (`abilitiesOf`), there is no aiming, and attacks follow the CTO until they land.

## My next changes

[Replace this line with the changes you want the next AI to make.]
