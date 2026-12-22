# Petit Poto

[Play now](https://petitgoal.lndev.me/) · [Guide en français](README.md) · [Project home](../../README.md)

**Petit Poto** is a browser game inspired by street football across Cameroon. Play against the AI or take on another player. Each side fields three outfield players. When you play with large goals, each side also has a goalkeeper.

Developed by [LN](https://lndev.me/) · Version 0.9.0 · 19 December 2026 · Proprietary prototype

![Petit Poto](../../src/logo.webp)

[Start a match](#start-a-match) · [Controls](#controls) · [Match rules](#match-rules) · [Goalkeepers](#goalkeepers) · [Run locally](#run-locally) · [Project notes](#project-notes)

## Start a match

Select **Play** to start **La Santé** with goalkeepers. For small goals and no keepers, use the arrows to select **Petit Poto**, then press **Play**. Both [match formats](#match-rules) support solo and two-player games.

Open **Teams and pitch** to see the [11 teams](../equipes.md), their nicknames and the [11 pitches](../stades.md). By default, Les Mboms du Bloc play Les Têtus du Carrefour at [Chez LN](../stades/chezln.md), the first pitch on the list. If you’ve saved a fixture, the game keeps your choices. Each time you load the game, the home screen has an equal chance of showing LN’s terrace or Mado’s yard. This leaves the pitch for your next match unchanged.

Pick **Beginner**, **Intermediate** or **Expert**. Difficulty changes the AI’s pace, accuracy and decisions. Your players keep the same abilities. The browser saves your choice when local storage is available.

### Play head-to-head

Select **Two players** next to **Play**.

- **Same Wi-Fi** opens by default when no controller is detected. Select **Create game** on one device. On the other, select **Join** or scan the QR code. Then each player picks a team. Invitations require internet access and a [configured matchmaking service](../reseau.md#hébergement).
- **Online** pairs you with a stranger. Select **Find an opponent** to warm up with your teammates on an open pitch, with no score or timer. Once you connect, pick your team.
- **On this device** lets two people play offline and opens automatically when a controller is detected. With one controller, P1 uses the keyboard and P2 uses the controller. With two controllers, each player gets one. Select **Choose teams and pitch**, adjust the match setup, then select **Start match**.

While searching, select **Play vs AI** (Enter, L2 or LT) to start a solo match right away. **Back** (Esc or the pause button) takes you to the **Online** tab. Both actions cancel the search. If the connection fails, select **Retry** (R, L3 or LS) to keep warming up while you search again.

See the [two-player guide](../reseau.md) for setup details. If you’re playing against the AI on LN’s site, you can play without an account or a multiplayer server.

### Win the Neighbourhood Cup

In the [Neighbourhood Cup](../coupe.md) (*Coupe des Quartiers*), choose your team for an eight-team solo tournament. The game draws seven opponents and seven different venues. Win the quarter-final, semi-final and final to lift the trophy. Your browser saves the bracket between matches and keeps your record. After winning the final, you can save a team photo with the cup.

### Practise moves and combos

**Training** takes you through [15 drills in Mado’s yard](../commandes.md#la-cour-de-mado), then switches to untimed **Free play**. Pause to pick any drill, practise the 11 club attacks or try the 11 keeper specials.

In **Gallery**, select a portrait and choose **Watch move** to see that player’s special. **Controls → Combos** shows both steps of each [combo](../combos.md) using the buttons for your device.

**Try a one-two.** Hold **C** and tap **J** to pass and run. Tap **J** again while the ball is travelling, before your teammate receives it. On a DualSense, hold **L1** and tap **✕**, then tap **✕** again. On Xbox, use **LB** and **A**, then **A** again. On a phone, hold **Pass** for 0.3 seconds, release it and tap **Pass** again as the ball travels.

## Controls

At a Green kick-off, the clock and opponents wait for your first move, pass or shot. The Greens attack to the right. A yellow circle marks the player you control. Your teammates make runs automatically.

Aim with the movement controls before passing or shooting. A white chevron marks the intended receiver. Use **Through** to play into their path or **Lob** to clear the first defender. Control follows the receiver. When the other side wins the ball, the game selects a defender. Use **Switch** to pick another one and point the stick to influence the choice.

| Action | Keyboard | PS5 DualSense | Xbox |
| --- | --- | --- | --- |
| Move or aim | Arrow keys, WASD or ZQSD | Left stick or D-pad | Left stick or D-pad |
| Pass or press | J | ✕ | A |
| Through ball | I | △ | Y |
| Lob pass | U | □ | X |
| Skill move | E + direction | Right stick | Right stick |
| Control the keeper in defence | P | R3 | Click right stick |
| Pass and run | Hold C and tap J | Hold L1 and tap ✕ | Hold LB and tap A |
| Team combo | O | L1 + R1 | LB + RB |
| Change view | V | R1 | RB |
| Time of day | N | Click touchpad | View |
| Shoot or tackle | K or Space | ○ | B |
| Special when in possession | Hold K or Space | Hold ○ | Hold B |
| Switch, dodge or drop the ball | L | L1 | LB |
| Sprint | Hold Shift | R2 | RT |
| Pause | Esc | Options | Menu |

To show your moves in a clip, turn on **Controls → Settings → Live inputs**. Your controller or keyboard appears at the bottom centre during a match. Buttons light up in yellow and both sticks follow your movements. The overlay moves aside during drills and penalties to keep instructions clear. Start recording with your device’s screen recorder.

### Connect a controller

Connect by USB or pair over Bluetooth. Click the game page and press a controller button. A connection notice appears at the bottom of the menu if your browser recognises the standard gamepad layout.

Use the stick or D-pad to move up or down between rows and left or right to adjust an option. Press **✕** or **A** to confirm, **○** or **B** to go back. A click or keypress may be needed to enable audio. If the standalone file doesn’t detect your controller, try [running locally](#run-locally) in Chrome.

The on-screen prompts and [Controls guide](../commandes.md) use the same SVG button icons. Select **PS5** to see the DualSense symbols even without a connected controller.

### Play on a phone

Open [Petit Poto](https://petitgoal.lndev.me/) in your browser. In portrait, the home screen suggests turning your phone sideways. In landscape, supported browsers show **Full screen** beside the icon. Tap the icon again to exit. You can also play in portrait or in a browser window.

Tap the hand icon to show or hide touch controls. In **Controls**, adjust the button size and choose which side the stick sits on. See the [phone guide](../telephone.md) for more detail.

### Settings

- **Language.** From the home screen or pause menu, open **Controls → Settings → Language**. Choose **Auto**, **Français** or **English**. Auto uses French when your browser’s primary language is French (including `fr`, `fr-CM` and `fr-FR`) and English otherwise. The browser remembers your selection. Team names, player names, special moves, voices and crowd lines keep their original wording.
- **Camera.** The first match starts in **Overhead** view. The camera button cycles through **Side**, **Angled** and back to **Overhead**. The game remembers your last choice. All views use the same anime art style.
- **Time of day.** Choose **Day**, **Afternoon** or **Night**. To [change the lighting](../eclairage.md) during play, click the DualSense touchpad or press **View** on Xbox. If your browser doesn’t detect that button, press **N** or tap the lighting icon. A light shower can last 15–29 seconds.
- **Sound.** Sound starts on. Your device remembers mute and volume settings. Crowd speech bubbles remain visible when muted. The crowd provides all spoken lines. See [crowd reactions and voice credits](../sons.md).

## Match rules

These are the default rules.

| Mode | Pitch | Goals | How the match ends |
| --- | --- | --- | --- |
| La Santé | 42 × 24 m | 5.80 × 2.60 m, with keepers | Three minutes of playing time. A draw goes to penalties. |
| Petit Poto | 36 × 20 m | 1.65 × 0.85 m, no keepers | First to three goals wins. Otherwise the score at three minutes stands, including a draw. |

On the home screen, select the mode and press Enter, Cross or A, or tap the gear. Use left and right to adjust values. **Apply** saves settings per mode on this device. **Reset** restores the defaults.

- Set the match length from 1:30 to 8:00 in 30-second steps. **Half-time** splits it into equal periods. The clock counts down each period. The teams switch ends at the break.
- Set **Goals to win** from 2 to 10. First to the target wins. Tap **Match length** to turn off the timer. At least one limit stays active.
- **Extra time** adds 30 seconds if tied. **Penalties** breaks a remaining tie. In Petit Poto, one player from each trio puts on gloves for a full-size shootout.
- In the [Neighbourhood Cup](../coupe.md), use the gear before the draw. Tied matches always go to penalties if needed.

### Your first kick-off

In **La Santé**, each side has three outfield players and a keeper. The default teams start with Yvan and Brice in goal. Keeper kits stand out from the outfield colours.

With LN on the ball, try any of these opening passes.

| Direction and key | Receiver |
| --- | --- |
| ↑ + J | Aïcha |
| ↓ + J | Nono |
| ← + J | Yvan, your keeper |

The other side starts with Loïc, Mélissa and Grâce outfield. In **Petit Poto**, Yvan and Brice play outfield in place of Nono and Grâce.

### Goalkeepers

**After a back pass**, you can move the keeper like any other player. To try it with Yvan, aim towards your own goal at kick-off and press **Pass** (← + **J**, left stick + **✕** on PS5 or left stick + **A** on Xbox). You can sprint as soon as Yvan receives the ball. If you keep holding the original direction, he avoids dribbling into his own net. Release the stick or direction key before deliberately moving backwards.

**After a catch**, aim at the teammate highlighted in mint green. **Pass** distributes the ball, **Shoot** clears it and holding **Shoot** activates Yvan’s *Flèche* if it’s ready. To dribble, put the ball down with **L**, **L1** on PS5, **LB** on Xbox or **Drop** on a phone. Yvan drops it automatically after three seconds. At a goal kick, the same button lets you dribble. The automatic restart takes four seconds.

**With the ball at your feet**, you can cross the halfway line, pass or shoot. As soon as Yvan passes, shoots or loses possession, he runs back to goal. The Reds can take advantage of the open net.

### Special moves, tackles and restarts

Each player has a signature move. Hold **Shoot** for 0.58 seconds, or 0.25 seconds for Zeca’s *Bico*. Teammates share a 12-second cooldown. See [all 44 specials and how to counter them](../specials.md).

Approach the ball carrier from the side to win the ball. They can shield it with their back. If you have the ball, tap **Switch** just before contact to jump or cut away. Tackles carry no cards or penalties.

When the ball goes out, the player taking the restart collects it if it’s within reach. Otherwise a ball attendant returns it. Press **Switch** to speed up the restart. For a two-handed throw-in, aim and tap **Pass** for a short throw or **Shoot** for a long one. At the goal line, the last touch determines whether play resumes with a corner or a goal kick. See the [rules and moves](../regles08.md).

### Penalty shootouts

A coin toss decides who kicks first in a shootout. Drag names to change the order. Each side gets three kicks from seven metres. The shootout ends as soon as one side has an unbeatable lead.

If the scores are still level, each side takes one kick per round until one side wins. In a regular match, a tie after ten kicks each stands as a draw. In the **Neighbourhood Cup**, the shootout continues until there’s a winner.

The [match report](../fin-match.md) shows the match score and shootout score separately and stays open until you choose what to do next. [Practise penalties](https://petitgoal.lndev.me/?penos=1) or check the [shooting and diving controls](../commandes.md#penalty).

## Run locally

Use Node.js 22.22.2 and npm. If your terminal reports a Node version mismatch, run `nvm use` from the project root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For development, add `?touche=face` to set up a throw-in in Petit Poto or `?atelier=1` to open the workshop. The [penalty shortcut](https://petitgoal.lndev.me/?penos=1) takes you straight to the draw sequence in La Santé.

### Build the site and standalone game

Run `npm run portable` to produce both versions.

- **Website** — Run `npm run preview` to serve `dist`. The HTML file in this folder needs a web server.
- **Standalone game** — Open `portable/Petit-Poto.html` in a modern browser with WebGL 2. The file includes the scenes, fonts and sounds. Once built, it runs offline without Node.js.

### Test your changes

Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to your browser executable. Recording comparison videos also requires FFmpeg with VP9 support.

- `npm test` runs the full suite, including a 180-match simulation.
- `PETIT_GOAL_SOAK=0 npm test` skips the three long simulation runs for a quicker check.

## Project notes

Most of the linked design and engineering notes are in French.

[Version 0.9 review](../revision-09.md) · [Brand kit](../../brand/README.md) · [15 milestones for 0.8.0](../revision-08.md) · [Before and after](../renders/README.md) · [Decisions](../decisions.md) · [Deployment and analytics](../publication.md)

| Document | What it covers |
| --- | --- |
| [Reference games and eight-point plan](../references.md) | Gameplay observations, differences, fixes and checks |
| [Footwork](../appuis.md), [celebrations](../celebrations.md) and [pitch](../terrain.md) | Running, foot contact, vegetation and mobile performance |
| [Project journal](../journal.md) | Original request, changes in direction, decisions, tools, costs and limitations |
| [Roadmap](../feuille-de-route.md) | Priorities, acceptance criteria, risks and next steps |
| [Architecture](../architecture.md) | File layout, production pipeline, camera and animation |
| [Nets](../filet.md) | How the mesh reacts to goals and shots hitting the post or crossbar |
| [Simulation](../simulation.md) | Physics, AI decisions, rules and tuning |
| [Controls](../commandes.md) | Controller, keyboard, touch, navigation and tests |
| [Characters](../personnages.md) and [portraits](../portraits.md) | Joints, hairstyles, Blender and cover artwork |
| [Neighbourhood](../quartier.md) | Building the square, adding spectators and exporting GLB files |
| [Voices](../voix.md) and [mixing](../mixage.md) | Recording, editing, effects, triggers and credits |
| [Testing](../recette.md) | Completed checks and tests still to run on physical devices |
| [Rights](../droits.md) | Redistribution terms, third-party components and voice sources |

Online matchmaking uses Upstash, and online matches go through the [real-time relay](../../relay/README.md) on Cloudflare. [Neon](../../neon/README.md) provides a Postgres foundation for profiles, online presence and leaderboards. It isn’t connected to the game yet.

### License

The [Source Viewing and Personal Use License](../../LICENSE) allows you to study, build and modify the game privately for personal, non-commercial use. Redistributing protected material or publishing it online requires prior written permission, subject to rights granted by GitHub, third-party licenses and applicable law. See the [third-party notices](../../public/licenses).
