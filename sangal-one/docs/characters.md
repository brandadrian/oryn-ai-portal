# SANGAL ONE Characters

Status: **Draft**. Profiles confirmed by Adrian on 2 January 2027.

This document is an appendix to the [requirements](software-requirements-specification.md#characters) and binding like them. It says **who a figure is and how it looks, sounds and behaves**. **What happens in the game** stays in the requirement (FR) that the profile links to. Every fact is written in one place only.

Lines are quoted in the original dialect, everything else is English.

Marks used:

- **Planned:** confirmed by Adrian, but the game does not do it yet. The change is listed under [Character changes](software-requirements-specification.md#proposed-characters).
- **Open:** something Adrian still has to deliver or decide.

Heights are measured to the top of the head. The standard figure of the game is about 1.75 m tall.

## Rules for real persons

The repository and the game address are public. These rules apply to every figure and win over any profile.

| Figure | Rule |
|---|---|
| Saba, Ueli | Stylised only. No private details, no photos, no real name beyond the first name. |
| Pipo | Freely designed, own voice. |
| Wurst-Trudi | Invented. Only her storytelling style is a homage to the classic Swiss fairy-tale tellers on radio and record. No surname of a model. |
| Jakob | Invented, first name only, no surname. No allusion to debts or other people's money, no derogatory description. |
| Friendly parodies: the lecturer (Magdalena Martullo-Blocher), the sales guy (a finance influencer), Beat Breu, Tranquillo Barnetta, Marc Zellweger | Marked «Parodie» in the info menu, and on a sign above the head where the figure stands still. Plain face of the figure kit, no portrait. A generated voice that is recognisably not their own, no voice clone, no clips. Only documented or harmless invented sentences, listed with their source in [QUELLEN.md](assets/sources/QUELLEN.md). Nothing private, no politics, no trait described in a way that makes fun of the person. |
| Everybody else | Invented. |

A new figure is added with the [guide for new characters](guides/adding-a-character.md).

## Cast per year

Each year is its own module ([ADR 0020](adr/0020-one-module-per-year.md), [NFR-013](software-requirements-specification.md#nfr-013)). A figure exists only in the year it is listed in.

### 2027

| Figure | Role | Where | Requirements |
|---|---|---|---|
| [Saba](#saba) | Player character | Everywhere | FR-049, FR-013 |
| [Ueli](#ueli) | Player character | Everywhere | FR-049 |
| [Pipo](#pipo) | Rega spotter, phone contact | Marktplatz, station, Kantonsspital | FR-052, FR-069, FR-075, FR-080, FR-137 |
| [Wurst-Trudi](#wurst-trudi) | Bratwurst seller, phone contact | Stands at station and Marktplatz | FR-068, FR-069 |
| [Walti](#walti) | Regular at the sausage stand | Marktplatz | FR-102 |
| [Köbi](#koebi) | Street musician | Bärenplatz | FR-113 |
| [Mirko](#mirko) | Street musician | Marktplatz, Vadian | FR-123 |
| [The Döner man](#doener-man) | Serves at the Haus des Döners | Spisergasse 41 | FR-133 |
| [The man with the «Stutz»](#the-man-with-the-stutz) | Passer-by | City centre | FR-053 |
| [The man with the dog](#the-man-with-the-dog) | Homeless man, planned | Station, Marktplatz | FR-084 |
| [Sales guy](#sales-guy) | Parody, phone contact | University terrace | FR-058, FR-069, FR-074 |
| [Jakob](#jakob) | Boaster | University terrace | FR-058, FR-074 |
| [Lecturer](#lecturer) | Parody | University, lectern | FR-058, FR-074 |
| [Business students](#business-students) | Background figures | University terrace | FR-058 |
| [Students from Germany](#students-from-germany) | Background figures, planned | Lecture hall | FR-074 |
| [Beat Breu](#beat-breu) | Parody, phone contact | On his bike in the city | FR-069 |
| [Tranquillo Barnetta](#tranquillo-barnetta) | Parody | Espenmoos | FR-070, FR-082 |
| [Marc Zellweger](#marc-zellweger) | Parody | Espenmoos | FR-070, FR-082 |

Pedestrians, drivers, fans and other crowds are not characters. They follow FR-017, FR-024 and FR-062.

### 1910

No characters yet. They come with [plan-002](plan/plan-002-st-gallen-1910.md).

---

## Saba

**Role:** One of the two player characters, chosen at the start or in the settings. The only figure who may punch.

**Looks**
- About 1.75 m, as tall as the standard figure, but much wider: broad shoulders, big belly, thick arms and legs.
- Grey curly hair all round the head, lighter at the temples. Dark eyebrows, brown eyes, a shadow of stubble.
- Wide, slightly crooked mouth with a toothpick in the left corner.
- Dark red shirt (`#7d2430`) with a cream collar and cuffs (`#e9dfd2`) and a darker button strip. Dark blue trousers (`#2f3b52`), black belt with a brass buckle.
- White trainers with a dark red stripe. Silver watch with a dark face on the right wrist.
- **Recognised by:** grey curls, toothpick, belly.

**Nature and behaviour**
- Taciturn and easy-going. Grumpy, but likeable, never mean.
- Grumbles now and then by himself, and on request.
- Does not react to other figures. Others react to Saba.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| Every 35 to 75 seconds, or key P on a PC | Grumbles once. Not faster than once per second. |
| Punch button or key, on foot only | Punches the pedestrian in front. The pedestrian staggers, calls out and runs away. No blood, nobody is hurt. |

**Voice and way of speaking**
- No words. Only a grumble, written «Prcc».
- **Planned:** a deep, throaty grumble with a closed mouth, the lips flutter slightly at the end. Half a second to one second long, in several variants (short, long, annoyed), never the same one twice in a row. Today it is a short synthesised sound.
- **Open:** Adrian sends a recording of his own grumble as a model. It goes into the public repository only with his permission.

**Typical lines:** «Prcc …», «Prrrcc.», «Prc, prc …», «Hmpf. Prcc!»

Lines of the pedestrians he punches: «Aua! Spinnsch?!», «Hey! Wa söll da?!», «Uiii, i gang jo scho!», «Hilfe, en Boxer!», «Aua, mini Nase!», «Sapperlott, da hett gsesse!», «Also hallo?!»

**Places:** wherever the player goes.

**Phone and missions:** plays all missions as the player.

**Relations and running gags:** the grumble. Saba and Ueli never appear together.

**Never:** speaks whole sentences, hurts anybody, punches from a vehicle.

**Requirements:** [FR-049](software-requirements-specification.md#fr-049), [FR-013](software-requirements-specification.md#fr-013). Built in `src/app/parts/people/characters.ts` and `src/world/people/`.

---

## Ueli

**Role:** The other player character: a typical Swiss man.

**Looks**
- Tall and slim, about 1.88 m.
- Short dark hair with a high forehead, a dense dark moustache, blue-grey eyes.
- Round gold-rimmed glasses.
- Blue shirt with fine stripes and small white edelweiss flowers (`#3f6fa8`), light blue collar and cuffs, breast pocket. Brown trousers (`#6a5a44`), brown leather belt with a brass buckle, brown leather shoes.
- Watch with a brown leather strap on the right wrist.
- **Recognised by:** moustache, gold glasses, edelweiss shirt.

**Nature and behaviour**
- Always friendly and polite. Always on time.
- Greets people instead of grumbling.
- **Planned:** now and then he looks at his watch and says something about the time.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| Every 35 to 75 seconds, or key P or the button | Says one greeting. Not faster than once per second. |
| **Planned:** now and then while walking | Looks at his watch and says «Scho Viertel ab, gäll!» or a similar line. |

**Voice and way of speaking:** **Planned:** a high voice, calm and friendly. Today he uses the standard male voice.

**Typical lines:** «Hoi zäme!», «Grüezi!», «Schöne Tag mitenand!», «Isch das schö do, gäll!»

**Places:** wherever the player goes.

**Phone and missions:** plays all missions as the player.

**Relations and running gags:** punctuality.

**Never:** punches, curses, jumps a queue.

**Requirements:** [FR-049](software-requirements-specification.md#fr-049). Built in `src/app/parts/people/characters.ts` and `src/world/people/`.

---

## Pipo

**Role:** A cheerful Rega spotter, freely designed. Phone contact.

**Looks**
- Standard height, broad build.
- Brown hair under a white cap with a red band, a red peak and a small red helicopter on the front.
- Dark sunglasses, red cheeks, a wide laugh with teeth.
- Red jacket (`#d3202b`) with a white reflective band round the chest and a white collar, black cuffs. Dark blue trousers, brown shoes.
- Blue backpack with a water bottle. A camera with a long light lens and binoculars hang on his chest. A folding stool with a thermos stands next to him.
- **Recognised by:** red jacket, white cap with the little helicopter, camera.

**Nature and behaviour**
- Always enthusiastic, never sad, never annoyed.
- A little absent-minded: he loses his binoculars and mistakes pigeons for the Rega.
- Hops, points, takes photos, listens to the sky.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes within 14 m | Calls «Hoi mitänaaaand!» with voice and speech bubble. |
| The game starts | Says «Hoi mitenand», once: near him with a wave, else as a radio call with subtitle. |
| The Rega flies within 450 m | Cheers, points and photographs in turn. |
| Otherwise, every 13 to 25 seconds | Says a line, hops or looks at the sky. |
| Call on the phone | Answers and walks to the player if asked, chats, follows for about 55 seconds and returns. His stool stays. |

**Voice and way of speaking:** bright and loud, a little sing-song. Draws vowels out long, as in «mitänaaaand». Talks fast when excited. Own synthesised voice.

**Typical lines**
- «Hoi mitänaaaand!», «D Rega! D Rega!», «Lueg, d Rega!», «Juhuiii!»
- «Hüt fliegt si no!», «Lueg, d Rega! … Ah nei, e Taube.», «I ha scho drü Föteli gmacht!», «Rot und wiss, da isch mis!», «Losed emol … nei, no nüt.»
- Phone: «Hoi, do isch de Pipo!», «I chume! De Feldstecher nimm i mit!», «Jetz nöd, i lueg grad ue!», «I muess wieder go luege. Tschau zäme!»

**Places:** Marktplatz and the station. **Planned:** also at the Rega landing place of Kantonsspital.

**Phone and missions:** contact «Pipo, Rega-Fan». Missions «Bsuech bim Pipo» (FR-075) and «D Rega landet» (FR-080).

**Relations and running gags:** the pigeon he takes for the Rega, the lost binoculars.

**Never:** flies himself, gossips about others, says anything against the Rega, is sad or annoyed.

**Requirements:** [FR-052](software-requirements-specification.md#fr-052), [FR-069](software-requirements-specification.md#fr-069), [FR-075](software-requirements-specification.md#fr-075), [FR-080](software-requirements-specification.md#fr-080), [FR-137](software-requirements-specification.md#proposed-fr-137). Built in `src/app/parts/people/street-people.ts`, `src/app/parts/people/pipo-greeting.ts` and `src/world/people/`, greeting in `src/content/2027/pipo-greeting.json`, phone in `src/content/2027/phone.json`.

---

## Wurst-Trudi

**Role:** Sells bratwursts at two stands. Phone contact. Fierce enemy of mustard.

**Looks**
- About 70 years old, short (about 1.58 m) and round.
- White-grey hair in a bun, round glasses with a brass rim, pearl earrings, blue-grey eyes, pink cheeks.
- Violet dress (`#6b4f8a`) with small pink, yellow and white flowers, cream apron, white collar. Brown stockings, dark shoes.
- Dark red handbag (`#5b2f26`).
- **Recognised by:** bun, brass glasses, flowered violet dress with apron, handbag.

**Nature and behaviour**
- Warm and motherly to everybody who eats the sausage as it should be eaten.
- Tells stories like a fairy-tale teller: melodious, long pauses, sudden changes of tone. This is a homage to the style of the classic Swiss fairy-tale tellers, nothing more.
- Surprisingly quick when mustard is involved.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near a stand, once per visit | Asks «Wötsch e Wurst?» |
| Order without mustard | Sells, tells a fairy-tale sentence, praises. |
| Order with mustard | Only says «Kulturbanaus, du! Sicher nöd mit Senf!» and chases the player on foot, swinging the handbag above her head, until the player is far enough away or she gives up. |
| She gives up | Hands on her knees, out of breath, then walks back to the grill. |
| Call on the phone | Brings a bratwurst, or comes to scold if the player asks for mustard. |

**Voice and way of speaking:** an older, slightly deep, warm woman's voice, slow, with a quiet giggle between the fairy-tale sentences. Suddenly loud and shrill at mustard.

**Typical lines**
- «Wötsch e Wurst?»
- «Kulturbanaus, du! Sicher nöd mit Senf!»
- «Und die do … die ghört jetz dir. En Guete!», «Und s Bürli het gseit: Nimm mi mit!», «Und wenn sie nöd gässe isch … denn isch si no warm!»
- «Ohni Senf! Und so het die Gschicht es guets End.», «Ohni Senf … wie im Märli. En Guete!»
- Out of breath: «Und wenn d Trudi nöd umgheit isch … denn schnuuft si no.», «Mir isch d Luft usgange.», «Fortsetzig folgt … wart nu!»
- Phone: «Metzgerei Rietmann, do isch d Wurst-Trudi! Mit oder ohni Senf?», «Dur sibe Gasse isch si cho … dini Bratwurscht!», «Jetz nöd! I renn grad öpperem mit Senf noch!»

**Places:** stand of Metzgerei Schmid at the station and stand of Metzgerei Rietmann at Marktplatz. She stands behind the counter of the stand the player is closer to.

**Phone and missions:** contact «Wurst-Trudi, Metzgerei Rietmann».

**Relations and running gags:** mustard, the chase, «Fortsetzig folgt».

**Never:** sells mustard, really hits anybody (the handbag never touches), is unfriendly to customers without mustard, is named after a real person.

**Requirements:** [FR-068](software-requirements-specification.md#fr-068), [FR-069](software-requirements-specification.md#fr-069). Built in `src/app/parts/people/mustard/` and `src/world/people/`, content in `src/content/2027/mustard.json`.

---

## Walti

**Role:** An invented regular at Wurst-Trudi's stand who is always hungry.

**Looks**
- About 1.72 m, round, with a comfortable belly.
- Grey-brown flat cap (`#6f6a5f`), bushy moustache, red cheeks.
- Checked red shirt (`#a8433a`), dark braces, brown corduroy trousers (`#6b4a32`), brown shoes.
- A white paper napkin tucked into his collar.
- **Recognised by:** flat cap, braces, napkin.

**Nature and behaviour**
- Cosy, patient and always in a good mood.
- Looks forward to every sausage, sniffs the air and rubs his hands.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near, once per visit | Asks «Hets no Würst?», Trudi answers ([FR-102](software-requirements-specification.md#proposed-fr-102)). |
| The player stays near | Now and then says another line and rubs his hands. |

**Voice and way of speaking:** a warm, rather deep male voice, slow and contented. **Open:** own synthesised voice, not recorded yet.

**Typical lines:** «Hets no Würst?», «Sowieso ohni!», «Mmh, das schmöckt bis an Bahnhof!», «Nume no eini. Oder zwei.», «Uf e gueti Wurst wart i au füf Minute.»

**Places:** stand of Metzgerei Rietmann at Marktplatz.

**Phone and missions:** none.

**Relations and running gags:** Trudi knows him well. Like her, he would never take mustard.

**Never:** is the butt of a joke about his body or his appetite, orders mustard, is pushy, follows the player.

**Requirements:** [FR-102](software-requirements-specification.md#fr-102). Built in `src/domain/people/hungry-guest.ts` and `src/world/people/hungry-guest.ts`, content in `src/content/2027/mustard.json`.

## <a id="koebi"></a>Köbi

**Role:** An invented street musician.

**Looks**
- About 70, 1.74 m, slim, short white beard.
- Dark green felt hat, white shirt with rolled-up sleeves, dark red waistcoat, grey trousers, black shoes.
- A red-brown Schwyzerörgeli on his knees.
- **Recognised by:** felt hat, waistcoat, Örgeli.

**Nature and behaviour**
- Calm and friendly, never asks for money.

**Triggers and reactions**

| Trigger | Line |
|---|---|
| Player stays near | «Hock ane, füf Minute Musig tued jedem guet.» |
| Player stays until the end of a tune | «Merci fürs Zuelose!» |

## <a id="mirko"></a>Mirko

**Role:** An invented street musician who plays Balkan music.

**Looks**
- About 40, 1.80 m, short dark hair, trimmed beard.
- Blue shirt with rolled-up sleeves, dark jeans, brown shoes, a flat grey cap.
- A black clarinet.
- **Recognised by:** clarinet, cap.

**Nature and behaviour**
- Lively and friendly, taps the beat with his foot, never asks for money.

**Triggers and reactions**

| Trigger | Line |
|---|---|
| Player stays near | «Zell mit: das goht uf sibe, nöd uf vier!» |
| Player stays until the end of a tune | «Hvala, merci vilmol!» |

---

## <a id="doener-man"></a>The Döner man

Status: confirmed by Adrian on 2 January 2027. Built: everything but the work while nobody is at the counter, where he only cuts on the board. **Planned:** sharpening the knife, wiping the counter.

**Role:** Runs the Haus des Döners in the game. Invented, without any relation to the real owners of the shop. He has no name.

**Looks**
- 1.78 m, sturdy.
- Short brown hair, clean-shaven, painted laughing face that belongs to nobody.
- Black T-shirt (`#1f1f1f`), dark red apron (`#8e2f2a`), black cap without lettering.
- **Recognised by:** the apron, the wide smile, the raised hand when somebody comes in.

**Nature and behaviour:** always in a good mood. Calls everybody «Chef», whoever it is. Never annoyed, never pushy. No cliché about his origin, no accent played for laughs.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes in | Raises his hand and greets, once per visit |
| The player orders | Asks for the kind, cuts meat from the spit, hands the Döner over |
| The player leaves | Says goodbye, also without an order |
| Nobody is at the counter | Sharpens the knife, wipes the counter, turns to the spit |

**Voice and way of speaking:** generated voice of his own, warm, lively, St. Gallen dialect.

**Typical lines**
- Greeting: «Hoi Chef! Schö bisch do!», «Sali Chef, chum ine!», «Chef! Du chunsch grad richtig!», «Hoi Chef, hüt gsehsch guet us!», «Ah, de Chef persönlich!», «Hunger, Chef? Do bisch richtig!»
- Order: «Was dörfs si, Chef?», «Füf Minute? Nei Chef, füf Sekunde!»
- Handing over: «Bitte sehr, Chef. En Guete!», «Extra vill dri, Chef!»
- Goodbye: «Tschau Chef, bis morn!», «Mach's guet, Chef!»

## The man with the «Stutz»

**Role:** A passer-by who asks for a franc.

**Looks**
- Standard height. Looks like anybody else.
- Short dark brown hair. Dark green jacket (`#3d5a4c`) with a light collar, dark blue trousers, brown shoes.
- **Recognised by:** nothing special, on purpose.

**Nature and behaviour:** polite, never pushy. Kind whatever the answer.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| Every few minutes in the centre | Appears out of sight about 20 m away, walks up to the player and asks. |
| «Do hesch en Franke» (key J) | The coin goes into his hand, he thanks the player and walks on. |
| «Sorry, hüt nöd» (key N) | Says it is no problem and walks on. |
| He is out of sight | Disappears. |

**Voice and way of speaking:** friendly, ordinary male voice.

**Typical lines:** «Heschmer no en Stutz?», «Merci vilmol, schöne Tag no!», «Kei Problem, schöne Tag!»

**Places:** city centre.

**Phone and missions:** none.

**Relations and running gags:** he always comes back a few minutes later.

**Never:** asks twice in a row, insists, is rude, follows the player after the answer.

**Requirements:** [FR-053](software-requirements-specification.md#fr-053). Built in `src/app/parts/people/street-people.ts` and `src/world/people/`.

---

## The man with the dog

**Role:** **Planned**, not in the game yet. An invented, friendly homeless man who asks for five francs. He is a figure of his own, not the man with the «Stutz».

**Looks**
- Standard height, an older man with a grey beard.
- Woollen cap, long brown coat, a big backpack.
- A small dog at his side.
- **Recognised by:** grey beard, woollen cap and the dog.

**Nature and behaviour:** friendly and warm. Sits or stands calmly, speaks to the player once per visit. The joke is never at his expense.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near, once per visit | Asks «Hoi, hettsch mer vilicht füf Stutz?» |
| The player gives five francs | He beams, the dog wags its tail, and he gives the player a good tip about the city. |
| The player declines | «Kei Problem, en schöne Tag!» |

**Voice and way of speaking:** calm, warm, a little hoarse male voice.

**Typical lines:** «Hoi, hettsch mer vilicht füf Stutz?», «Kei Problem, en schöne Tag!»

**Places:** mainly the station and Marktplatz.

**Phone and missions:** none.

**Relations and running gags:** the dog.

**Never:** is pushy, follows the player, is shown drunk or dirty as a joke, is laughed at by other figures.

**Requirements:** [FR-084](software-requirements-specification.md#fr-084).

---

## Sales guy

**Role:** **Planned:** a friendly parody of a finance influencer (today: invented). Sells ETFs. Phone contact, obstacle in the seminar mission.

**Looks**
- About 1.80 m, slim.
- Slicked-back dark brown hair, sunglasses.
- Light blue shirt (`#bcd3e6`), open dark blue quilted gilet (`#1d2b45`), beige chinos (`#c9b48c`), white trainers.
- A phone in one hand, a coffee cup in the other.
- **Planned:** the plain face of the figure kit and a «Parodie» mark, as for the other parodies.
- **Recognised by:** quilted gilet, sunglasses, phone and coffee.

**Nature and behaviour**
- Always a bit too motivated, as if in a pitch. Waves his arms while talking, bounces on his feet.
- Never offended by a no: he makes a new offer at once.
- Raves about ETFs in general.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near on the terrace | Talks, in turn with Jakob and the lecturer. |
| Call on the phone | Comes «in five minutes», stands next to the player, pitches, leaves for the next call. |
| Mission «Management-Seminar an der HSG» | Blocks the door of the Audimax. After three clear answers he leaves for his next call. The pen is always empty, nobody signs. Lines in [plan-007](plan/plan-007-hsg-audimax.md#lines-of-the-sales-guy). |

**Voice and way of speaking:** fast, loud, over-motivated. Swiss German mixed with English business words.

**Typical lines**
- «Ich bin mega busy, lass mal connecten!», «Das sind easy multiple Hundert!», «Das isch e Win-win, hundert Prozent!», «Mir closed da no hüt, versproche!», «I bruuch en Kafi. Triple Shot. As soon as possible!»
- Phone: «Hoi, bi grad im Call. Was lauft?», «Mega! I ha es Slot, i füf Minute bini do!» (**Planned:** «füf» instead of «fünf» today), «Perfekt, denn mached mer es Meeting!», «I stand näbed dir. Das isch Premium-Support!»

**Places:** terrace of the university. During FR-074 in the foyer of the library building, in front of the door of the Audimax, which he blocks.

**Phone and missions:** contact «Sales Guy, mega busy». Mission FR-074.

**Relations and running gags:** every no becomes a meeting.

**Never:** names a real fund, provider or company, gives real investment advice, uses the name, face, voice or catchphrases of his model.

**Requirements:** [FR-058](software-requirements-specification.md#fr-058), [FR-069](software-requirements-specification.md#fr-069), [FR-074](software-requirements-specification.md#fr-074). Built in `src/app/parts/people/campus-people.ts` and `src/world/people/`.

---

## Jakob

**Role:** An invented boaster. First name only.

**Looks**
- About 1.84 m, broad, with a belly.
- Short brown hair, brown beard.
- Shiny blue suit (`#5b6f92`) with darker lapels, gold-yellow tie (`#c9972f`), brown shoes.
- A big watch and a briefcase.
- **Recognised by:** shiny suit, gold tie, big watch.

**Nature and behaviour**
- Talks big about millions, watches and yachts. His stories never fit together ([FR-074](software-requirements-specification.md#proposed-fr-074)), and whatever he starts goes wrong.
- Loud and self-assured, gets small and fast when something goes wrong.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near on the terrace | Boasts, in turn with the sales guy and the lecturer. |
| **Planned:** he boasts about a thing | The thing lets him down: the big watch has stopped, the briefcase springs open and holds only a sandwich, his yacht is a pedalo. He says «Das isch … geplant gsi.» |

**Voice and way of speaking:** loud and self-satisfied, laughs at his own jokes. Becomes small and hasty after a mishap.

**Typical lines**
- «Ich chönt täglich Millione verdiene i dem Büsney!», «Mini Uhr isch grösser als dini Wohnig!», «I ha drü Jacht. Eini nume für d Badtüecher!»
- «Mini Jacht liit am Bodesee.» (It is a pedalo.), «Mini Uhr isch so exklusiv, die lauft nume a Fiirtäg.» (It has stopped.), «De Koffer? Nume für mini Visitechärtli!» (It springs open, a sandwich lies inside.) These come from [plan-007](plan/plan-007-hsg-audimax.md#lines-of-jakob-examples) and replace «De Koffer? Randvoll mit Erfolg!».
- **Planned:** «Das isch … geplant gsi.»

**Places:** terrace of the university. During FR-074 in the foyer of the library building, then seated in the Audimax.

**Phone and missions:** none. Appears in FR-074.

**Relations and running gags:** his boasts against the reality of the sandwich, the stopped watch and the pedalo.

**Never:** is mean to others, names a real company, says how he earns his money, does business with the player, appears with a surname. No hint of debts or other people's money.

**Requirements:** [FR-058](software-requirements-specification.md#fr-058), [FR-074](software-requirements-specification.md#fr-074). Built in `src/app/parts/people/campus-people.ts` and `src/world/people/`.

---

## Lecturer

**Role:** A friendly parody of Magdalena Martullo-Blocher, at the lectern of the university. Leads the management seminar.

**Looks**
- About 1.70 m.
- Brown bob, brown eyes.
- Dark petrol turtleneck (`#1f5f68`), dark trousers, black shoes.
- Stands at a lectern with a beamer and a screen that shows «No signal».
- Plain face of the figure kit, marked «Parodie» in the info menu.
- **Recognised by:** turtleneck, bob, the lectern with the broken beamer.

**Nature and behaviour**
- Strict, but never mean. Waits impatiently for the beamer to work.
- Points with her hand while talking.
- Reacts to nothing but the beamer.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player comes near | Says one of her sentences, in turn with the sales guy and Jakob. |
| The player repairs the beamer in FR-074 | The screen lights up, she starts the seminar with «Welcome to the management seminar!», the students applaud. |

**Voice and way of speaking:** English with a clear Swiss German accent, in a freely generated voice that is recognisably not her own ([FR-074](software-requirements-specification.md#proposed-fr-074)). No voice clone, no clip of the documentary. Today the voice is still the neutral one.

**Typical lines:** only documented sentences, with sources in [QUELLEN.md](assets/sources/QUELLEN.md):
- «Welcome to the management seminar!»
- «What do you do when the beamer breaks down?», also in the documented form «If the beamer breaks down, what is the first time you do?»
- «Can you tell me the seven thinking steps?»
- «The beamer breaks down!», «You dreamer, du!», «You dream, du!»

**Places:** terrace of the university. In FR-074 at the lectern of the Audimax in the library building.

**Phone and missions:** none. Leads FR-074.

**Relations and running gags:** the beamer and the seven thinking steps.

**Never:** new invented sentences, politics, anything private, anything about her company or family, a copy of her real voice or face.

**Requirements:** [FR-058](software-requirements-specification.md#fr-058), [FR-074](software-requirements-specification.md#fr-074). Built in `src/app/parts/people/campus-people.ts` and `src/world/people/`.

---

## Business students

**Role:** Three invented background figures on the terrace of the university.

**Looks**

| Student | Height | Clothes | Hair | Extra |
|---|---|---|---|---|
| 1 | about 1.75 m | white shirt, dark green quilted gilet, dark blue trousers, white trainers | slicked-back black | laptop |
| 2 | about 1.66 m | cream shirt, brown quilted gilet, grey-blue trousers, white trainers | fair brown plait | none |
| 3 | about 1.79 m | light blue shirt, dark red quilted gilet, beige trousers, brown shoes | slicked-back light brown | laptop, backpack |

**Nature and behaviour:** busy with pitches, slides and their calendar. Speak only when the player stands next to them. No story of their own.

**Voice and way of speaking:** Swiss German with English business words.

**Typical lines:** «Hesch s Deck scho ready?», «I pitch das morn, no stress!», «Chasch mer d Slides quick forwarde?», «Mir müend das unbedingt skaliere!», «Nach de Vorlesig no en After-Work?», «Min Kalender isch komplett blocked.»

**Places:** terrace of the university. During FR-074 in the foyer, then seated in the Audimax, where they applaud the start of the seminar.

**Never:** speak to the player from far away, have a real name or a real model.

**Requirements:** [FR-058](software-requirements-specification.md#fr-058). Built in `src/app/parts/people/campus-people.ts` and `src/world/people/`.

---

## Students from Germany

**Role:** Three invented, exaggerated rich students in the Audimax. Planned in [plan-006](plan/plan-006-missions.md), not in the game yet.

**Names:** Maximilian-Konstantin, Friederike and Cornelius.

**Looks:** boat shoes, polo shirt, a pullover over the shoulders and sunglasses. **Planned:** they are not in the game yet.

**Nature and behaviour:** their luxury is the joke, not their origin.

**Voice and way of speaking:** High German, the only figures who do not speak dialect.

**Typical lines:** «Ich hab nur kurz den Zweitwagen geholt. Den dritten.»

**Places:** Audimax of the university (FR-073).

**Never:** jokes about Germans or Germany, a real model.

**Requirements:** [FR-074](software-requirements-specification.md#fr-074).

---

## Beat Breu

**Role:** A friendly parody of the racing cyclist. Phone contact.

**Looks**
- Standard height, plain face of the figure kit.
- Red jersey (`#c8102e`), white cap, bare calves.
- Red racing bike.
- Rides leaning forwards, stands astride the bike as soon as he stops.
- **Recognised by:** red jersey and red racing bike.

**Nature and behaviour:** always in a good mood and sporty. Would rather do everything uphill. Invites the player for a relaxed ride.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| Call on the phone | Answers from the saddle, cycles to the player, chats, follows for about 50 seconds and rides off. |
| **Planned:** now and then | Rides through the city on his bike, also without a call. |

**Voice and way of speaking:** neutral generated voice, cheerful.

**Typical lines**
- «Hoi, do isch de Beat! I sitz grad ufem Velo.», «Jo klar! Am liebschte bergauf.», «Ruggewind! Besser gohts nöd.»
- «So, do bin i! Nöd emol gschwitzt.», «Chunsch mit? Mir fahred gmüetlich uf Drei Weiere.», «Hesch gnueg Luft i de Reife?», «Im chliine Gang chunt mer überall ue!», «I fahr no gschwind en Hoger. Tschau!»
- «D Alp d Huez isch no chli stiler gsi.» refers to his documented stage win on 20 July 1982.

**Places:** **Planned:** on the streets of the city now and then. Today only after a call.

**Phone and missions:** contact «Beat Breu, Bergfloh, Parodie».

**Relations and running gags:** uphill is always better.

**Never:** talks about doping, money or his private life, gets into a car.

**Requirements:** [FR-069](software-requirements-specification.md#fr-069). Built in `src/world/people/cyclist.ts`, `racing-bike.ts`, phone in `src/content/2027/phone.json`.

---

## Tranquillo Barnetta

**Role:** A friendly parody of the footballer. Passes the ball at the training at Espenmoos.

**Looks**
- Standard height, plain face of the figure kit, sign «Parodie» above the head.
- Green shirt with short sleeves, white shorts, long socks, bare knees. No crest, no sponsor.
- **Recognised by:** green shirt, the ball at his feet.

**Nature and behaviour:** calm and friendly, praises a lot. Practises alone with Zellweger when the player does not play along.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player plays along | Passes the ball to the player and comments on the shot. |
| Goal, save, post, miss | Praises or encourages. |

**Voice and way of speaking:** neutral generated voice, rather bright and calm.

**Typical lines:** «Hoi! Schö, dass du mitmachsch!», «Chum, stell di ane. I spil der de Ball zue!», «Do chunt din Pass. Zieh ab!», «Was für es Goal! Super gschosse!», «Aluminium! Das tönt jo wie e Glocke.», «Knapp dernebet! Grad nomol!», «Bim letschte Heimspiel han i gege YB no troffe!» (documented, see [football-training.md](assets/sources/football-training.md))

**Places:** Espenmoos.

**Phone and missions:** sender of the mission «Probetraining im Espenmoos» (FR-082).

**Relations and running gags:** teases Zellweger gently about saves.

**Never:** criticises coaches or players, talks about other clubs except the documented goal against YB, anything private.

**Requirements:** [FR-070](software-requirements-specification.md#fr-070), [FR-082](software-requirements-specification.md#fr-082). Built in `src/app/football/`, `src/world/football/`, content in `src/content/2027/football.json`.

---

## Marc Zellweger

**Role:** A friendly parody of the footballer. Stands in goal at the training at Espenmoos.

**Looks**
- Standard height, plain face of the figure kit, sign «Parodie» above the head.
- White goalkeeper's shirt with long sleeves, green shorts, long socks, big gloves.
- **Planned:** long hair. Today he has the short hair of the figure kit.
- **Recognised by:** white goalkeeper's shirt and big gloves in the goal.

**Nature and behaviour:** good-natured, teases a little, never angry for long about a goal.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| The player shoots | Dives, catches or is beaten, and comments. |
| The player waits | Invites a shot. |

**Voice and way of speaking:** neutral generated voice, deeper and louder than Barnetta.

**Typical lines:** «Hoi! Hüt stoh i emol im Goal.», «517 Spiel für Grüen-wiss, und jetz stoh i im Goal!» (documented), «Dä han i! Und das als Verteidiger!», «Starche Schuss, aber i bi wach!», «Dä isch dinne. De nöchscht heb i!», «Ui, do bin i en Schritt z spoot gsi.», «Als Verteidiger han i meh müese springe.»

**Places:** Espenmoos.

**Phone and missions:** goalkeeper in FR-082.

**Relations and running gags:** he was a defender, not a goalkeeper.

**Never:** criticises coaches or players, talks about other clubs, anything private.

**Requirements:** [FR-070](software-requirements-specification.md#fr-070), [FR-082](software-requirements-specification.md#fr-082). Built in `src/app/football/`, `src/world/football/`, content in `src/content/2027/football.json`.
