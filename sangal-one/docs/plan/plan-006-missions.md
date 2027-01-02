# Plan 006: Missions

Status: **In progress**. The training mission is built. The other missions are a draft, nothing of them is built before Adrian has approved this plan.

Mission «Probetraining im Espenmoos» is the [pattern for all others](#mission-training). The other missions wait.

Requirements: [FR-071](../software-requirements-specification.md#fr-071) to [FR-082](../software-requirements-specification.md#fr-082) and [NFR-012](../software-requirements-specification.md#nfr-012). The phone is [FR-069](../software-requirements-specification.md#fr-069), the training at Espenmoos [FR-070](../software-requirements-specification.md#fr-070), the OpenAir [FR-083](../software-requirements-specification.md#fr-083) in [plan-004](plan-004-events.md).

## Goal

Somebody in the city needs help and calls. The player gets a reason to visit places, meets the known figures and sees new things on the way. Deliveries ([FR-020](../software-requirements-specification.md#fr-020)) stay postponed.

## How a mission works

```mermaid
flowchart LR
	Call["Job arrives<br/>on the phone"] --> Accept["Accept"] --> Step["Step with hint<br/>and signpost"]
	Step -->|"done, saved"| More{"More steps?"}
	More -->|"yes"| Step
	More -->|"no"| End["Completion"] --> Unlock["Next missions<br/>arrive"]
```

| Part | Rule |
|---|---|
| Arrival | The phone rings and the app «Aufträge» shows the job with a badge. Only one mission runs at a time, the others wait |
| Step | One short sentence on the screen. The signpost is a light column with a ring on the ground, plus an arrow with the distance. Both maps show the place |
| Mistake | Costs nothing. The step starts again |
| Stop | In the app, at any time and without cost. The mission waits there and goes on at the last step |
| Progress | Saved after every step under the `id` of mission and step, not under a number, so that a changed mission does not break old progress. An unknown step starts the mission again |
| Finished | The app shows it with a tick, it can be played again |

## Missions as content

Missions are in `src/content/2027/missions.json`, checked by `src/content/schemas/missions.ts`. The list `jobs` in `phone.json` is empty today and is removed: the app gets its jobs from the missions.

| Step | The player has to | Done when |
|---|---|---|
| `goTo` | go or drive to a place, also into a room | they are within `radius` metres |
| `talk` | listen to one or more figures | the last line is over or skipped |
| `dialogue` | choose answers | every round got an answer with `goesOn`, other answers repeat the question |
| `find` | find things or clues, in any order | all `items` are found |
| `handOver` | give something to a figure | the button is pressed next to the figure |
| `miniGame` | play a short game | `goal` is reached |
| `photo` | take a photo with the phone | `subject` fills `pictureShare` of the picture height, is not hidden, and the event `during` is running |
| `swim` | swim | `seconds` in the water are reached, breaks are allowed |
| `switchEra` | change the era | the game runs in `era` |

A new mission made of these steps needs no program code. A new kind of step or a new `game` does.

### Schema

Proposal. Every object is strict, an unknown field stops the build.

```ts
import { z } from 'zod';
import { text } from './basics';

const id = z.string().regex(/^[a-z][a-zA-Z0-9]*$/);
const count = z.number().int().positive();
const era = z.enum(['2027', '1910']);
const line = z.strictObject({ speaker: id, text });
const answer = z.strictObject({ say: text, reply: text, goesOn: z.boolean() });
const round = z.strictObject({ question: text, answers: z.array(answer).min(2).max(3) });
const place = z.strictObject({ name: text, x: z.number(), z: z.number(), era, room: id.optional() });

/** `place` is where the signpost points, `hint` is the sentence on the screen. */
const base = z.strictObject({ id, hint: text, place: id });

const step = z.discriminatedUnion('type', [
  base.extend({ type: z.literal('goTo'), radius: z.number().positive() }),
  base.extend({ type: z.literal('talk'), figure: id, lines: z.array(line).min(1) }),
  base.extend({ type: z.literal('dialogue'), figure: id, rounds: z.array(round).min(1).max(5) }),
  base.extend({ type: z.literal('find'), items: z.array(z.strictObject({ name: text, place: id, text })).min(1) }),
  base.extend({ type: z.literal('handOver'), item: text, figure: id, thanks: line }),
  base.extend({ type: z.literal('miniGame'), game: z.enum(['beamer', 'pigletRace', 'passes', 'goals']), goal: count }),
  base.extend({ type: z.literal('photo'), subject: id, during: id, pictureShare: z.number().min(0.02).max(1) }),
  base.extend({ type: z.literal('swim'), seconds: count }),
  base.extend({ type: z.literal('switchEra'), era }),
]);

const mission = z.strictObject({
  id,
  title: text,
  from: id,
  call: text,
  after: z.array(id),
  steps: z.array(step).min(1),
  completion: text,
});

export const missions = z.strictObject({ places: z.record(id, place), missions: z.array(mission) });
```

A unit test also checks what the schema cannot express: every place and figure exists, ids are unique, `after` has no circle, and every round has an answer that goes on. `player` is a valid speaker.

### Example: mission 1

`x` and `z` in a `room` count from its door. The example passes the schema above.

```json
{
  "places": {
    "university": { "name": "Universität", "x": -163.4, "z": -774.8, "era": "2027" },
    "lectureHall": { "name": "Hörsaal", "x": 0, "z": 0, "era": "2027", "room": "lectureHall" }
  },
  "missions": [
    {
      "id": "managementSeminar",
      "title": "Management-Seminar an der HSG",
      "from": "seminarOffice",
      "call": "Grüezi! S Seminar fangt grad aa, de Beamer lauft nöd und en Sales Guy lot niemert dure. Chönd Sie cho?",
      "after": [],
      "steps": [
        { "id": "drive", "type": "goTo", "hint": "Fahr zu de Universität", "place": "university", "radius": 12 },
        { "id": "enter", "type": "goTo", "hint": "Gang in Hörsaal", "place": "lectureHall", "radius": 3 },
        {
          "id": "salesGuy",
          "type": "dialogue",
          "hint": "Wimml de Sales Guy ab. Unterschriib nüt!",
          "place": "lectureHall",
          "figure": "sales",
          "rounds": [
            {
              "question": "Nur e chliini Unterschrift, denn hesch Beamer as a Service!",
              "answers": [
                { "say": "Nei merci. I unterschriibe nüt.", "reply": "Okay, okay. I spür do no Potenzial!", "goesOn": true },
                { "say": "Schick mer s per Mail.", "reply": "Scho dusse! Und, hesch es scho gläse?", "goesOn": false },
                { "say": "Wo muess i unterschriibe?", "reply": "Do, do und do! … Oh. De Stift goht nöd.", "goesOn": false }
              ]
            },
            {
              "question": "Nur hüt: drü Beamer zum Priis vo vier!",
              "answers": [
                { "say": "Denn zahl i jo meh. Nei!", "reply": "Du bisch guet im Rechne. Schad.", "goesOn": true },
                { "say": "I muess no drüber schlofe.", "reply": "Perfekt, i warte do. Di ganz Nacht!", "goesOn": false }
              ]
            },
            {
              "question": "Was bruuchts, dass mir hüt no closed?",
              "answers": [
                { "say": "En Kafi. Für di. Dusse.", "reply": "Triple Shot? I bi scho weg!", "goesOn": true },
                { "say": "I frog d Wurst-Trudi.", "reply": "Die mit em Senf?! Sorry, nögschte Call!", "goesOn": true },
                { "say": "E besseri Offerte.", "reply": "Mega! I ha no 48 Slides!", "goesOn": false }
              ]
            }
          ]
        },
        { "id": "beamer", "type": "miniGame", "hint": "Flick de Beamer", "place": "lectureHall", "game": "beamer", "goal": 3 },
        {
          "id": "start",
          "type": "talk",
          "hint": "Lueg s Seminar aa",
          "place": "lectureHall",
          "figure": "lecturer",
          "lines": [
            { "speaker": "lecturer", "text": "Welcome to the management seminar!" },
            { "speaker": "jakob", "text": "Ich chönt täglich Millione verdiene i dem Büsney!" }
          ]
        }
      ],
      "completion": "De Beamer lauft, unterschribe isch nüt. Guet gmacht!"
    }
  ]
}
```

## <a id="mission-training"></a>Built: Probetraining im Espenmoos

| Part | File |
|---|---|
| Title, sentences, places, number of goals | `src/content/2027/missions.json`, `football.json` |
| State of the missions, steps `goTo` and `miniGame` | `src/domain/missions/mission-log.ts` |
| Question at the pitch, fixed view to aim and shoot | `src/domain/football/`, `src/app/football/{training-feature,shooting-round}.ts`, `src/ui/football/shooting-screen.ts` |
| App «Aufträge», sign at the top | `src/ui/phone/jobs-view.ts`, `src/ui/missions/` |
| Light column | `src/world/missions/signpost.ts` |
| Progress after a reload | `src/app/missions/mission-memory.ts`, in the storage of the browser |

Only these two kinds of steps exist. The schema below is the proposal for the others. Differences: a game has `goal` and the text `score`, and a place has `direct`, the spot for «Direkt hin».

| Requirement | Test | Result |
|---|---|---|
| FR-070 1 to 3, 6 to 10 | `tools/test.sh football`, also upright | Passed on PC and emulated phone |
| FR-070 2, 4 to 6 | `tests/unit/football.test.ts`, 1000 shots | Passed, 50 to 75 % of the shots are goals, the corners are the best |
| FR-082 1 to 8 | `tools/test.sh missions` | Passed on PC and emulated phone |
| FR-082 5, 9 | `tests/unit/missions.test.ts` with an invented mission | Passed |

Open: «Mitspielen?» and the last sentence of Barnetta have no voice yet, nobody has tried it on a real phone.

## Mission 1: Management-Seminar an der HSG

| # | Step | What happens |
|---:|---|---|
| 1 | Call | The seminar office calls: the beamer does not work and a sales guy lets nobody through |
| 2 | Drive | Signpost to the university, on foot, by car, scooter or bus |
| 3 | Lecture hall | New walkable room behind a door of the main building |
| 4 | Sales guy | He stands in the way with a contract. Three rounds, answers as in the example. The player never signs: the pen is always empty. After the third clear answer he runs off to his next call |
| 5 | Beamer | Short game, about one minute, see below |
| 6 | Seminar | The screen lights up, the lecturer starts, the students applaud. The next missions arrive |

**Repair the beamer** (`beamer`, goal 3). No time limit, a wrong choice only shows «No signal» and a shrug from the front row.

| Part | Mouse | Touch | Keyboard |
|---|---|---|---|
| Find the right cable among four | click | tap | 1 to 4 |
| Plug it in, the shape shows the socket | drag, or click cable and socket | drag, or tap both | arrows, Enter |
| Choose the source in the menu of the beamer | click | tap | arrows, Enter |

The order of cables and the right source change with every game.

**Figures in the hall**

| Figure | Rule |
|---|---|
| Lecturer at the lectern | Parody of Magdalena Martullo-Blocher, marked in the info menu as in [FR-058](../software-requirements-specification.md#fr-058). Only the sentences listed in the [sources](../assets/sources/QUELLEN.md), or clearly harmless ones such as a greeting. No politics, neutral voice, no imitation. «What do you do when the beamer breaks down?» already fits the mission |
| Sales guy | Invented, the one from the phone |
| Jakob | Invented, only a first name, no resemblance to a real person. He boasts about watches, yachts and his «Büsney», nothing else about his business |
| Three rich students from Germany | Invented and exaggerated, without real models: Maximilian-Konstantin, Friederike and Cornelius. They speak High German. The joke is their luxury, not their origin: «Ich hab nur kurz den Zweitwagen geholt. Den dritten.» |

The figures stand on the terrace today. While the mission runs they are in the hall and not outside, afterwards they return.

The hall is loaded when the player enters and removed when they leave ([NFR-011](../software-requirements-specification.md#nfr-011)). It stays open after the mission. Photos of a real hall are only looked at, the room is a free design.

## Follow-up missions

| Mission | Arrives after | Story and steps | Needs | Size |
|---|---|---|---|---|
| **Bsuech bim Pipo** [FR-075](../software-requirements-specification.md#fr-075) | Mission 1 | Pipo at Marktplatz has lost his binoculars. `talk`, `find` at the station, `handOver` | Nothing new | S |
| **Uf a s OpenAir** [FR-076](../software-requirements-specification.md#fr-076) | Pipo | A tent neighbour misses a rubber boot, a sleeping bag and a peg. `goTo`, `find`, `handOver` | OpenAir of plan-004 | S |
| **Uf a d Olma** [FR-107](../software-requirements-specification.md#proposed-fr-107) | Mission 1 | A friend calls, the OLMA starts, meet at the entrance, taste and eat. `talk`, `goTo`, new step to switch the event | OLMA of plan-004 | M |
| **Söilirenne** [FR-077](../software-requirements-specification.md#fr-077) | Mission 1 | Choose a piglet and cheer it to the finish by tapping in rhythm. `talk`, `miniGame` | OLMA of plan-004, game `pigletRace` | M |
| **Bade i de Drei Weiere** [FR-078](../software-requirements-specification.md#fr-078) | Pipo | Jump in from the jetty, swim a round, chat on the shore. `goTo`, `swim`, `talk` | Swimming, Drei Weieren (FR-051) | M |
| **D Rega landet** [FR-080](../software-requirements-specification.md#fr-080) | Pipo | Pipo waits on the roof. `goTo`, `talk`, `photo`, `talk` | Hospital with a way to the roof (FR-043), Rega (FR-047), camera ([FR-079](../software-requirements-specification.md#fr-079)) | M |
| **Ziitreis 1910** [FR-081](../software-requirements-specification.md#fr-081) | Mission 1 | See below | 1910 with switching (plan-002, stages 2 to 4) | L |
| **Probetraining im Espenmoos** [FR-082](../software-requirements-specification.md#fr-082) | Pipo | Barnetta passes, Zellweger is in goal. `goTo`, `miniGame` passes (5), `miniGame` goals (3), `talk` | Figures and ground of [FR-070](../software-requirements-specification.md#fr-070), games `passes` and `goals` | M |

Size: **S** content only, **M** one new function or game, **L** several new parts.

A mission only arrives when everything it needs is in the game. Until then it is missing in `missions.json`.

- **Camera:** an app of the phone. It shows the view of the player with a frame and a shutter button. The last 12 photos stay on the device and can be deleted. The start of the landing makes the phone vibrate, so nobody misses it. If the photo fails, the Rega comes again after a minute.
- **Roof:** the lift in the entrance hall leads to a viewing place at the edge. The landing place itself stays closed.
- **Espenmoos:** fixed view, aim with mouse, arrow keys or finger, one press shoots. Zellweger and Barnetta are friendly parodies, marked in the info menu, with a plain face and a neutral voice. Their lines are harmless and only about football. They are built with [FR-070](../software-requirements-specification.md#fr-070).

### Ziitreis 1910

| # | Era | Step | Place |
|---:|---|---|---|
| 1 | 2027 | The Textilmuseum calls: an embroidery is missing in its case, only a note from 1910 lies there | Textilmuseum |
| 2 | – | `switchEra`: the thread is drawn across the screen | same place |
| 3 | 1910 | `find` three clues: a page of a pattern book, a receipt, a thread in a rare colour | Museum, embroidery exchange, Marktplatz |
| 4 | 1910 | `find` the embroidery. It was never stolen, only lent as a pattern and forgotten | Embroidery workshop (FR-019) |
| 5 | – | `switchEra` back at the workshop. In 2027 another house or shop stands there | same place |
| 6 | 2027 | `handOver` to the museum. The case is full again | Textilmuseum |

Progress and found things are kept when the era changes. If the player switches the era too early, the signpost leads to the switch. Story, curator and embroidery are invented, the game says so. These facts appear as short notes on the way:

| # | Fact | Source |
|---:|---|---|
| 1 | Around 1910, embroidery was the largest export branch of Switzerland, with 18 % of all exports | [Historical Dictionary of Switzerland](https://hls-dhs-dss.ch/de/articles/013963/2012-03-23/) |
| 2 | In 1890 there were around 18,000 embroidery machines in eastern Switzerland, most of them in the workrooms of people who worked at home | same |
| 3 | The Schiffli embroidery machine, invented by Isaak Gröbli in 1863, did eight to ten times as much as the machines before | same |
| 4 | The museum opened on 2 November 1886 as «Industrie- und Gewerbemuseum» and was called «Palazzo Rosso» because of its red facade. It has the name Textilmuseum since 1982 | [History of the museum](https://www.textilmuseum.ch/wp-content/uploads/2013/04/Geschichte_TM.pdf) |
| 5 | In 1904 Leopold Iklé gave the museum around 1,500 textiles, from late antiquity to lace from all over Europe | same |

For the building of 1910: the middle part got another floor only in 1956, and the sign shows the old name (same source).

## Sample first

The app «Aufträge» with one mission and its signpost. Each follow-up mission with new places or figures starts with one of them. Adrian confirms the look in the preview ([rule](README.md#sample-first)).

## Order and packages

```mermaid
flowchart LR
	A["Approval"] --> S1["1 Mission system"] --> S2["2 Mission 1"] --> S3["3 Pipo"]
	S3 --> E["4A Espenmoos"]
	S3 --> W["4B Swimming"]
	S3 --> R["4C Camera and Rega"]
	S3 --> V["4D OpenAir, Söilirenne"]
	S3 --> Z["4E Ziitreis 1910"]
```

Stage 1 and 2 come first and go live together. The packages of stage 4 are independent, each starts when the place or event it needs is ready.

| Spec | Package | Size | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|---|
| [FR-071](../software-requirements-specification.md#fr-071), [FR-072](../software-requirements-specification.md#fr-072), [NFR-012](../software-requirements-specification.md#nfr-012) | **1** Rules in `domain/missions/`, content and schema, app «Aufträge» in `ui/phone/`, hint in `ui/missions/`, signpost in `world/missions/`, connected in `app/missions/` | L | Opus: everything else builds on it | Test cases after a pattern | Planned |
| [FR-073](../software-requirements-specification.md#fr-073) | **2A** Lecture hall: moved to [plan-007](plan-007-hsg-audimax.md), the real Audimax | M | Opus: first new room | – | Planned |
| [FR-074](../software-requirements-specification.md#fr-074) | **2B** Moved to [plan-007](plan-007-hsg-audimax.md). Dialogue and beamer game: `domain/mini-games/`, `ui/mini-games/`, lines and voices | M | Opus | – | Planned |
| [FR-075](../software-requirements-specification.md#fr-075) | **3** Pipo, content only: proves [NFR-012](../software-requirements-specification.md#nfr-012) | S | Sonnet | First JSON | Planned |
| [FR-082](../software-requirements-specification.md#fr-082) | **4A** Passes and goals | M | Opus: ball, aiming | First JSON | Planned |
| [FR-078](../software-requirements-specification.md#fr-078) | **4B** Swimming | M | Opus: movement, water | First JSON | Planned |
| [FR-093](../software-requirements-specification.md#proposed-fr-093) | **4B** Rules for all waters, built together with FR-078 after the conversion of [plan-005](plan-005-code-structure.md): depth per water in `src/content/`, wading and swimming in `src/domain/`, sound, vehicles stop at the shore. Confirmed by Adrian on 2 January 2027 | M | Opus: movement, water | – | Planned |
| [FR-079](../software-requirements-specification.md#fr-079), [FR-080](../software-requirements-specification.md#fr-080) | **4C** Camera and Rega photo | M | Opus: is the helicopter in the picture | First JSON | Planned |
| [FR-090](../software-requirements-specification.md#proposed-fr-090) | **4F** Rega flight with Pipo, after the conversion of [plan-005](plan-005-code-structure.md). First a test: take off and fly over the city with a simple model and measure the frame rate. Then landing rules, hospital pad, phone contact, mission. Needs FR-047, the pad of FR-043, stage 1 for the mission, which comes last | L, about 1 to 2 days (estimate) | Opus: flying, loading, performance | Lines of Pipo | Planned |
| [FR-076](../software-requirements-specification.md#fr-076), [FR-077](../software-requirements-specification.md#fr-077) | **4D** OpenAir and piglet race, with plan-004 | M | Sonnet, Opus for the race | First JSON | Planned |
| [FR-081](../software-requirements-specification.md#fr-081) | **4E** Ziitreis, with plan-002 | L | Opus: two eras | First JSON | Planned |

Glimmer already wrote a first JSON for all seven follow-ups as a trial. All passed the schema, so the kinds of steps are enough. The texts have to be written again ([findings](../glimmer-findings.md)).

**From the draft of the deliveries** (branch `delivery-missions-draft`) come the light column with a ring of St. Gallen lace, the direction along the walkable way instead of through houses, the cancel without cost, and the rule that a shop door or car that is nearer comes first. Time limit, pay and its eleven deliveries wait for [FR-020](../software-requirements-specification.md#fr-020). Its code is not reused, it has global variables and texts in the program.

## Tests

Each mission has a browser test that plays it from the call to the end on PC and phone. It sets the player near each place to stay fast.

| Test | How | Result |
|---|---|---|
| FR-071 | Accept, stop, go on, finish, see what unlocks. Unit tests for order and `after` | Not tested yet |
| FR-072 | Reload after every step, put in old and broken progress, compare the signpost with both maps | Not tested yet |
| FR-073 | Enter and leave ten times, compare memory, walk against every wall | Not tested yet |
| FR-074 | All answers in all rounds, no way leads to a signature. Beamer with mouse, touch and keys, each with a wrong choice. Compare every sentence of the lecturer with the sources | Not tested yet |
| FR-075 | Play it, no new program code in the change | Not tested yet |
| FR-076 | Find the things in every order | Not tested yet |
| FR-077 | Win and lose a race | Not tested yet |
| FR-078 | Enter and leave the water everywhere along the shore of all three ponds | Not tested yet |
| FR-093 | All checks of the requirement on PC and phone | Not tested yet |
| FR-079 | Take, look at and delete photos, without storage too, memory on the phone | Not tested yet |
| FR-080 | Photo during the landing, too early, too far, behind a wall. Only the first counts | Not tested yet |
| FR-090 | All checks of the requirement, on PC and phone | Not tested yet |
| FR-081 | Switch the era at every step, reload in both eras | Not tested yet |
| FR-082 | Passes and goals with mouse and touch, miss on purpose | Not tested yet |
| NFR-012 | A test mission with every kind of step is only JSON. A wrong place, figure or field stops the build | Not tested yet |

**Done when** every test of a stage has a result and Adrian has played the missions in the preview.

## Open questions for Adrian

| # | Question | Proposal |
|---:|---|---|
| 1 | Do you approve stages 1 to 3? | Stage 4 is decided package by package |
| 2 | When does mission 1 arrive? | About two minutes after the first start, so there is time to look around |
| 3 | May the player jump on the map during a mission? | Yes, it is his own game. Only the last metres are on foot |
| 4 | Is there a reward? | Francs for the man with the «Stutz», and the next mission. No shop, no points |
| 5 | May the students from Germany speak High German? All other texts are dialect | Yes, otherwise the joke is lost |
| 6 | Are the dialect lines right? | Adrian reads the example above before the voices are made |
| 7 | Which mission comes after Pipo? | Probetraining im Espenmoos, because its ground and figures are being built now |
| 8 | Ziitreis waits for plan-002. Is a small 1910 enough, only museum, exchange, Marktplatz and one workshop? | Yes, that is the test area of plan-002 plus two places |
