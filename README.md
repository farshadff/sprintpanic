# Sprint Panic! project export

## Play

Open `play/Sprint Panic.html` directly in a browser with WebGL 2 to play solo offline.

### Play together on Wi-Fi

1. On the host computer, run `play/Play on Phone.cmd` on Windows or `python src/lan_server.py` from the project folder. The launcher uses Python 3.10 or newer. Keep its window open while playing.
2. Open the launcher’s `localhost` address on the host computer. Everyone else opens the Wi-Fi address printed by the launcher on their browser. Connect all devices to the same Wi-Fi network. If Windows Firewall prompts the host, allow access on private networks.
3. Each player picks one character, then the host selects **Start shift**. AI controls every open slot, including Farshad if nobody picks him. Open **Room** to claim an available character during a shift or choose **Watch** to hand your character back to AI. Closing the tab or disconnecting also hands the character back.
4. The host can click **End shift** in the top bar or the room panel to return everyone to the lobby. Players can keep or change their characters. The host clicks **Start shift** when everyone is ready for a fresh match.

Farshad moves with WASD, the arrow keys, or the touch joystick. Press Space or click or tap to lash. Coworkers play from their desks. Drops land at random spots around Farshad. There is no aiming: in Wi-Fi play, attacking specials lock onto the CTO and always hit. Use the on-screen buttons or these keys:

| Control | Ability | Cooldown |
| --- | --- | --- |
| Space or numpad 0 | Light drop | 0.3 seconds shared across both drop types and all employees |
| E or numpad . | Heavy drop, such as a monitor or chair | Same shared 0.3 seconds |
| 1 to 5 | The character’s numbered abilities, on the number row or the numpad | 10 seconds, shared by all of them |

Each employee has an independent special cooldown shared by all their abilities. A landed CTO hit locks an AI coworker’s specials for 4 seconds, restarting on every hit. It never touches a player’s cooldown. Cinematics pause the sprint and cooldown clocks for everyone. In Wi-Fi play, every special opens with a one-second zoom on its caster, showing their name and the ability. Each player can queue one special, either when it is ready or up to 2 seconds before. Pressing a different special swaps the choice without losing the place in line. A device that falls behind plays slightly faster until it catches up, and still shows every special. Tabs from an older version of the game must reload before they can join. Specials run in input order, with 1.2 seconds of live play after each cinematic, and each cooldown starts when its player casts.

When a player takes an employee seat, the shift becomes a competitive match. The CTO wins by shipping two sprints and surviving. Employees win by blocking two sprints or knocking out the CTO. Throws from different employee players that land within 1.9 seconds earn 3 extra damage. In either mode, Mahdi’s **Iron massage** fits the CTO with armor that blocks the next ten hits. In versus play it blocks drops only, never a special. Each swipe from Neli’s cat counts as one hit. The remaining blocks appear under the health bar. Soheil’s **Silent film** gives the game a black-and-white film look and silences the game audio for nine seconds of play.

Farshad uses **1** and **2** in solo and Wi-Fi play. His two abilities share a 12-second cooldown. In either mode, AI can use the abilities for characters it controls. In solo play, extra abilities mark floor zones the CTO can dodge. Each cast can hit the CTO once.

| Character | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Farshad | Second Wind | Priority Sweep |  |  |  |
| Mahdi | Iron massage | Desk Canopy | Umbrella Gust |  |  |
| Ali | Fake Money Machine | Cash cannon | Coin Scatter | Margin Call |  |
| Neli | Claw rush | Pixel Grid | Layer Lock |  |  |
| Mahsa | Failed QA | Express Delivery | Bug Report | Regression Test |  |
| Naser | Big Banana Bonk | Agenda Slam | Meeting Invite |  |  |
| Soheil | Inferno Summon | Night of the Bats | Silent film | Ember Trail | Ash Cloud |
| Mahshid | Office Earthquake | Karaoke Break | Mic Drop | Feedback Loop |  |
| Naghme | Accept All Cookies | Crumb Mine | Pop-Up Storm |  |  |
| Mohadese | Drag and Drop | Snap Lines | Delete Layer |  |  |
| Aidin | Boyfriend Airlines | Pizza Delivery | Double Espresso | Rush Order |  |

## Edit and rebuild

The `src` directory contains the editable game, the exact sound files, font, and BackHome logo files used in the build, and the required Three.js files. The office is drawn procedurally, so the game does not need a copy of the reference photograph.

From the extracted project folder, run the following with Python 3 and Node.js/npm installed. The first build may use the internet to obtain the pinned esbuild version. The generated HTML runs offline.

```sh
python src/build.py
```

If you already have an esbuild 0.25.11 executable, use `python src/build.py --esbuild /path/to/esbuild` to build without downloading anything. The command replaces `play/Sprint Panic.html` with the rebuilt game.

Give another AI the extracted project or this ZIP and the text in `AI Handoff.md`. Replace its final placeholder with the changes you want.

## Sound sources

`lash-crack.wav` is trimmed from `universfield-whip-snap-242215.mp3`, supplied by the project owner. `mahshid-scream.wav` is a lengthened edit of [Female Scream 1](https://opengameart.org/node/147410) by the voice artist AuraVoice, released under CC0 (no credit required). `earthquake.wav`, `demon-roar.wav`, `naser-hiish.wav`, `money-crash.wav`, and `truck-delivery.wav` are synthesized for this game.
