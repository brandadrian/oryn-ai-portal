# SANGAL ONE Software Requirements Specification

Status: **Draft**

## Introduction

This document specifies what the system must do. How it is built is described in the [Software Architecture Specification](software-architecture-specification.md).

Weights used to categorize the requirements:

- **Shall:** Indicates a mandatory requirement that must be implemented to meet the system's objectives.
- **Should:** Represents a highly desirable requirement that is not mandatory but would significantly enhance the system if included.
- **May:** Denotes an optional requirement that could be implemented if resources and time allow, but is not critical to the system's success.

## Customer Problems or Needs

- Adrian wants to explore St. Gallen freely in a game, today and in 1910.
- The current game only shows the old town in summer and contains punching, which is no longer wanted.
- Places on the map cannot be clicked today, and the space bar does not make the character hop.
- The game lacks the feel of an open-world game: the character is not visible, there is hardly any traffic and nothing to do.

## Stakeholders

| Id | Stakeholder | Role |
|---|---|---|
| S-01 | Adrian | Client, approves the plan and the stages. |
| S-02 | Player | Plays in the browser on a PC or phone. |
| S-03 | Development | Implements and operates the game. |
| S-04 | Rights holders | Provide maps, photos and geodata under their terms. |

## Overall description

The player chooses an era and stands in St. Gallen. They walk, run, hop or drive through the city, open the map, jump to a place with a click and switch the era there.

## Scope

**In scope**
- Old town with abbey district, Marktplatz and Bohl in the eras 2027 and 1910. For 2027 also the city from St. Fiden to Winkeln, after the old town.
- Free exploration on foot and by vehicle, on PC and phone.
- Lively streets.
- Missions around known places and figures of the city, see [plan-006](plan/plan-006-missions.md). Simple delivery missions come later.

**Out of scope**
- Weapons and violence. The only exception is a harmless, cartoon-like punch of the character Saba (FR-049).
- Police, a long story and a character editor.
- Multiplayer mode and user accounts.
- A scientifically exact reconstruction of 1910.

## Use case specification

- UC-01 Explore the city on foot
- UC-02 Drive a vehicle
- UC-03 Jump to a place on the map
- UC-04 Switch the era
- UC-05 Visit a place or shop
- UC-06 View the sources
- UC-07 Complete a delivery (later)
- UC-08 Adjust the picture quality to the device
- UC-09 Visit an event (later)
- UC-10 Play a mission (later)

## Functional Requirements

| ID | Name | Description | Weight | Stakeholder | Use case |
|---|---|---|---|---|---|
| <a id="fr-001"></a>FR-001 | Walk and run | The player can walk and run in all directions. | Shall | S-01 | UC-01 |
| <a id="fr-002"></a>FR-002 | Hop | On foot, the space bar makes the character hop and land on the ground again. | Shall | S-01 | UC-01 |
| <a id="fr-003"></a>FR-003 | Look around | The player can change the viewing direction with the mouse or a finger. | Shall | S-02 | UC-01 |
| <a id="fr-004"></a>FR-004 | Obstacles | The character and the vehicle cannot pass through buildings. | Shall | S-02 | UC-01, UC-02 |
| <a id="fr-005"></a>FR-005 | Drive | The player can enter, leave and drive any car, van or bus on the street. In the vehicle, the space bar brakes. | Shall | S-01 | UC-02 |
| <a id="fr-006"></a>FR-006 | Minimap | A small map shows the position and viewing direction. A click or tap on it opens the large map. | Shall | S-02 | UC-01, UC-02 |
| <a id="fr-007"></a>FR-007 | Large map | The player can open and close the large map. | Shall | S-01 | UC-03 |
| <a id="fr-008"></a>FR-008 | Jump by click | A click or tap on the large map moves the character to that place and closes the map. | Shall | S-01 | UC-03 |
| <a id="fr-009"></a>FR-009 | Safe destination | If the destination is inside a building or not walkable, the character lands at the nearest walkable spot. | Shall | S-02 | UC-03 |
| <a id="fr-010"></a>FR-010 | Two eras | The city is playable in the eras 2027 and 1910. | Shall | S-01 | UC-04 |
| <a id="fr-011"></a>FR-011 | Switch era | The player can switch the era and stays at the same place. FR-009 applies here too. | Shall | S-01 | UC-04 |
| <a id="fr-012"></a>FR-012 | Key places 1910 | The embroidery exchange, Marktplatz, Hotel Hecht and the abbey district are recognisable in 1910. | Shall | S-01 | UC-05 |
| <a id="fr-013"></a>FR-013 | No punching | The game contains no punching and no dodging, except for the character Saba (FR-049). Pedestrians do not attack. | Shall | S-01 | UC-01 |
| <a id="fr-014"></a>FR-014 | Touch controls | All functions required by a "Shall" can also be used without a keyboard. On phones the joystick is on the right and the buttons are on the left, as few as possible ([FR-127](#proposed-fr-127)). | Shall | S-01 | UC-01 to UC-07 |
| <a id="fr-015"></a>FR-015 | Show sources | The game shows the sources and licences of the images and data used. | Shall | S-04 | UC-06 |
| <a id="fr-016"></a>FR-016 | Visit shops | The player can enter selected shops. The two restaurants of the first version were removed at Adrian's request on 1 January 2027, because the city should look realistic. | Could | S-01 | UC-05 |
| <a id="fr-017"></a>FR-017 | Era-appropriate streets | Pedestrians and vehicles match the selected era. | Shall | S-01 | UC-01 |
| <a id="fr-018"></a>FR-018 | Place information | At important places the player briefly learns what they see and what is documented or approximated. | Should | S-02 | UC-05 |
| <a id="fr-019"></a>FR-019 | Experience embroidery | In 1910 the player can see an embroidery workshop from the inside. | Should | S-01 | UC-05 |
| <a id="fr-020"></a>FR-020 | Delivery missions | The player can accept a delivery, sees the destination on the map and in the city, and receives money on arrival within the time limit. Postponed, not part of plan-001. | Could | S-01 | UC-07 |
| <a id="fr-021"></a>FR-021 | View from behind | On foot and in the vehicle, the player sees the character or vehicle from behind. Buildings do not block the view. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-022"></a>FR-022 | Vehicle types | There are at least three vehicle types that drive noticeably differently, for example small car, van and bus. | Shall | S-01 | UC-02 |
| <a id="fr-023"></a>FR-023 | Traffic | Vehicles drive along the streets and brake for obstacles, pedestrians and other vehicles. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-024"></a>FR-024 | Reacting pedestrians | Pedestrians step aside for vehicles and react to the horn. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-025"></a>FR-025 | Driving feel | Vehicles slide slightly in fast turns, and the camera follows with a slight delay. | Shall | S-01 | UC-02 |
| <a id="fr-026"></a>FR-026 | Engine sound | The engine sound follows the speed. All sounds can be switched off. Background noise of city and road stays far quieter than the other sounds. | Shall | S-01 | UC-02 |
| <a id="fr-027"></a>FR-027 | Car radio | In vehicles of 2027 the player can switch the radio on and off and change the station. One station plays Balkan music and one plays polkas. | Shall | S-01 | UC-02 |
| <a id="fr-028"></a>FR-028 | Measured buildings | Every building of the old town stands at its real place with its real height and roof shape. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-029"></a>FR-029 | Real terrain | Streets and squares have the real slope, and characters and vehicles follow it. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-030"></a>FR-030 | Recognisable facades | Facades have windows, colours and ground floors matching their street. Important buildings are individually modelled. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-031"></a>FR-031 | Trees and street furniture | Trees, street lights and fountains stand at their real position. | Should | S-01 | UC-01 |
| <a id="fr-032"></a>FR-032 | Whole city | The player can walk and drive from St. Fiden to Winkeln including St. Georgen, Rotmonten and Rosenberg, without a loading screen. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-033"></a>FR-033 | Known places | These places are modelled by hand from real pictures and sources, in this order: railway station with underpass, Marktplatz, old town, abbey district, Roter Platz, football stadium of FC St. Gallen in Winkeln, Espenmoos, Drei Weieren, St. Georgen with the Mühleggbahn. Other sights follow by how well known they are. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-034"></a>FR-034 | Above and below ground | The player can walk and drive over bridges and below them, and walk through underpasses. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-035"></a>FR-035 | Real colours of vehicles | Buses, trains and the Mühleggbahn have their current colours, checked against recent photos. Cars have the mix of colours seen on local roads. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-036"></a>FR-036 | Labelled city buses | City buses carry the lettering VBSG and show the line number and destination of the real network. | Shall | S-01 | UC-02 |
| <a id="fr-037"></a>FR-037 | Ride along on the bus | The player can board a city bus as a passenger, ride along and get off again. Driving it is still possible (FR-005). | Shall | S-01 | UC-02 |
| <a id="fr-038"></a>FR-038 | Hotspots | A list of places lets the player jump there with one click. It mainly holds sights that visitors of the city know, and only few shops. A search field above the list filters while typing, also without umlauts, with parts of words and with common other names, and finds shops, restaurants, stops and streets of the whole city. | Should | S-01 | UC-03 |
| <a id="fr-039"></a>FR-039 | Show controls | An info button and a key show all controls. | Should | S-01 | UC-06 |
| <a id="fr-040"></a>FR-040 | Quality levels | The player can switch between good, medium and low quality in the game. Desktop starts with good and a phone with low, and the choice is kept for the next visit. At good, all details and the full resolution stay, nothing is reduced automatically. | Shall | S-01 | UC-08 |
| <a id="fr-041"></a>FR-041 | Rental scooters | Electric scooters stand at several places in the whole city. The player can rent one, ride it and leave it anywhere. | Shall | S-01 | UC-02 |
| <a id="fr-042"></a>FR-042 | Shopping streets | Neumarkt, the whole Multergasse and Marktplatz have detailed facades, shop fronts with windows, signs and goods, and street furniture. Marktplatz comes as close to reality as possible, with Rondelle, cinema Scala, McDonald's, Waaghaus, Coop City and US-Mex. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-043"></a>FR-043 | Grabenhalle, hospital and park | Grabenhalle, Kantonsspital and Stadtpark are modelled by hand with their surroundings. The park has its paths, trees, benches and lawns. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-044"></a>FR-044 | Stadium surroundings | The football stadium in Winkeln and the area around it are detailed: shopping arena, squares, access roads, parking and stops. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-045"></a>FR-045 | Olma surroundings | The Olma grounds are detailed: halls, entrances, open areas and the neighbouring streets. Layout: [FR-064 detail](#proposed-fr-064). | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-046"></a>FR-046 | Appenzeller Bahn | A train of the Appenzeller Bahnen in its current colours passes through the city every few minutes on its real track, from the station over Marktplatz and Spisertor, and stops at its stops. Traffic and pedestrians keep clear of it. | Shall | S-01 | UC-01, UC-02 |
| <a id="fr-047"></a>FR-047 | Rega at the hospital | From time to time a Rega helicopter flies to Kantonsspital, lands there and leaves again. The rotor is only heard nearby. | Should | S-01 | UC-01 |
| <a id="fr-048"></a>FR-048 | Choose the start | At the start the player chooses where to begin: Marktplatz (default), railway station, university, Olma, Drei Weieren or stadium. | Shall | S-01 | UC-01 |
| <a id="fr-049"></a>FR-049 | Two characters | At the start the player chooses between Saba (stout, sometimes grumbles "prcc", on a PC also on request with the key P, can punch pedestrians, who stagger or run away, without blood) and Ueli (a typical Swiss man). Both are drawn in the style of the game. | Shall | S-01 | UC-01 |
| <a id="fr-050"></a>FR-050 | Squares and station | Blumenbergplatz and the railway station with its surroundings come as close to reality as possible, based on recent photos and map data. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-051"></a>FR-051 | Drei Weieren | The three ponds with bath houses, jetties, paths and surroundings are detailed. Details: [FR-110](#proposed-fr-110). | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-052"></a>FR-052 | Pipo | A cheerful, freely designed Rega spotter named Pipo stands at Marktplatz and at the station. When the player comes near he calls «Hoi mitänaaaand» with voice and speech bubble, and he cheers when the Rega flies. | Shall | S-01 | UC-01 |
| <a id="fr-053"></a>FR-053 | The man with the «Stutz» | Every few minutes a passer-by walks up to the player in the centre and asks «Heschmer no en Stutz?». The player gives a franc or declines, he reacts kindly and walks on. He looks like anybody else. | Shall | S-01 | UC-01 |
| <a id="fr-054"></a>FR-054 | Settings | A gear symbol opens the settings: picture quality, volume for everything, for the city and for the radio, start place and character. The choices are kept for the next visit. | Shall | S-01 | UC-08 |
| <a id="fr-055"></a>FR-055 | Credits | The start screen names OpenStreetMap and swisstopo with a link to the licence. The info symbol shows all credits. Nothing covers the picture during play. | Shall | S-01 | UC-06 |
| <a id="fr-056"></a>FR-056 | Oberer Graben | Café Seeger, südbar, News Café Musikbar in the building of the St. Galler Tagblatt and their surroundings have the facades, terraces and signs of today. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-057"></a>FR-057 | University | The university on Rosenberg and its surroundings are detailed. The hotspot leads to the figures of FR-058. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-058"></a>FR-058 | Figures at the university | Invented business students and a boastful businessman named Jakob talk to the player with voice and speech bubble. A friendly parody of Magdalena Martullo-Blocher only says documented or harmless sentences and is marked as a parody in the info menu. Voices are generated, no real voice or face is copied. | Shall | S-01 | UC-01 |
| <a id="fr-059"></a>FR-059 | Spoken lines | Figures speak with intelligible voices from a freely licensed speech generator. The sentences are made before, the game loads nothing from other servers. | Should | S-01 | UC-01 |
| <a id="fr-060"></a>FR-060 | Choose the event | The player chooses between normal day, match day, OLMA, Kinderfest, Aufgetischt and OpenAir in the settings and on the start screen. Normal day is the default. Only one event is active at a time. | Shall | S-01 | UC-09 |
| <a id="fr-061"></a>FR-061 | Event layer | An event adds stalls, decoration and crowds to existing places. Its objects are loaded only when the event is active and are gone when it ends. A normal day is as fast as before. | Shall | S-01 | UC-09 |
| <a id="fr-062"></a>FR-062 | Crowds | Audience, parades and fans consist of many simple figures that walk on set paths or stand at set places. Vehicles do not drive through them. | Shall | S-01 | UC-09 |
| <a id="fr-063"></a>FR-063 | Match day | Fans in green and white walk from Bahnhof Winkeln to the stadium, with flags, scarves and invented chants. The stands are full and there are food stands outside. | Shall | S-01 | UC-09 |
| <a id="fr-064"></a>FR-064 | OLMA | The Olma grounds show market stalls, animals, fairground rides and the piglet race. The food stands sell bratwurst, without mustard. Checks: [detail](#proposed-fr-064). | Shall | S-01 | UC-09 |
| <a id="fr-065"></a>FR-065 | Kinderfest | Children in white with flower wreaths walk in a parade through the old town. There are stands with bratwurst. | Should | S-01 | UC-09 |
| <a id="fr-066"></a>FR-066 | Aufgetischt | Jugglers, acrobats and musicians perform at several places in the old town. The audience stands around them in circles, and a hat collects coins. | Should | S-01 | UC-09 |
| <a id="fr-067"></a>FR-067 | Event sounds | All sounds of the events are generated in the game. Real chants, songs or recordings are not used. | Shall | S-01 | UC-09 |
| <a id="fr-068"></a>FR-068 | Bratwurst and mustard | Wurst-Trudi sells bratwursts of Metzgerei Schmid at the station and of Metzgerei Rietmann at Marktplatz, with or without mustard. She stands behind the counter of the stand the player is closer to. Whoever comes near is simply asked «Wötsch e Wurst?», once per visit. After the order she talks like a teller of fairy tales: melodious, with long pauses and sudden changes of tone. Whoever takes mustard hears «Kulturbanaus, du! Sicher nöd mit Senf!» and is chased by her on foot through the street, until the player is far enough away or she gives up. Her sentences are invented. Nobody is hurt. | Shall | S-01 | UC-01, UC-05 |
| <a id="fr-069"></a>FR-069 | Phone | The phone in the pocket always looks out a little at the right edge of the picture, with the key C on it, so that everybody sees there is one. It covers no button and no other display, also on phones. A press or the key C takes it out, closing it puts it back, the game goes on meanwhile. It shows the time and the apps «Kontakte» and «Aufträge», and works with arrow keys and Enter or by touch. Pipo, the sales guy, Beat Breu and Wurst-Trudi of Metzgerei Rietmann answer calls. Wurst-Trudi brings a bratwurst, or comes to scold if the player asks for mustard. Depending on the answer of the player they walk, run or cycle to the player, talk, follow for a while and leave. Beat Breu is a friendly parody: marked as such, with a plain face, a neutral voice and invented lines only about cycling. Confirmed change: [bottom right, operated with the arrow keys](#proposed-fr-069-bottom-right). | Shall | S-01 | UC-01 |
| <a id="fr-070"></a>FR-070 | Training at Espenmoos | Marc Zellweger stands in goal and Tranquillo Barnetta passes the ball. The player aims and shoots from a fixed view. Checks: [detail](#proposed-fr-070). Both are friendly parodies with the same rules as Beat Breu in FR-069, their lines are only about football. | Shall | S-01 | UC-01 |
| <a id="fr-071"></a>FR-071 | Missions | Missions arrive in the app «Aufträge» of the phone. The player accepts them there and can stop them at any time. A mission has a goal, steps and an end. A finished mission unlocks others. A mission cannot be lost: after a mistake the player tries the step again. | Shall | S-01 | UC-10 |
| <a id="fr-072"></a>FR-072 | Way and progress | During a mission the next step stands on the screen and a signpost points to the next place, also on both maps. The progress is saved after every step and survives a reload and a change of the era. | Shall | S-01 | UC-10 |
| <a id="fr-073"></a>FR-073 | Audimax of the HSG | The player walks through the hall of the main building 01 and a passage into the foyer of the library building 09 and into the Audimax 09-010, built after photos and the values of [hsg-interior.md](assets/sources/hsg-interior.md). Art works are plain placeholders, upper floors are closed. Checks: [details](#proposed-fr-073). Confirmed by Adrian on 2 January 2027. | Shall | S-01 | UC-05, UC-10 |
| <a id="fr-074"></a>FR-074 | Mission «Management-Seminar an der HSG» | After the training at Espenmoos. The player gets rid of the sales guy in front of the Audimax without signing anything and repairs the beamer. Then Martullo-Blocher, a marked parody, starts the seminar. The rules of FR-058 apply. Checks: [details](#proposed-fr-074). Confirmed by Adrian on 2 January 2027. | Shall | S-01 | UC-10 |
| <a id="fr-075"></a>FR-075 | Mission «Bsuech bim Pipo» | The player visits Pipo and brings him his lost binoculars. | Should | S-01 | UC-10 |
| <a id="fr-076"></a>FR-076 | Mission «Uf a s OpenAir» | The player goes to the OpenAir (FR-083) and finds the lost things of a tent neighbour. Checks: [detail](#proposed-fr-083-mission). | Should | S-01 | UC-09, UC-10 |
| <a id="fr-077"></a>FR-077 | Mission «Söilirenne» | At the Olma (FR-064) the player cheers a piglet to the finish. There are no bets with money. Checks: [detail](#proposed-fr-077). | Should | S-01 | UC-09, UC-10 |
| <a id="fr-078"></a>FR-078 | Swimming and mission «Bade i de Drei Weiere» | The player can swim in the ponds of Drei Weieren and get out at the jetties and the shore. Nobody can drown. In the mission the player swims a round. | Should | S-01 | UC-01, UC-10 |
| <a id="fr-079"></a>FR-079 | Camera | The phone has a camera. The player takes photos with it and looks at the last ones. They stay on the device. | Should | S-01 | UC-01, UC-10 |
| <a id="fr-080"></a>FR-080 | Mission «D Rega landet» | With Pipo on the roof of Kantonsspital the player photographs the Rega (FR-047) while it lands. The photo counts if the helicopter is well in the picture. | Should | S-01 | UC-10 |
| <a id="fr-081"></a>FR-081 | Mission «Ziitreis 1910» | The Textilmuseum misses a valuable embroidery. The player goes to 1910, follows clues at the same places in both eras and returns it in 2027. The story is marked as invented, facts about the embroidery age have a source. | Should | S-01 | UC-04, UC-10 |
| <a id="fr-082"></a>FR-082 | Mission «Probetraining im Espenmoos» | In the training of FR-070 the player scores three goals. Checks: [detail](#proposed-fr-082). | Should | S-01 | UC-10 |
| <a id="fr-083"></a>FR-083 | OpenAir St. Gallen | In the Sittertobel there are a stage, tents, food stands and a crowd. Invented bands play music generated in the game (FR-067). Real bands, logos and recordings are not used. Checks: [detail](#proposed-fr-083). | Should | S-01 | UC-09 |
| <a id="fr-084"></a>FR-084 | The man with the dog | A friendly homeless man with a dog appears mainly at the station and at Marktplatz and asks once per visit «Hoi, hettsch mer vilicht füf Stutz?». Whatever the answer, he stays kind and is never the butt of a joke. Checks [below](#proposed-fr-084). | Should | S-01 | UC-01 |
| <a id="fr-086"></a>FR-086 | Schützengarten truck | In 2027 a delivery truck of the Brauerei Schützengarten passes the player now and then in the normal traffic. | Should | S-01 | UC-01 |
| <a id="fr-085"></a>FR-085 | Passages through houses | In the old town and the abbey district the player can walk through the small passages through and under houses, for example between Marktplatz and Neugasse and at the Klosterhof. Checks in [Changes in detail](#proposed-fr-085). | Should | S-01 | UC-01 |
| <a id="fr-087"></a>FR-087 | Buses as in reality | Buses look like those of today, with see-through windows and an interior. They can only be boarded while they stand. Checks: [details](#proposed-fr-087). Confirmed by Adrian on 2 January 2027. | Shall | S-01 | UC-02 |
| <a id="fr-088"></a>FR-088 | Trains as in reality | The Appenzeller Bahn and the trains of SBB, Thurbo and SOB at the station look like those of today, with see-through windows and seats. Checks: [details](#proposed-fr-088). Confirmed by Adrian on 2 January 2027. | Shall | S-01 | UC-02, UC-05 |
| <a id="fr-090"></a>FR-090 | Rega flight with Pipo | The player calls the Rega by phone or starts it at Kantonsspital, flies it over the city and takes Pipo along, also as a mission. Checks: [details](#proposed-fr-090). Confirmed by Adrian on 2 January 2027. | Should | S-01 | UC-01, UC-10 |
| <a id="fr-092"></a>FR-092 | Loading screen at the start place | After the choice of the start place, a loading screen with a picture of the place, real progress and a St. Gallen saying stays until the surroundings are built. Checks: [detail](#proposed-fr-092). | Should | S-01 | UC-01 |
| <a id="fr-093"></a>FR-093 | Swimming and wading | Where there is water, the figure swims if it is deep and wades if it is shallow. Nobody can drown. Extends FR-078 to all waters, in both years. Checks: [detail](#proposed-fr-093). | Should | S-01 | UC-01 |
| <a id="fr-094"></a>FR-094 | Natural ambient sounds | City and vehicles sound natural through recordings that fit the place, the distance and the speed. Checks: [detail](#proposed-fr-094). | Should | S-01 | UC-01, UC-02 |
| <a id="fr-096"></a>FR-096 | More ambient sounds | Footsteps that fit the ground, echo in narrow places and typical sounds of St. Gallen add to [FR-094](#proposed-fr-094). Checks: [detail](#proposed-fr-096). | Could | S-01 | UC-01 |
| <a id="fr-095"></a>FR-095 | Fast first load | At the first visit a loading screen is visible at once and the player can walk sooner, on PC and phone. Checks: [detail](#proposed-fr-095). | Should | S-02 | UC-01 |
| <a id="fr-097"></a>FR-097 | Start screen tells who and where | The start screen says who each figure is instead of how it looks, and what there is at each start place. Checks: [detail](#proposed-fr-097). Confirmed by Adrian on 2 January 2027. | Should | S-01 | UC-01 |
| <a id="fr-098"></a>FR-098 | Running match at the stadium | Whoever goes to the stadium finds a running game of FC St. Gallen in front of full stands. Checks: [detail](#proposed-fr-098). Confirmed by Adrian on 2 January 2027. | Should | S-01 | UC-01 |
| <a id="fr-101"></a>FR-101 | Frame rate control | In the settings the player can limit the pictures per second and show the real rate, to try out which difference is noticeable. Checks: [detail](#proposed-fr-101). | Should | S-01 | UC-01 |
| <a id="fr-103"></a>FR-103 | Choose the season | Later, the player chooses spring, summer (default), autumn or winter in the settings. Checks: [detail](#proposed-fr-103). | Could | S-01 | UC-08 |
| <a id="fr-102"></a>FR-102 | Hungry guest at the sausage stand | A friendly regular at Wurst-Trudi's stand on Marktplatz asks «Hets no Würst?» when the player comes near, and Trudi answers. Checks: [detail](#proposed-fr-102). | Could | S-01 | UC-01 |
| <a id="fr-113"></a>FR-113 | Street musician at Bärenplatz | An invented street musician plays Swiss folk tunes at Bärenplatz, passers-by listen, and he greets whoever stays. Checks: [detail](#proposed-fr-113). | Could | S-01 | UC-01 |
| <a id="fr-121"></a>FR-121 | Buses and cars honk | A bus or car that has to wait because the player stands in front of it honks clearly. Checks: [detail](#proposed-fr-121). | Should | S-01 | UC-01 |
| <a id="fr-123"></a>FR-123 | Balkan musician at the Vadian monument | A second invented street musician plays Balkan music on a clarinet in front of the Vadian monument. Checks: [detail](#proposed-fr-123). | Could | S-01 | UC-01 |
| <a id="fr-129"></a>FR-129 | Small parks at the station | In 2027 Leonhardspärkli, Kornhausplatz and Bahnhofpärkli are quiet green places with a fountain, benches, people and ice cream. Checks: [detail](#proposed-fr-129). | Could | S-01 | UC-01 |
| <a id="fr-107"></a>FR-107 | Mission «Uf a d Olma» | A phone call invites the player to the OLMA, and accepting it switches the event on. Checks: [detail](#proposed-fr-107). | Should | S-01 | UC-09, UC-10 |
| <a id="fr-104"></a>FR-104 | Plants and animals of St. Gallen | In 2027 the trees, bushes, flowers and animals fit the place, as in St. Gallen. Checks: [detail](#proposed-fr-104). | Could | S-01 | UC-01 |
| <a id="fr-106"></a>FR-106 | Natural grass | Lawns and meadows look natural, with blades, flowers and patches near the player. Checks: [detail](#proposed-fr-106). | Could | S-01 | UC-01 |
| <a id="fr-109"></a>FR-109 | Ride the Mühleggbahn | In 2027 the player rides the funicular from the old town to St. Georgen and back and visits the kiosk at the upper station. Checks: [detail](#proposed-fr-109). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-108"></a>FR-108 | Murmur, Drei Weieren and organ | Where people stand, a quiet murmur is heard. At Drei Weieren there are music from loudspeakers, splashing and far laughter. Near St. Laurenzen an organ is heard. Checks: [detail](#proposed-fr-108). | Could | S-01 | UC-01 |
| <a id="fr-114"></a>FR-114 | Logo of the game | The game has its own logo: on the start screen, on the loading screens, as browser and app icon and in the README. Checks: [detail](#proposed-fr-114). | Could | S-01 | UC-01 |
| <a id="fr-115"></a>FR-115 | Grabenhalle alive outside | The Grabenhalle looks like the real one, there are always many people in front of it and muffled music is heard. Checks in [detail](#proposed-fr-115). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-118"></a>FR-118 | Walk into buildings | Later: a list of buildings the player can walk into, see [list](#proposed-fr-118). | Could | S-01 | UC-05 |
| <a id="fr-105"></a>FR-105 | Displays, signs and posters | In 2027 the departure boards show the buses and trains that really come in the game, map, tasks, hints and buttons look alike and are easy to read, and the city has invented posters. Three parts, each built on its own. Checks: [detail](#proposed-fr-105). | Should | S-01 | UC-01, UC-02 |
| <a id="fr-120"></a>FR-120 | Continue after a reload | After the page is reloaded, the player stands where they were, without the start screen. Checks: [detail](#proposed-fr-120). | Should | S-01 | UC-01 |
| <a id="fr-127"></a>FR-127 | Simple touch controls | On a phone the joystick, at most three buttons and one menu button are enough, and nothing covers the figure. Checks: [detail](#proposed-fr-127). | Should | S-01 | UC-01 to UC-07 |
| <a id="fr-130"></a>FR-130 | Station as in reality | In 2027 the platforms, the Bahnhofplatz and the buildings around the station look close to the real ones, also from a few metres away. Checks: [detail](#proposed-fr-130). | Should | S-01 | UC-01 |
| <a id="fr-131"></a>FR-131 | Hotspots as in reality | In 2027 the best known places of the city centre get the details that make them recognisable from nearby. Checks: [detail](#proposed-fr-131). | Should | S-01 | UC-01 |
| <a id="fr-137"></a>FR-137 | Market crier, chestnut seller and Pipo's greeting | In 2027 Pipo greets at every start of the game. A Magenbrot crier and a chestnut seller are postponed. Checks: [detail](#proposed-fr-137). | Could | S-01 | UC-01 |
| <a id="fr-136"></a>FR-136 | Museum quarter as in reality | In 2027 the Kantonsschule am Burggraben, the theatre, the Tonhalle, the museums and the Stadtpark look close to the real ones, also from a few metres away. Checks: [detail](#proposed-fr-136). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-138"></a>FR-138 | Olma grounds on a normal day | In 2027 the Olma grounds look as they do outside the fair: halls, forecourts, paths, trees, fences and signs, without people or stalls. Checks: [detail](#proposed-fr-138). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-133"></a>FR-133 | Haus des Döners | In 2027 the player walks into the Haus des Döners at Spisergasse 41, orders a Döner from an always cheerful man who calls everybody «Chef», and eats it. Checks: [detail](#proposed-fr-133). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-132"></a>FR-132 | Berit Sitterstadion as in reality | The stadium with its new name and its surroundings look like the real ones: base with terrace, stands, solar roof, lettering, forecourt, IKEA, bridges and streets. Checks: [detail](#proposed-fr-132). | Should | S-01 | UC-01, UC-05 |
| <a id="fr-134"></a>FR-134 | Lived-in facades | In 2027 plastered fronts look used: rough plaster, light stains, shutters, flower boxes and light behind single windows. Checks: [detail](#proposed-fr-134). | Should | S-01 | UC-01 |

## Non Functional Requirements

| ID | Name | Description | Weight | Stakeholder |
|---|---|---|---|---|
| <a id="nfr-001"></a>NFR-001 | Smooth on PC | On a PC with a dedicated graphics card the game runs in Full HD with at least 60 frames per second. | Should | S-02 |
| <a id="nfr-002"></a>NFR-002 | Smooth on phone | On a current mid-range phone the game runs at the quality level low with at least 30 frames per second. | Should | S-02 |
| <a id="nfr-003"></a>NFR-003 | Fast start | With a 50 Mbit/s connection the player can start walking after 10 seconds at most. | Should | S-02 |
| <a id="nfr-004"></a>NFR-004 | No installation | The game runs in current versions of Chrome, Firefox, Safari and Edge. | Shall | S-02 |
| <a id="nfr-005"></a>NFR-005 | Clarified rights | Source and licence are documented for every image and data set used. | Shall | S-04 |
| <a id="nfr-006"></a>NFR-006 | Originality | Characters, icons, controls and music are not taken from an existing game. Music is our own or freely licensed. | Shall | S-01 |
| <a id="nfr-007"></a>NFR-007 | Maintainability | Program, data, images and documentation with its sources are stored in separate folders. The program is divided by domain, and settings such as the quality levels are defined in one place only. | Shall | S-01 |
| <a id="nfr-008"></a>NFR-008 | Privacy | The game collects no personal data and loads nothing from third-party servers during play. | Shall | S-02 |
| <a id="nfr-009"></a>NFR-009 | Clean code in three layers | Data, logic and user interface are separate. Content such as shops, signs, colours, lines, sizes and positions is stored in files with named fields in `src/content/`, not in the program. Functions are small and have one task, names are English and say what they mean, there are no unexplained numbers, duplicates or dead code. The code is strict TypeScript in ES modules without global variables. Types, linter, dependency rules, content files and unit tests of the logic are checked by one command, and a violation stops the build. The structure is in [plan-005](plan/plan-005-code-structure.md), the rules are in the [architecture](software-architecture-specification.md#code-rules). | Shall | S-01 |
| <a id="nfr-010"></a>NFR-010 | Repeatable tests | Every new or changed part brings its tests with it. Unit tests check the logic, scripts in the browser check start, hotspots, playing, continuing after an interruption, pictures, memory and frame rate on PC and phone. One command runs all of them or a single place and prints only failures. | Shall | S-01 |
| <a id="nfr-011"></a>NFR-011 | No interruption on phones | On a phone the game uses at most 850 MB for textures, shapes, painted pictures and scripts together, also after many jumps. If the browser still throws the page away, the game goes on at the last place. | Shall | S-02 |
| <a id="nfr-012"></a>NFR-012 | Missions as content | A new mission made of known kinds of steps is only content: a JSON entry with a checked schema, no new program code. | Shall | S-03 |
| <a id="nfr-013"></a>NFR-013 | Years kept apart | In 2027 nothing of 1910 exists and in 1910 nothing of 2027: no phone, scooter, car, radio, shop, person, hotspot or start place of the other year. Every year is its own module with its own content, the program never asks for the year. An automatic test per year reports anything that belongs to the other one. | Shall | S-01, S-03 |
| <a id="nfr-014"></a>NFR-014 | New things easy to add | A shop, sentence, phone contact, stand, vehicle or place can be added by following one short guide per kind: exact files, one complete example, the allowed values. Adrian and Claude write the finished specification with all texts and values, a small local model such as Glimmer 1.5 only builds it. One command checks the result and says in plain words what is wrong and in which file. Requirements, decisions and plans have templates. | Shall | S-03 |

## <a id="characters"></a>Characters

The figures of the game are described in [characters.md](characters.md), an appendix to this document and binding like it. A profile says who a figure is and how it looks, sounds and behaves. What happens in the game stays in the requirement. Each year has its own cast ([ADR 0020](adr/0020-one-module-per-year.md)). New figures follow the [guide for new characters](guides/adding-a-character.md).

| Figure | Role | Year | Requirements | Profile |
|---|---|---|---|---|
| Saba | Player character | 2027 | FR-049, FR-013 | [Saba](characters.md#saba) |
| Ueli | Player character | 2027 | FR-049 | [Ueli](characters.md#ueli) |
| Pipo | Rega spotter, phone contact | 2027 | FR-052, FR-069, FR-075, FR-080, FR-137 | [Pipo](characters.md#pipo) |
| Wurst-Trudi | Bratwurst seller, phone contact | 2027 | FR-068, FR-069 | [Wurst-Trudi](characters.md#wurst-trudi) |
| Walti | Regular at the sausage stand | 2027 | [FR-102](#fr-102) | [Profile](characters.md#walti) |
| The Döner man | Serves at the Haus des Döners | 2027 | [FR-133](#fr-133) | [Profile](characters.md#doener-man) |
| The man with the «Stutz» | Passer-by | 2027 | FR-053 | [Profile](characters.md#the-man-with-the-stutz) |
| The man with the dog | Homeless man, planned | 2027 | [FR-084](#fr-084) | [Profile](characters.md#the-man-with-the-dog) |
| Sales guy | Parody, phone contact | 2027 | FR-058, FR-069, FR-074 | [Sales guy](characters.md#sales-guy) |
| Jakob | Boaster | 2027 | FR-058, FR-074 | [Jakob](characters.md#jakob) |
| Lecturer | Parody | 2027 | FR-058, FR-074 | [Lecturer](characters.md#lecturer) |
| Business students | Background figures | 2027 | FR-058 | [Profile](characters.md#business-students) |
| Students from Germany | Background figures, planned | 2027 | FR-074 | [Profile](characters.md#students-from-germany) |
| Beat Breu | Parody, phone contact | 2027 | FR-069 | [Beat Breu](characters.md#beat-breu) |
| Tranquillo Barnetta | Parody | 2027 | FR-070, FR-082 | [Barnetta](characters.md#tranquillo-barnetta) |
| Marc Zellweger | Parody | 2027 | FR-070, FR-082 | [Zellweger](characters.md#marc-zellweger) |
| none yet | | 1910 | | |

## Changes in detail

Nothing here is built before Adrian has confirmed it. Each one has its own status.

### <a id="proposed-fr-089"></a>FR-089 Nicer details with pictures and models

Status: **Confirmed** by Adrian on 2 January 2027. Order of work in [plan-010](plan/plan-010-models-and-pictures.md), decision in [ADR 0021](adr/0021-models-with-picture-textures.md).

Why: buses, people and other details should look better and be easy to add. Today they are made of plain coloured shapes in the program. The detail comes mainly from pictures. What buses and trains must look like is in FR-087 and FR-088 ([pull request 39](https://github.com/brandadrian/oryn-ai-portal/pull/39)), the figures are described in [pull request 32](https://github.com/brandadrian/oryn-ai-portal/pull/32). This requirement only says how they are built in.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | A vehicle or figure can be a model file (shape) with one picture file (paint, lettering, clothes), named by one entry in the content of its year. A new look of a known shape is only a new picture and an entry, no program code ([NFR-014](#nfr-014)). | A second bus look is added without program code |
| 2 | A guide says how to add one, with the template of the picture, the allowed sizes and one example. The content check names a missing file or a wrong value. | Content check with a broken entry |
| 3 | Glass and paint reflect the sky, shadows are soft and colours keep their contrast, on the levels good and medium. | Pictures of the same six places before and after, Adrian compares |
| 4 | People near the player have joints and walk smoothly, with differences in clothes, hair and height. Far away the simple figure stays. | Picture, Adrian plays |
| 5 | Until a model is loaded, or if it is missing, the present shape is shown. The start is not slower ([NFR-003](#nfr-003)) and all model and picture files together are at most 8 MB. | Browser test with a removed file, size of the folder |
| 6 | Each quality level has its own values: picture size, number of detailed figures and vehicles, reflections. Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` before and after |
| 7 | Every picture and model is an own photo, self-made or CC0, and listed with its source. No recognisable face or real number plate. Logos only as drawn by the game. | Review of the change against the list ([NFR-005](#nfr-005)) |
| 8 | Models and pictures belong to one year. 2027 never uses a file of 1910 and the other way round ([NFR-013](#nfr-013)). | Test of the years |

#### Additions: light first, then people

Status: points 9 to 13, the new order and the Marktplatz as the sample square are **Confirmed** by Adrian on 2 January 2027.

| # | Requirement | Checked by |
|---:|---|---|
| 9 | Light and colours: one clear sun with one direction of shadows, soft shadow edges on good and medium, calm and natural colours without burnt-out or pure black areas. | Pictures of the six places of the speed test before and after, Adrian compares |
| 10 | People have real proportions (head about one seventh to one eighth of the height of an adult), folds in their clothes, a relaxed standing pose and natural walking without sliding feet. They are built on a free base body with a skeleton. | Picture from the front and the side, Adrian watches them walk |
| 11 | Surfaces: asphalt and paving slabs have a fine grain, trees have crowns of real leaf shapes, glass and paint each reflect in their own way. | Pictures from close and far |
| 12 | Small things on the squares, only where they exist in St. Gallen: overhead wires, masts, stop signs with readable line numbers and names, kerbs, rails. | Pictures next to own photos or the map data, Adrian compares |
| 13 | Points 9 to 12 keep the limits of the speed test (at least 50 frames per second; at most 1800 draw calls and 3.5 million triangles on PC, 1200 and 1.8 million on the phone) and of [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` after each stage |

The first sample is one square with the new light and a few new people. The MAN standard bus follows after it.

Not part of this: gameplay, map, traffic rules, missions, and photos on the fronts of houses.

### Open questions for FR-089

Decided by Adrian on 2 January 2027 as proposed.

| # | Question | Decision |
|---:|---|---|
| 1 | Does «mainly with pictures» mean: simple clean shapes, with the details painted on them as pictures? | Yes. Shape stays real where pictures cannot do it: outline, glass, interior, wheels, collectors, arms and legs |
| 2 | Where do the pictures come from? | Own photos of Adrian for the buses, painted by a script where no photo exists, CC0 for people |
| 3 | What is the first sample? | Changed on 2 January 2027: one square with new light and new people first, then the MAN standard bus. Everything else only after Adrian likes it |

### <a id="proposed-fr-069"></a>FR-069 Phone always in sight

Status: **Confirmed** by Adrian on 2 January 2027.

Why: everybody should see at once that there is a phone and that it can be used.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | During the whole game, also in a vehicle, the phone looks out at the right edge of the picture. At least 44 pixels of its width can be seen, with the time and a green receiver on it. | Picture and measurement on PC and phone, upright and sideways |
| 2 | On a PC the key C stands on it. On a phone it does not. | Picture |
| 3 | A click, a tap or the key C takes it out completely. Putting it away brings it back to the edge. | Browser test |
| 4 | It covers no button, not the joystick, no map and no text. | The test compares the areas of all controls |
| 5 | It replaces the round green phone button. | Picture |
| 6 | It is hidden while the large map or a menu is open. In 1910 it does not exist. | Browser test, test of the years |

### <a id="proposed-fr-069-bottom-right"></a>FR-069 Phone at the bottom right, operated with the arrow keys (change)

Status: **Confirmed** by Adrian on 2 January 2027. Built after the conversion of [plan-005](plan/plan-005-code-structure.md). Where it differs from the version above, this one applies.

Why: Adrian wants the phone at the bottom right and taken out and operated with the arrow keys. Look, icons and sounds stay our own ([NFR-006](#nfr-006)).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | On a PC the pocket phone looks out of the bottom edge at the bottom right, at least 44 pixels high, with the key C and an arrow up on it. | Picture and measurement |
| 2 | On a phone it looks out at the right edge just above the joystick, because the joystick is in the corner. A tap takes it out. | Picture and measurement, upright and sideways |
| 3 | Arrow up or C takes the phone out. It slides up from below at the bottom right. | Browser test |
| 4 | While it is out, the arrow keys choose, Enter confirms, Backspace or Escape goes one step back and on the first screen puts it away. C puts it away at once. | Browser test |
| 5 | The player walks and drives with W A S D only. The arrow keys move neither figure nor vehicle, and the walking goes on while the phone is out. The overview of the keys says so. | Browser test, unit test of the content |
| 6 | Pocket phone and open phone cover no button, not the joystick, no map and no text, also not the help line at the bottom right of a narrow PC window. | The test compares the areas of all controls |
| 7 | All other controls stay as they are. | Existing browser tests |

### <a id="proposed-fr-070"></a>FR-070 Play along at Espenmoos

Status: **Built**, waits for Adrian's look in the preview. Confirmed by Adrian on 2 January 2027 as a simpler version. Results: [plan-006](plan/plan-006-missions.md#mission-training). He played the first version in the preview: walking, looking and waiting for the ball at the same time was too complicated. That version does not go live.

Why: one fixed view, aim, shoot. Nothing else to understand.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Whoever comes on foot within 15 metres of the goal or of Barnetta is asked «Mitspielen?» by Barnetta or Zellweger, whoever is nearer. The figure speaks the question, with its name and the answers «Ja» and «Nein» on the screen. It comes once per visit. | Browser test |
| 2 | After «Ja» the game changes to a fixed view from behind the ball towards the goal. The camera does not move and the player does not walk. Goal, goalkeeper and ball are completely visible on a PC and on a phone, upright and sideways. | Browser test, picture |
| 3 | A target circle in the goal shows where the shot goes. On a PC the mouse moves it and a click shoots, or the arrow keys move it and the space bar shoots. On a phone a tap shoots to the place tapped. | Browser test on PC and phone |
| 4 | There is no power and no time limit. The ball flies to the target. A tap beside the goal counts as the nearest place inside the frame. | Unit test |
| 5 | Zellweger dives and saves some shots, more often in the middle and seldom in the corners. Over the whole goal 50 to 75 % of the shots score. | Unit test with 1000 shots |
| 6 | After the shot the next ball is ready within 4 seconds, passed by Barnetta. The player does nothing for it. | Unit test, browser test |
| 7 | The number of goals stands large on the screen, for example «2 von 3 Goal». After every shot «Goal!», «Gehalten!» or «Pfosten!» appears. | Browser test, picture |
| 8 | The button «Aufhören» and the key Escape end the training at any time. After that, and after the third goal, the player stands at the pitch and all normal keys, buttons and the camera are back. | Browser test |
| 9 | While training, all other controls are hidden: joystick, buttons, maps, help line. | Picture, browser test |
| 10 | After «Nein» the two practise alone. Nobody passes the ball to the player. | Browser test |

### <a id="proposed-fr-082"></a>FR-082 Mission «Probetraining im Espenmoos»

Status: **Confirmed** by Adrian on 2 January 2027. Rows 4 to 6 changed on the same day together with the simpler FR-070. Built, results: [plan-006](plan/plan-006-missions.md#mission-training).

Why: the first mission in the phone, and the pattern for all others. It uses the fixed view of FR-070.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The app «Aufträge» shows «Probetraining im Espenmoos» from the first start, with the sender Tranquillo Barnetta, one sentence on what to do, and the state: open, running or done. | Browser test |
| 2 | It is started in the app or with «Ja» at the pitch. Both lead to the same game. | Browser test of both ways |
| 3 | At the start in the app the phone asks «Direkt hin» or «Selber hingehen». «Direkt hin» puts the player at the edge of the pitch. After «Selber hingehen», one sentence on the screen says where to go, and a signpost with the distance and a mark on both maps lead to the pitch. | Browser test, picture |
| 4 | There are no rounds and no number of passes. The screen shows only the goals, for example «2 von 3 Goal». | Browser test |
| 5 | With three goals the mission is done: Barnetta says so, and the app shows a tick. Misses cost nothing. | Unit test, browser test |
| 6 | «Aufhören», Escape and the app stop the training at any time, the mission stays open. | Browser test |
| 7 | The state is kept after a reload. | Browser test |
| 8 | A finished mission can be played again. | Browser test |
| 9 | Title, sentences, place, number of goals are content in `missions.json`. Another mission made of the same kinds of steps needs no program code ([NFR-012](#nfr-012)). | Unit test with an invented mission |

The other missions of [plan-006](plan/plan-006-missions.md) are not part of this.

### Decisions

Adrian confirmed on 2 January 2027: the phone is also at the edge while driving, the mission is there from the start, and its reward is praise and a tick.

### <a id="proposed-fr-073"></a>FR-073 Audimax of the HSG (new version)

Status: **Confirmed** by Adrian on 2 January 2027, the short text is in the table above. The checks below stay here until the plan is done.

Why: Adrian wants the university as real as possible. The research in [hsg-interior.md](assets/sources/hsg-interior.md) shows that the Audimax is not in the main building but in the library building (room 09-010, 642 seats). This version replaces the «lecture hall» of the table above. Values marked there as estimates may change once own photos exist.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The player can walk into the main building 01 through its door on the side of the terrace, and into the library building 09 through its sliding door. Going out the same way puts them outside in front of that door. | Browser test, both doors |
| 2 | The entrance hall of the main building has raw board-marked concrete, square columns, a grey polished stone floor, the angular stair with dark treads, massive parapets, red-brown handrails and small wooden light boxes, the floating concrete body in the middle, a square skylight, the info desk and the cafeteria, with the values of the source file. The stair can be climbed to the first landing. | Picture next to Adrian's photo P0b and photo P1, browser test |
| 3 | A passage leads from the hall to the foyer of the library building. Green signs «Audimax 09-010» with an arrow show the way at every turn. | Browser test, picture |
| 4 | The foyer of the library building is bright and low, with concrete ribs on the ceiling, a radial floor, round columns, the cafeteria in a window niche with a long bench, and the curved rear wall of the Audimax with the cloakroom under it. | Picture next to photo P7 |
| 5 | The Audimax is a quarter circle with rising curved rows around a low stage and a raised gallery at the back, two aisles with steps, grey desks with a light wooden edge, shell chairs of light wood, about 650 seats, a ceiling of wooden slats between concrete beams with round downlights, a lighting truss, board-marked concrete walls, a band of windows behind the gallery, a wooden lectern with the white sign of the university, three screens side by side with a dark curtain below. Sizes and colours as in the source file. | Picture next to Adrian's photo P0 and photo P8, count of seats 620 to 680 |
| 6 | The player can walk up and down both aisles and along every row and stand at the lectern. No wall, desk or step can be walked through, nobody falls out of the room. | Browser test along every wall |
| 7 | At the places of the art works listed in the source file there is no copy of any work. A spot stays plain or gets a neutral placeholder without motif. | Picture check against the list |
| 8 | All sizes, colours, texts of signs and positions of the rooms are in one content file, so that they can be changed without program code ([NFR-014](#nfr-014)). | Unit test: a changed value changes the room |
| 9 | The rooms are loaded when the player enters and removed when they leave ([NFR-011](#nfr-011)). | Enter and leave ten times, memory stays the same |
| 10 | The info menu names the photos that were looked at, as for the other places. | Picture |

### <a id="proposed-fr-074"></a>FR-074 Mission «Management-Seminar an der HSG» (new version)

Status: **Confirmed** by Adrian on 2 January 2027, the short text is in the table above. The checks below stay here until the plan is done.

Why: the mission now plays in the real Audimax, comes after the training at Espenmoos, and the sales guy stands in front of the door. Replaces the text of the table above.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The mission arrives when «Probetraining im Espenmoos» ([FR-082](#proposed-fr-082)) is done. The seminar office calls with the text of the mission. | Browser test, unit test of `after` |
| 2 | The signpost leads to the door of the main building 01, then through the hall and the passage to the Audimax. | Browser test, picture |
| 3 | The sales guy stands in the foyer in front of the door of the Audimax and lets nobody through. He sells ETFs, only in general: no real fund, no real provider, no advice. He is never offended. Three rounds of answers as in [plan-007](plan/plan-007-hsg-audimax.md). No answer leads to a signature, the pen is always empty. After three clear answers he leaves for his next call, and the door opens. | Browser test of all answers, every line compared with these rules |
| 4 | During the mission Jakob and the three students stand in the foyer and talk to the player. Jakob boasts, but his stories never fit together. When the door opens they go into the Audimax and sit down. | Browser test, picture |
| 5 | The beamer is repaired in three parts: choose the right cable among four, choose the right source, turn the picture sharp. Mouse, touch and keys work. A wrong choice only shows «No signal», there is no time limit. Order and right answers change every game. | Browser test with each input, each with a wrong choice |
| 6 | When the beamer works, the screen lights up, the lecturer at the lectern starts the seminar, the students applaud, and the app shows a tick. | Browser test |
| 7 | The lecturer of the seminar in the Audimax is a parody of Magdalena Martullo-Blocher as in [FR-058](#fr-058): marked in the info menu, a plain face. She speaks English with a Swiss accent, in a freely generated voice that is clearly not her own. She only says the sentences listed in [QUELLEN.md](assets/sources/QUELLEN.md) or a harmless greeting. No politics. | Every sentence compared with the list, the voice heard by Adrian |
| 8 | After the mission the figures return to the terrace. The Audimax stays open and can be visited at any time. | Browser test |
| 9 | All texts, places and figures of the mission are content in `missions.json`. Only the game `beamer` is new program code. | Review of the change |

### Open questions for FR-073 and FR-074

Decided by Adrian on 2 January 2027 as proposed.

| # | Question | Decision |
|---:|---|---|
| 1 | Should the way lead through the famous hall of the main building, as the real way does, or straight into the library building? | Both doors work, the signpost leads through the main building |
| 2 | What stands at the places of the art works? | A plain placeholder without motif, for example a band of plain coloured tiles where Miró's frieze is, so that the wall is not empty |
| 3 | Are the upper floors of the main building walkable? | No, only up to the first landing of the stair |

### <a id="proposed-characters"></a>Character changes

Status: **Confirmed** by Adrian on 2 January 2027. Not built yet, it waits until the conversion of [plan-005](plan/plan-005-code-structure.md) is done.

Why: Adrian described the figures on 2 January 2027, see [characters.md](characters.md). Where the game differs from his description, the change is listed here. The accent of the lecturer, the ETFs of the sales guy and the stories of Jakob in the mission are already confirmed in [FR-074](#proposed-fr-074).

| # | Figure | Requirement | Change | Checked by |
|---:|---|---|---|---|
| 1 | Saba | FR-049 | The «Prcc» becomes a deep, throaty grumble with a closed mouth and lips that flutter slightly at the end, 0.5 to 1 s long, in several variants (short, long, annoyed), never the same one twice in a row. Adrian sends a recording as a model, it goes into the repository only with his permission. | Listening, unit test of the order |
| 2 | Ueli | FR-049 | Ueli is tall and slim, about 1.88 m, with a high voice. | Picture next to Saba, listening |
| 3 | Ueli | FR-049 | Now and then he looks at his watch and says «Scho Viertel ab, gäll!» or a similar line. | Browser test |
| 4 | Pipo | FR-052 | Pipo also stands at the Rega landing place of Kantonsspital. | Browser test at the three places |
| 5 | Sales guy | FR-058 | He becomes a friendly parody of a finance influencer, with the rules of the parodies: marked «Parodie», plain face, a voice that is not the model's, invented lines, no name, no link. That he sells ETFs only in general is already confirmed in [FR-074](#proposed-fr-074). | Info menu, picture |
| 6 | Sales guy | FR-069 | «i fünf Minute» becomes «i füf Minute». | Content check |
| 7 | Jakob | FR-058 | Outside the mission too, his boasts fall apart in the picture, as in the examples of [plan-007](plan/plan-007-hsg-audimax.md#lines-of-jakob-examples): the watch has stopped, the briefcase springs open with only a sandwich inside, his yacht is a pedalo. Afterwards he says «Das isch … geplant gsi.» | Browser test |
| 8 | Beat Breu | FR-069 | Now and then he rides through the city on his bike, also without a call. | Browser test |
| 9 | Marc Zellweger | FR-070 | He has long hair. The face stays the plain one. | Picture |

### <a id="proposed-fr-064"></a>FR-064 OLMA (detail)

Status: **Proposed**, waits for Adrian's confirmation. Not built. It applies while the event «OLMA» is chosen ([FR-060](#fr-060)) and refines [FR-064](#fr-064), [FR-045](#fr-045) and the sounds of [FR-067](#fr-067). Facts, sources and measured space: [olma.md](assets/sources/olma.md). 2027 only ([NFR-013](#nfr-013)).

Why: Adrian wants the Olma fully specified before it is built. Decided by Adrian on 2 January 2027: Halle 4, 5 and the Kantonalbank Halle can be entered, with food to try in the latter, and it looks like autumn.

![Layout of the Olma in the game](assets/images/olma-layout.png)

Which building of the game is which hall is matched by eye against the official site plan and is checked in the running game before building.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The halls stand as in the plan above, each with its number on a sign. The building of the arena is replaced by an open oval with stands around sand. | Walk around, compare with the [site plan](assets/sources/olma.md#site) |
| 2 | The player can walk into Halle 4 and 5 (drinks), the St.Galler Kantonalbank Halle (food tasting) and Halle 7 (animals). The others are seen from outside, with doors, signs and flags. | Walk into each |
| 3 | Halle 7: at least 6 cows, 2 calves, 4 pigs with piglets, 4 goats and 4 sheep in clean pens with straw, water and feed. Near an animal the player can stroke it or give a kid a bottle. No animal is hurt, chased or shown for slaughter. | Walk through, Adrian listens and looks |
| 4 | Halle 4 and 5: at least 6 stalls with invented names, visitors with glasses, and a table of regulars. The player can taste cheese or apple juice. Nobody is shown drunk. | Walk through |
| 5 | Kantonalbank Halle: food stalls to try from, at least cheese, meat, milk and bread, and at least 8 stalls in all, with aisles, sellers and visitors. The player can taste at each one, and the seller says something about it. All names are invented. | Walk through, taste at each stall |
| 6 | It looks like autumn during the Olma, which only takes place in autumn: coloured and fallen leaves on the trees and ground, a lower sun and light haze, visitors in jackets. With the event ended, the look of before is back. | Look, compare with a normal day |
| 7 | Outside between the halls (F2, F3) there are at least 12 stalls: bratwurst, cheese, Magenbrot, candyfloss, cider, vegetable peeler demonstrator and farm machines. All names are invented, no logo of an exhibitor is used. | Walk, content check |
| 8 | The bratwurst stalls sell sausage with a Bürli and no mustard. Whoever asks for mustard gets an outraged answer from the seller and two bystanders. Nobody is chased or hurt. | Buy a sausage, ask for mustard |
| 9 | The fun fair is at Spelteriniplatz: a Ferris wheel, a free-fall tower, a carousel, bumper cars, a shooting booth and a children's ride. All of them move. The player can ride the Ferris wheel and get off after one turn. | Walk there, ride |
| 10 | Market stalls line the way from the fun fair along the street to the south-west entrance, at least 30 of them, and the way stays walkable. | Walk from Spelteriniplatz to the entrance |
| 11 | Visitors walk on set paths and stand at stalls ([FR-062](#fr-062)): families with pushchairs, farmers in Edelweiss shirts, some in traditional costume, children with balloons. No real person is copied. | Look, content check |
| 12 | A parade with invented groups (cows with bells, costume groups, a brass band, whip crackers, a large pig float) walks from Brühltor along Museumstrasse, Parkstrasse, Notkerstrasse and Sonnenstrasse to the grounds. It starts when the player comes near its way, and again at the earliest 5 minutes after it ends. | Watch it pass |
| 13 | Sounds are generated in the game: murmur of the crowd, cowbells, pig grunts, rides, calls of stallholders with invented sentences. No real song or recording ([FR-067](#fr-067)). | Adrian listens |
| 14 | A normal day is as fast as before ([FR-061](#fr-061)). During the event the speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | Measurement on PC and phone |

Not part of this: buying tickets, exhibitors, the opening ceremony, a guest canton with its own show, the rope park and the inside of the other halls.

### <a id="proposed-fr-077"></a>FR-077 Mission «Söilirenne» (detail)

Status: **Proposed**, waits for Adrian's confirmation. Not built. The race itself runs also without the mission. Facts: [olma.md](assets/sources/olma.md#pig-race).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Five piglets with invented names, race numbers 1 to 5 and coats in five colours wait in start boxes. | Look |
| 2 | While the player is at the arena a race starts about every 2 minutes: a horn sounds, the boxes open, the piglets run a left turn over sand and one small hurdle to a feed trough. A race lasts 20 to 40 seconds. | Watch three races |
| 3 | Any of the five can win. A piglet may stop, sniff or turn round for a moment. At the trough all of them eat. | Unit test of the race, watch |
| 4 | An invented announcer comments in speech bubbles and voice. He jokes about the race, not about people. | Adrian listens, content check |
| 5 | Without the mission the player can watch from the stands. | Browser test |
| 6 | Mission: the player picks one piglet and cheers by tapping in rhythm (key or touch). Good rhythm makes it faster, but does not guarantee the win. The mission is done when the chosen piglet finishes in the first two. Otherwise the player can try again. | Browser test on PC and phone |
| 7 | No money, no bets, no prizes in francs. | Review |

### <a id="proposed-fr-103"></a>FR-103 Choose the season

Status: **Proposed**, waits for Adrian's decision. Not built, meant for later. Independent of the OLMA, which brings its autumn with it ([FR-064](#proposed-fr-064)).

Why: Adrian named the four seasons as a possible wish on 2 January 2027.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The settings offer spring, summer, autumn and winter. Summer is the default, the choice is kept for the next visit. | Browser test |
| 2 | Spring: blossoms and light green. Summer: as today. Autumn: coloured and fallen leaves, low sun, light haze. Winter: bare trees, snow on ground and roofs, pale light. | One picture per season at the same place |
| 3 | While the OLMA is chosen it is autumn. After it ends, the chosen season is back. | Browser test |
| 4 | The speed and memory goals hold in every season ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | Measurement |

### <a id="proposed-fr-084"></a>FR-084 The man with the dog

Status: **Confirmed** by Adrian on 2 January 2027. Not built yet, it waits until the conversion of [plan-005](plan/plan-005-code-structure.md) is done.

Why: Adrian wants a friendly homeless man who asks for five francs, as a figure of his own next to the man with the «Stutz» ([FR-053](#fr-053)). His profile is in [characters.md](characters.md#the-man-with-the-dog).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | An older man with a dog appears mainly at the station and at Marktplatz. | Browser test |
| 2 | Whoever comes near is asked «Hoi, hettsch mer vilicht füf Stutz?» with the answers «Ja» and «Nein», once per visit. | Browser test |
| 3 | After «Ja» he beams, the dog wags its tail and he gives a tip about the city. After «Nein» he says «Kei Problem, en schöne Tag!». | Browser test |
| 4 | He is never pushy, does not follow the player and is never the butt of a joke. | Review of the lines |

### <a id="proposed-fr-086"></a>FR-086 Schützengarten truck in the traffic

Status: **Confirmed** by Adrian on 2 January 2027. Built after the conversion of [plan-005](plan/plan-005-code-structure.md).

Why: Adrian wants a truck of the Brauerei Schützengarten, the St. Gallen brewery founded in 1779, to pass by now and then, as in the real city. Sources are in [brewery-truck.md](assets/sources/brewery-truck.md).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | In 2027 a delivery truck of the Brauerei Schützengarten drives in the normal traffic. It follows the same rules as all other vehicles: lanes, right of way, traffic lights, gaps and collisions. | Browser test, unit test of the traffic rules with the truck |
| 2 | It is a two-axle beverage truck of about 9 metres length, 2.55 metres width and 3.6 metres height, with a cab and a box body. It is slower and steers more slowly than the van. | Picture, unit test of the values |
| 3 | Both sides of the box carry the word «Schützengarten» as large painted text, and a small line «St. Gallen seit 1779». The text is drawn by the game. No logo file and no photo of the brewery is used. | Picture |
| 4 | Colours and layout of the truck follow a photo of a real Schützengarten truck (see decision 1). Until then it is white with dark lettering. | Picture next to the photo |
| 5 | On average one truck passes the player about every 3 minutes of play, at most one is in sight at the same time. On foot, on the scooter and in the car. | Browser test: count over 15 minutes, 3 to 8 passes |
| 6 | It has a deep engine sound and a horn like the bus. | Heard by Adrian |
| 7 | In 1910 it does not exist ([NFR-013](#nfr-013)). | Test of the years |
| 8 | Size, speed, colours, texts and frequency are content in `road-vehicles.json` and `road-traffic.json`, not program code ([NFR-014](#nfr-014)). | Review of the change, unit test: a changed value changes the truck |

Not part of this: the truck stops and unloads crates at restaurants, the historical Saurer of 1917, horse carts of the brewery in 1910. These go to [ideas](ideas/README.md) if Adrian wants them.

### Decisions for FR-086

Adrian confirmed on 2 January 2027 as proposed.

| # | Question | Decision |
|---:|---|---|
| 1 | How does a truck of today really look? No free photo of the current fleet was found, only that about 50 vehicles deliver every day. | White with dark lettering until there is a photo of one truck (point 4) |
| 2 | How often should it come? | About every 3 minutes near the player, at most one in sight (point 5) |
| 3 | Only driving, or also stopping at restaurants to unload? | Only driving for now, unloading is an idea for later |

### <a id="proposed-fr-085"></a>FR-085 Passages through houses

Status: **Confirmed** by Adrian on 2 January 2027. Built after [plan-005](plan/plan-005-code-structure.md), the training at Espenmoos and the HSG, see [plan-008](plan/plan-008-passages.md).

Why: Adrian wants to walk through the small passages of the city, as people do in the real St. Gallen. The letters mean the passages of [passages.md](assets/sources/passages.md).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | On foot the player can walk through the passages A to I in both directions, from street to street or square. | Browser test per passage and direction |
| 2 | The Karlstor (K) stays open. | Browser test |
| 3 | Each end shows an opening in the facade with an arch or lintel. Inside there are floor, side walls and ceiling, nobody looks into an empty house. | Pictures of both ends and from inside |
| 4 | A passage is at least 2.2 m wide and 2.8 m high in the game. Its side walls cannot be walked through and nobody gets stuck. | Browser test along both walls |
| 5 | Vehicles and scooters cannot drive in. | Browser test |
| 6 | Shop signs and shop windows of the houses stay. None is cut by an opening. | Picture comparison before and after |
| 7 | Place, width, height and shape of every passage are content in one file, a new passage needs no program code ([NFR-014](#nfr-014)). | Unit test with an invented passage |

Not part of this: underground passages, corridors inside shops, houses as rooms to enter.

#### Decisions

Decided by Adrian on 2 January 2027 as proposed.

| # | Question | Decision |
|---:|---|---|
| 1 | Are A to I and K the passages meant, or is one missing? | These. A missing one is added when Adrian names or photographs it |
| 2 | On foot only? | Yes, no scooter and no car |
| 3 | Shop corridors between Neugasse and Hinterlauben too? | No, they belong to shops |

### <a id="proposed-fr-087"></a>FR-087 Buses as in reality

Status: **Confirmed** by Adrian on 2 January 2027. Built after the conversion of rail and bus in [plan-005](plan/plan-005-code-structure.md), see [plan-009](plan/plan-009-vehicles.md).

Why: the buses should look better and more real. Only 2027. Extends [FR-035](#fr-035) to [FR-037](#fr-037). The electric buses ordered for mid-2028 are not part of the game. Types and sources are in [vehicles-2027.md](assets/sources/vehicles-2027.md).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Articulated and double-articulated trolleybuses look like the Hess lighTram of today: rounded front and roof, one large curved windscreen, dark window band down low, red stripe, covered roof, LED head and tail lights. | Picture next to the photos, Adrian compares |
| 2 | Their two current collectors stand up to the overhead wire, with red and white poles. | Picture |
| 3 | The standard bus looks like the MAN Lion's City and the yellow bus like a PostAuto, each with its own front and lights. | Picture next to the photos |
| 4 | All windows and door windows are see-through tinted glass with a light reflection. | Picture: the street behind can be seen through the bus |
| 5 | Inside there are floor, ceiling with light, seats, handrails, the driver's place with a driver and a few passengers. No one of them sticks out of the bus. | Picture from outside on both sides |
| 6 | Wheels have tyre, rim and wheel arch and turn while driving. Doors open at stops and show the inside. | Browser test, picture |
| 7 | On a PC everything is shown near the player. On a phone and far away a simpler form is used without handrails and passengers. Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` before and after |
| 8 | No foreign picture or logo file is added. Names are written by the game. | Review of the change |
| 9 | A bus can only be boarded while it stands, as a passenger and to take the wheel. While it drives, no button to get on is shown. | Browser test with a driving and a standing bus |
| 10 | While riding along, the player can sit inside on a seat and look out through the windows. This is a second view next to the outside view and the view from the front. | Browser test, picture |

### <a id="proposed-fr-088"></a>FR-088 Appenzeller Bahn and trains at the station as in reality

Status: **Confirmed** by Adrian on 2 January 2027. Built after FR-087 and the conversion of rail and station in [plan-005](plan/plan-005-code-structure.md).

Why: the trains should be as real as the buses. Today the Appenzeller Bahn already has glass and simple seats, the two trains at the station are plain boxes with painted windows. Only 2027. Extends [FR-046](#fr-046) and [FR-050](#fr-050).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The Appenzeller Bahn looks like the Stadler Tango of today outside: front, windows, doors, roof, current collector, joints. | Picture next to photos, Adrian compares |
| 2 | Inside it has seats, handrails, lights, a driver and a few passengers behind see-through glass. | Picture |
| 3 | The long-distance train at the station is the double-deck SBB FV-Dosto of line IC1: white with red doors, two rows of windows, rounded head. | Picture next to photos |
| 4 | The regional train is a Thurbo GTW with its short drive unit in the middle part. | Picture next to photos |
| 5 | A copper-coloured SOB Traverso stands at a third track. | Picture next to the photo of the station hall |
| 6 | All three have see-through windows with seats behind them, on both floors of the FV-Dosto. | Picture from the platform |
| 7 | The trains at the station stay parked and cannot be walked through. | Browser test |
| 8 | Performance and rights as in points 7 and 8 of [FR-087](#proposed-fr-087). | `tools/test.sh speed` and `memory`, review |
| 9 | While riding along in the Appenzeller Bahn, the player can sit inside on a seat and look out, as in point 10 of [FR-087](#proposed-fr-087). | Browser test, picture |

### Decisions for FR-087 and FR-088

Adrian confirmed on 2 January 2027: SBB, Thurbo and SOB all stand at the station. A few people sit in buses and trains on a PC, on a phone only the driver. Riding along has a seat view inside. A bus can only be boarded while it stands.

### <a id="proposed-fr-090"></a>FR-090 Rega flight with Pipo

Status: **Confirmed** by Adrian on 2 January 2027. Built after the conversion of [plan-005](plan/plan-005-code-structure.md): first the helicopter and free flight, then the mission.

Why: Adrian wants to call the Rega, fly it himself and have Pipo on board.

**Depends on**, none of it built yet: the helicopter of [FR-047](#fr-047) (model and rotor sound, not started), a landing place at Kantonsspital from [FR-043](#fr-043) (not built yet, a plain marked pad is enough to start), and for point 11 the mission system ([FR-071](#fr-071), [FR-072](#fr-072), [NFR-012](#nfr-012)). It uses the phone of [FR-069](#fr-069), which exists. Pipo is described in [FR-052](#fr-052) and in his profile (pull request 32). The photo from the hospital roof stays [FR-080](#fr-080).

```mermaid
flowchart LR
	Phone["Phone: call the Rega"] --> Land["Helicopter lands<br/>near the player"]
	Hospital["Walk to the pad<br/>at Kantonsspital"] --> Wait["Helicopter and Pipo<br/>wait there"]
	Land --> Board["E or button: get in,<br/>Pipo gets in too"]
	Wait --> Board
	Board --> Fly["Fly freely"] --> Down["Land on a free place"] --> Out["Get out"]
```

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The phone has the contact «Rega». After the call the helicopter flies in and lands on the nearest free place within 150 m of the player, and Pipo comes along. Where there is none, or underground, the call says so and nothing happens. | Browser test in a square, a narrow lane and the underpass |
| 2 | At Kantonsspital the helicopter stands on its landing place with Pipo beside it. No call is needed. | Browser test |
| 3 | Beside the helicopter, the key E or the button gets the player in, and Pipo always flies along. | Browser test on PC and phone |
| 4 | PC: W and S fly forwards and backwards, A and D turn, Space climbs, Shift descends, the mouse looks around. Without a key the helicopter hovers. | Browser test |
| 5 | Touch: the joystick flies and turns, two large buttons climb and descend, a finger looks around. Buttons without a use in the air are hidden. | Browser test, picture upright and sideways |
| 6 | It lands only on free, flat ground: the hospital pad, squares, parks, meadows and sports grounds. Over a roof, water, tracks, trees or people it stops above them and says in one sentence why. | Unit test, browser test of each case |
| 7 | It cannot crash. In front of a house it rises over it by itself. At the edge of the map it stops gently and says so. It flies at most 150 m above the ground. | Unit test, browser test at all four edges |
| 8 | From above the whole playable area is recognisable: houses near the helicopter are modelled, far ones may be simpler, without holes in the ground or houses appearing right below. | Pictures at 150 m over the old town and Winkeln |
| 9 | During a flight at full speed across the city, [NFR-001](#nfr-001) and [NFR-002](#nfr-002) are kept. The top speed is set so that the city can load in time, starting with 30 m/s. | Frame rate measured on PC and phone |
| 10 | Pipo sits visibly beside the player and now and then says something cheerful about what he sees or takes a photo. He is never scared or hurt. | Browser test, Adrian reads the lines |
| 11 | Mission «Rundflug mit Pipo» in «Aufträge»: fly to the abbey district, the university and the football stadium, hover there so that Pipo can take a photo, then land at Kantonsspital. It is done when the player gets out there. Stopping costs nothing, the photos taken stay counted. | Browser test from the call to the end |
| 12 | The Rega is shown friendly and with respect: only sightseeing flights, no emergency, patient or accident, not as a joke either. The real name is used, the model is our own, no logo file or foreign picture is in the repository ([NFR-005](#nfr-005)). | Review of all texts and files |
| 13 | It exists only in 2027 ([NFR-013](#nfr-013)). After a reload the player stands at the last place of take-off or landing. | Test of the years, browser test |

### <a id="proposed-fr-092"></a>FR-092 Loading screen at the start place

Status: **Confirmed** by Adrian on 2 January 2027.

Why: Adrian wants a loading screen when the start place is chosen. Today the button «Los gehts» is ready after under a second on a PC, but parts of the city still appear for about three seconds.

```mermaid
flowchart LR
	Choose["Start screen:<br/>choose the place"] --> Go["«Los gehts»"]
	Go -->|"surroundings built"| Game["Game"]
	Go -->|"still loading"| Load["Loading screen:<br/>picture, progress, saying"]
	Load -->|"all built"| Game
	Load -->|"error"| Error["«Nomol probiere»<br/>or back to the choice"]
```

| # | Requirement | Checked by |
|---:|---|---|
| 1 | After «Los gehts» a loading screen covers the game until everything within 150 m of the start place is built, the rest comes in the background ([FR-095](#proposed-fr-095) point 8). The player cannot move behind it. | Browser test on PC and phone: no new part of the city appears within 150 m after it closes |
| 2 | If everything is already built, the game opens at once. There is no minimum time and no artificial wait. | Browser test: choose, wait, start |
| 3 | The screen shows a picture of the start place taken from the game, its name, a progress bar and one saying. There is one picture per start place, at most 150 KB each. | Browser test at all six places, size check |
| 4 | The progress is real: finished parts of all needed parts. It never goes back. | Unit test, browser test with a slow connection |
| 5 | With a 50 Mbit/s connection the player who presses «Los gehts» at once can walk within 10 seconds after opening the page ([NFR-003](#nfr-003)). | Browser test with limited connection, Adrian tries it on the phone |
| 6 | After 10 seconds of waiting a button «Trotzdem los» appears, as soon as the ground around the player is there. | Browser test with a very slow connection |
| 7 | If a part cannot be loaded, the screen says so and offers «Nomol probiere» and «Zrugg», which leads back to the choice. It never stays without a way out. | Browser test with blocked files |
| 8 | A jump on the large map or to a hotspot shows the same screen with progress and saying, without a picture, only if the jump takes longer than half a second. | Browser test: near jump, far jump |
| 9 | The sayings are friendly, in St. Gallen dialect and stored in `src/content/2027/`. A new one is one line, described in the [guide for sentences](guides/sentence.md) ([NFR-014](#nfr-014)). | Content check, Adrian reads the sayings |
| 10 | Pictures and sayings belong to the year. The screen of 2027 never shows anything of 1910 and the other way round ([NFR-013](#nfr-013)). | `tools/test.sh years` |

Decided by Adrian on 2 January 2027 as proposed: the screen appears after «Los gehts», jumps on the map get it without a picture and only after half a second, and there is no artificial wait, also if the screen is then seen only briefly or not at all.

### <a id="proposed-fr-093"></a>FR-093 Swimming and wading

Status: **Confirmed** by Adrian on 2 January 2027, with these decisions: only the three ponds and the Sitter are deep, cars and scooters stop at the shore, no diving and no current. Built after the conversion of [plan-005](plan/plan-005-code-structure.md).

Why: Adrian wants the figure to be able to swim wherever there is water. [FR-078](#fr-078) only covers the three ponds of Drei Weieren and stays as it is. This requirement adds the rules for all waters and for both years.

Today, according to the code and not yet tried in the game: water is no obstacle. The ground below a water area is lowered to 0.8 m under the surface, so the figure and also cars go into it and move on the bottom. Streams drawn as lines are only painted on the ground. No real depth is known.

```mermaid
flowchart LR
	Land["On land"] -->|"walk in"| Wade["Wading"]
	Wade -->|"deep water"| Swim["Swimming"]
	Swim -->|"shore or jetty"| Wade
	Wade --> Land
```

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Which waters are deep is content of the year: at first the three ponds of Drei Weieren and the Sitter. All other water is shallow. | Content check, unit test |
| 2 | In shallow water (streams, Steinach, small ponds and pools) the figure wades, at most knee-deep and a little slower than on land. Fountains stay obstacles. | Browser test at the Steinach and at a pool |
| 3 | In deep water the figure starts to swim by itself, without a button, once it is more than about 2 m from the shore. Head and shoulders stay above the surface. | Browser test at all three ponds and the Sitter |
| 4 | It gets out by swimming to the shore or a jetty, everywhere along the shore. It never gets stuck at a wall or a steep bank. | Browser test around the whole shore of all three ponds |
| 5 | Swimming is about half as fast as walking. Sprint makes it a little faster. There is no diving. | Measurement |
| 6 | The controls are those of walking: keys and mouse on a PC, joystick and swiping on a phone. While swimming, hopping, punching and the camera of the phone are not offered. | Browser test on PC and phone |
| 7 | Nobody drowns: there is no breath, no energy and no damage. The figure can stay in the water as long as it likes. | Unit test, browser test |
| 8 | Splashes and swimming strokes are heard. The sounds are generated in the game and follow its volume setting. | Adrian listens |
| 9 | No vehicle goes into water. Cars and scooters stop at the edge. Bridges and fords that are roads stay passable. | Browser test at a pond, at the Sitter and across a bridge |
| 10 | The movement uses the skeleton of the people ([FR-089](#proposed-fr-089), point 10, [pull request 41](https://github.com/brandadrian/oryn-ai-portal/pull/41)). Until it exists, the simple figure moves its arms, and the change to the skeleton needs no new rules. | Review, picture |
| 11 | The rules are the same in 2027 and 1910. The waters and their depth belong to one year each ([NFR-013](#nfr-013)). | Test of the years |

### <a id="proposed-fr-094"></a>FR-094 Natural ambient sounds

Status: **Confirmed** by Adrian on 2 January 2027, 2027 first, 1910 later. The recordings come from Adrian later ([O-07, O-08](#assumptions-and-open-issues)), until then the generated sounds stay.

Why: Adrian asked on 2 January 2027 for more natural surroundings, cars too, with recordings from free sources. Candidates: [ambient-sounds.md](assets/sources/ambient-sounds.md). Decision: [ADR 0022](adr/0022-recorded-ambient-sounds.md). Once confirmed, the noises of [FR-067](#fr-067) may be recordings too, chants, songs and music stay generated.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Recordings are heard for: car outside and inside, bus, train, footsteps, voices, church bells, birds, wind and water. Where no good recording exists, the generated sound stays. | Adrian listens at each |
| 2 | Each place has its own mix (for example old town, Marktplatz, park, station, water). Moving changes it smoothly. A sound with a source gets quieter with distance. | Walk through five places, unit test of the mix |
| 3 | Loops have no click or gap. Nobody notices a repetition within two minutes at one place. | Adrian listens, unit test of the random order |
| 4 | The engine follows the speed in at least three steps (idle, slow, fast) without a jump. Inside and outside sound different. | Drive from standing to top speed |
| 5 | Ambient sound stays far quieter than the other sounds ([FR-026](#fr-026)) and follows the volume «city» in the settings. The radio is unchanged. | Measured level, Adrian listens |
| 6 | The sounds do not delay the start ([NFR-003](#nfr-003)): they load after the player can walk and only when needed. Together at most 6 MB per year. Decoded at most 40 MB of memory. | Size check in the build, `tools/test.sh memory` |
| 7 | They play on PC and on an iPhone, after the first touch. A file that fails to load does not stop the game. | Browser test with a missing file, Adrian's iPhone |
| 8 | 2027 and 1910 have their own files and entries. In 1910 no car, electric train or modern voice is heard ([NFR-013](#nfr-013)). | `tools/test.sh years`, Adrian listens |
| 9 | A new sound needs only a file and an entry with a short guide ([NFR-014](#nfr-014)). | Add one sound by the guide |
| 10 | Every file is CC0, public domain, CC BY or Adrian's own, is listed with source, author, licence and changes, CC BY authors are named in the game, and nothing is loaded from other servers ([NFR-005](#nfr-005), [NFR-008](#nfr-008)). | Test that every file has an entry |

### <a id="proposed-fr-096"></a>FR-096 More ambient sounds

Status: **Confirmed** by Adrian on 2 January 2027. Order of work in [plan-011](plan/plan-011-ambient-sounds.md).

Why: Adrian downloaded more recordings on 2 January 2027. Candidates and licences: [ambient-sounds.md](assets/sources/ambient-sounds.md#more-candidates-fr-096). The rules of [FR-094](#proposed-fr-094) apply too (size, licence, volume, years). 2027 first.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Footsteps sound different on cobblestones, asphalt, gravel and grass. | Walk over each |
| 2 | In underpasses and narrow lanes, steps and voices echo, on open squares they do not. | Walk from Marktplatz into an underpass |
| 3 | Sausages sizzle at Wurst-Trudi's stand and get louder when coming closer. | Walk to the stand |
| 4 | The funicular is heard near the valley station of the Mühleggbahn. Riding it is not part of this requirement. | Walk there |
| 5 | Near the stadium a crowd is heard from far away, louder on match day. No real chants ([FR-067](#fr-067)). | Walk to the stadium |
| 6 | Music from Grabenhalle and Südbar is muffled and gets clear at the door. The music is generated in the game. | Walk to both doors |
| 7 | An own voice announces the next stop in the bus ([ADR 0016](adr/0016-own-sounds-and-prepared-voices.md)). | Ride two stops |
| 8 | Pipo is heard singing two lanes away, with an own song and voice. | Come near Pipo |
| 9 | Someone grumbles quietly when the player passes with mustard, at most once a minute. | Buy mustard and walk |
| 10 | Rain on the car roof and the moods of morning, evening and night (birds, bar, crickets) come only once the game has rain and times of day. Today it has neither. | With that later requirement |

### <a id="proposed-fr-095"></a>FR-095 Fast first load

Status: **Confirmed** by Adrian on 2 January 2027, with the change to FR-092 and the goals. Server settings are changed for the preview first, live only after Adrian's yes.

Why: the first load of the live address takes too long for Adrian, on PC and on the phone.

**Measured** on 2 January 2027:

| What | Value |
|---|---|
| Live address, Mac with M2 Pro, first visit | «Los gehts» ready after 5.8 s, 14.4 MB |
| Live address, same Mac, everything in the browser cache | Nothing is downloaded, but the browser is still busy for about 2.5 to 3 s, most of it in one block of 1.8 s |
| Live server | Sends no compression and no cache rule, also not the one in `nginx.conf` |
| Largest part | Pictures: 6.7 MB. As WebP with quality 80: 1.9 MB |
| Code, city data and first tiles | About 5.9 MB, about 2.4 MB with gzip |
| Download of 14.4 MB, calculated | 2.3 s at 50 Mbit/s, 5.8 s at 20 Mbit/s |
| What is seen while waiting | Only the title. The start screen appears when code, data and city are ready |
| Expensive computing at the start | Finding all walkable places, grain of the painted textures, preparing shaders and textures for the graphics card |

Not measured: a real phone and Adrian's Windows PC. A test with an emulated phone had no graphics card, so its times are not usable.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Within 1 second after opening the page a loading screen with a progress bar and a saying is visible. It is part of `index.html` and needs no other file. It stays until the first picture of the city is drawn, then goes over into the start screen. It has the look of [FR-092](#proposed-fr-092) and a place for the logo. | Browser test with limited connection |
| 2 | The progress is real (downloaded and built parts), never goes back, and an error offers «Nomol probiere». | Unit test, browser test with blocked files |
| 3 | First visit, «Los gehts» pressed at once: the player can walk after at most 5 seconds on a PC with 50 Mbit/s and at most 10 seconds on the iPhone 15 Pro with 20 Mbit/s. This sharpens [NFR-003](#nfr-003). The times are goals that still have to be proven. | Browser test for the download, Adrian times phone and PC |
| 4 | Up to walking at most 7 MB are downloaded. | Browser test |
| 5 | Pictures are WebP and look the same. | Pictures side by side, Adrian looks |
| 6 | The server compresses code, data and tiles. | `curl` on the live address |
| 7 | At the second visit unchanged files are not downloaded again, and a new version is there at once. | Browser test, check after publishing |
| 8 | At the first visit the game opens when the surroundings within 150 m of the start place are built. The rest of the city comes in the background and may appear in the distance. The same applies to [FR-092](#proposed-fr-092) point 1. | Browser test |
| 9 | Computing that is not needed to start (walkable places, painted textures) happens later or in a worker, without visible stutter. | Start time before and after, `tools/test.sh speed` |

### <a id="proposed-fr-097"></a>FR-097 Start screen tells who and where

Status: **Confirmed** by Adrian on 2 January 2027. Not built yet, it waits until the conversion of [plan-005](plan/plan-005-code-structure.md) is done.

Why: Adrian wants the figures to be described more personally, who they are and not how they look, and a few words for every start place about what is there and what is special. Today the figure texts mostly describe looks. A place card shows the short hint of the hotspot (for example «FC St. Gallen, Winkeln»), and phones show only the name.

Texts, in German as in the game. The names stay.

| Figure | Text |
|---|---|
| Saba | Die Ruhe selbst. Sagt wenig, brummt lieber. Wirkt grummlig, meint es aber nie böse. Und kann boxen. |
| Ueli | Grüsst alle und jeden, ist immer pünktlich und würde sich nie vordrängeln. |

| Place | Text |
|---|---|
| Marktplatz | Rondelle und Vadian. Wurst-Trudi grilliert, Pipo wartet auf die Rega. |
| Bahnhof | Züge und Appenzeller Bahn. Dazu eine Bratwurst bei Wurst-Trudi. |
| Universität | Die HSG auf dem Rosenberg, mit Studis, Sales Guy und Jakob. |
| Olma | Die grossen Messehallen. Scooter stehen bereit. |
| Drei Weieren | Drei Weiher mit Badehäusern, hoch über der Stadt. |
| Stadion | FC St. Gallen im Berit Sitterstadion: Spieler auf dem Rasen, 2:1 in der 78. Minute. |

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Each figure card shows the text above, without a description of looks. | Content check |
| 2 | Each of the six places has the text above, stored in `src/content/2027/start.json` and checked by its schema. | Content check, unit test |
| 3 | On a PC the text stands on the place card, below the existing short description. On a phone the cards show only the names, and the text of the chosen place stands below them. | Browser test on PC and phone |
| 4 | On a phone in portrait and landscape all figures, places and «Los gehts» can still be reached, and no text is cut off. | Browser test, picture |
| 5 | A text names only what is in the game at that place on a normal day. | Review |
| 6 | The texts belong to 2027 ([NFR-013](#nfr-013)). | `tools/test.sh years` |
| 7 | All existing descriptions of places (old town, stadium, squares, hotspot list, map, short description on the place cards) stay unchanged. The new texts are only added on the start screen. | Review: `hotspots.json` unchanged |

Not part of this: a match with spectators at the stadium. Today the players are standing figures and the stands are empty, the match day is [FR-063](#fr-063).


### <a id="proposed-fr-098"></a>FR-098 Running match at the stadium

Status: **Confirmed** by Adrian on 2 January 2027. Not built yet. Low priority: Adrian decided on 2 January 2027 that it comes later, at the end, together with the stadium surroundings ([FR-044](#fr-044)).

Why: Adrian wants fans on the stands and a running match of FC St. Gallen, always, not only on a chosen match day (Adrian on 2 January 2027). Decided by Adrian on 2 January 2027: the stadium is built first, the march of the fans from Bahnhof Winkeln comes later ([FR-063](#fr-063)), and the opponent is the city rival SC Brühl (changed by Adrian the same day). Players of both teams are invented, both clubs and their fans are shown in a friendly way. Home colours of SC Brühl: green, white and red ([Football Kit Archive, home kit 2024/25](https://www.footballkitarchive.com/id/sc-bruhl-st-gallen-2024-25-home-kit), a collector's site, to be checked against the club before building). [FR-063](#fr-063) already asks for the way of the fans, full stands, food stands and invented chants, but not for a match on the pitch. Today 22 standing figures are on the pitch and the stands are empty. [FR-044](#fr-044) covers only the building and its surroundings.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | There is no choice to make: whenever the player comes to the stadium, a match is running. | Browser test |
| 2 | Two teams of eleven move and pass the ball, the goalkeepers stay at their goals, now and then there is a shot and a goal. | Browser test, Adrian watches it |
| 3 | The video walls show the real score and minute of this match. A match lasts about 5 minutes, then the next one starts. | Unit test, browser test |
| 4 | The stands are full ([FR-063](#fr-063)). The fans jump and cheer at a goal of FC St. Gallen. | Browser test, picture |
| 5 | Sounds of the crowd are generated in the game and follow the volume setting ([FR-067](#fr-067)). | Adrian listens |
| 6 | The player can get into the stadium and watch. The pitch is closed during the match. | Browser test |
| 7 | No real player is copied: no names, no faces. The opponent is SC Brühl in its colours, with a neutral placeholder instead of the crest. | Content check |
| 8 | Players and spectators are loaded and computed only near the stadium. The rest of the city runs as fast as before, and the speed goals still hold at the stadium on PC and phone ([NFR-001](#nfr-001)). | Measurement, browser test |

Not part of this: taking part in the match. The training at Espenmoos ([FR-070](#fr-070), [FR-082](#fr-082)) stays as it is.

### <a id="proposed-fr-083"></a>FR-083 OpenAir St. Gallen in detail

Status: **Proposed**. Nothing is built. Adrian asked on 2 January 2027 to have the event fully specified from what can be found online. Facts and links: [openair.md](assets/sources/openair.md).

The festival lies on the flat meadow inside the bend of the Sitter near Bruggen. According to the map data it is inside the measured area, about 3.8 km west of Marktplatz, around x -3800, z 1200. The ground there is nearly flat and rises to the west. This has not been tried in the game.

```mermaid
flowchart TB
	West["Main entrance, on the slope in the west"] --> Info["Centre on the hill: info, Sanität, Plaza"]
	Info --> Sitter["Sitterbühne, main stage by the river"]
	Info --> Stern["Sternenbühne, north"]
	Info --> Campo["Campo, small stage, south-west"]
	Info --> Dance["Day Dance, southern tip"]
	Sitter --- Intro["Intro, tent stage on the river bank"]
	Bridge["Bridge over the Sitter, from the town"] --> Sitter
```

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The event exists in 2027 only ([NFR-013](#nfr-013)). It uses the real ground, river, paths, bridge and farm houses of the place. | Test of the years, walk |
| 2 | The places stand as on the festival's site plan of 2026: main entrance in the west, Sitterbühne at the river near the bridge, Sternenbühne north of it, Intro on the river bank, Plaza on the rise opposite the Sitterbühne, Campo in the south-west, Day Dance at the southern tip. | Compare a view from above with the plan |
| 3 | Sitterbühne and Sternenbühne are large roofed stages with light, two screens and figures playing. The Intro is a tent, Campo and Plaza are small open stages, Day Dance is a dance floor with a DJ. | Visit all six |
| 4 | At least 600 tents stand on the meadows and up to the edge of the forest, in many colours, with pavilions, tarps, camp chairs and fire places. Paths between them stay free. A phone may show fewer. | Walk through, count of the content |
| 5 | Camp life can be seen: sausages over a fire, home-made bars, people playing Jass, people lying on straw, someone washing in the Sitter. | Walk through |
| 6 | At least eight food and drink stands with own invented names: sausage, cheese, burger, pizza from a three-wheeler, Asian, Mexican, bar, milk bar. | Read all signs |
| 7 | Also there: info stand, Sanität, toilets, showers, deposit stand, merch tent, lockers and a raised wheelchair platform at both large stages. | Find each |
| 8 | Paths at the entrance, before the stages and between the tents are muddy with puddles and straw. Footsteps sound wet there. Most figures wear rubber boots, rain jackets or ponchos, and all wear a wristband. | Walk, Adrian looks and listens |
| 9 | A large crowd stands before a playing stage and moves to the music, others walk between the places ([FR-062](#fr-062)). At least 150 figures are seen before the Sitterbühne, fewer on a phone. | Count, speed test |
| 10 | Invented bands play music generated in the game ([FR-067](#fr-067)). The two large stages take turns, the screens show the name of the band. Music gets louder near a stage and is heard faintly on the whole meadow. No name belongs to a real band, which is checked by a web search. | Adrian listens, search per name |
| 11 | Sponsor places are neutral («Bank-Lounge», «Festivalshop»). No logo, no real person, no photo or recording of the real festival is used. | Review of all signs and files |
| 12 | While the event is active no car, bus or scooter drives on the festival ground. Without the event the meadow and its roads are as before ([FR-061](#fr-061)). | Drive to the edge, normal day |
| 13 | When the event is chosen, the start screen offers «Haupteingang OpenAir» as start place, and the large map marks the ground. | Start there |
| 14 | A phone keeps the same frame rate as at Marktplatz on a normal day, with an allowance of 10 % ([NFR-002](#nfr-002)). | Measurement |

Sample first: one corner before the Sitterbühne with the stage, ten tents, one food stand, ten figures and a muddy path. The rest is built after Adrian has confirmed the look.

### <a id="proposed-fr-083-mission"></a>FR-076 Mission «Uf a s OpenAir» in detail

Status: **Proposed**.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Pipo sends the player to a tent neighbour on the camping ground. The mission needs the OpenAir to be active and offers to switch it on. | Play the mission |
| 2 | Three things are searched in any order: a rubber boot stuck in the mud before the Sitterbühne, a sleeping bag drying on the bank of the Sitter, a tent peg borrowed at a fire place. | Play all orders |
| 3 | A thing is found within 2 m, no swimming or skill is needed. The signpost shows the area, not the exact spot ([FR-072](#fr-072)). | Play the mission |
| 4 | At the end the neighbour thanks the player and offers a sausage. The texts are invented. | Read all texts |

### <a id="proposed-fr-101"></a>FR-101 Frame rate control

Status: **Confirmed** by Adrian on 2 January 2027. Built, tests in [plan-012](plan/plan-012-frame-rate.md).

Why: Adrian asked on 2 January 2027 whether 50 pictures per second are noticeable and wants a control in the settings to try it.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Next to the picture quality, the settings offer «Bilder pro Sekunde» with 30, 40, 50, 60 and «Unbegrenzt». | Browser test |
| 2 | The default is «Unbegrenzt»: as today, one picture for each refresh of the screen. | Unit test |
| 3 | A change works at once, without reloading, and is kept after a restart. | Unit test, browser test |
| 4 | A switch next to it shows the measured pictures per second in the game, off by default. | Browser test |
| 5 | With a limit, the average rate is at most 1 picture per second off the chosen one, if the screen and the device are fast enough. A screen refreshing at 60 Hz cannot space 40 or 50 pictures evenly, the settings say so in one line. | Unit test, Adrian tries it |
| 6 | Walking, driving, traffic and the camera are equally fast at every step. | Unit test |
| 7 | A limit does not lower the picture size of the level «niedrig» ([FR-040](#fr-040)). | Unit test |
| 8 | Available on PC and phone, in both years. | Browser test |
| 9 | The speed tests for [NFR-001](#nfr-001) run without a limit. | `tools/test.sh speed` |

Found in the code: movement and traffic are computed from the elapsed time. One exception: in a bus or train the view swings back to straight ahead by a fixed step per picture, so it would do so more slowly at 30. This is fixed as part of point 6.

### <a id="proposed-fr-102"></a>FR-102 Hungry guest at the sausage stand

Status: **Confirmed** by Adrian on 2 January 2027. Built, voice recordings are still missing.

Why: Adrian asked on 2 January 2027 for one more figure: a somewhat fat man at the sausage stand who asks «Hets no Würst?». Figure: [Walti](characters.md#walti).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | An invented, round and friendly man stands at the stand of Metzgerei Rietmann on Marktplatz, beside the counter. He does not block the way to it. Only in 2027. | Browser test, picture |
| 2 | When the player comes within 10 m, he asks «Hets no Würst?» with voice and speech bubble, once per visit. A new visit starts after the player was more than 30 m away. | Unit test |
| 3 | About two seconds later Wurst-Trudi answers with voice and speech bubble: «Für di immer, Walti. Aber ohni Senf!», and he says «Sowieso ohni!». Without Trudi at this stand (chase, phone call) he gets no answer. | Unit test |
| 4 | Their lines never overlap, and Trudi's «Wötsch e Wurst?» to the player comes after this exchange. | Unit test, Adrian listens |
| 5 | While the player stays near, he now and then says one of the other lines of his profile, at most once every 20 seconds. | Unit test |
| 6 | He has his own generated voice, different from the other figures. The joke is never about his body. | Adrian listens, review of the lines |

Tested on 2 January 2027:

| Points | Result |
|---|---|
| 2, 3, 5 | Fulfilled, unit tests `hungry-guest.test.ts` |
| 1 | Fulfilled on PC, browser test and picture. Phone not tested. |
| 4 | Fulfilled by the rules, Adrian still listens |
| 6 | Open: the recordings are made on the PC with `tools/build_voices.py walti_1 walti_2 walti_3 walti_4 walti_5 trudi_41` |

### <a id="proposed-fr-113"></a>FR-113 Street musician at Bärenplatz

Status: **Confirmed** by Adrian on 2 January 2027. Built in [plan-013](plan/plan-013-street-musician.md), Adrian has not seen or heard it yet.

Why: Adrian asked on 2 January 2027 for a street musician at Bärenplatz. Figure: [Köbi](characters.md#koebi). Only 2027.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Köbi, an invented musician, sits on a stool beside the bear on Bärenplatz, facing the square, with his open instrument case in front of him. He is always there, does not move away and does not block the way. Only in 2027, never in 1910 ([NFR-013](#nfr-013)). | Browser test of both years, picture |
| 2 | He looks like the new people of [FR-089](#proposed-fr-089): joints, clothes of his profile, and his arms and fingers move with the Schwyzerörgeli while he plays and rest in the pauses. | Picture, Adrian compares |
| 3 | He plays different tunes in turn, with a pause of about 10 seconds after each, at first: «Es Burebüebli man i nid», «Vo Luzern uf Wäggis zue» and «Min Vatter isch en Appezäller». Further tunes are added in the content. | Unit test of the order, Adrian listens |
| 4 | The music is made in the game from own notes. Tune and performance are public domain or own. A recording would need CC0 or CC BY for the performance too, never NonCommercial. Every tune is listed with its source ([NFR-005](#nfr-005)). | Review against the source list |
| 5 | The music comes from his place: full within 5 m, quieter with distance, silent beyond 35 m, and it comes from the left or right as he stands. | Unit test of the level, Adrian walks around |
| 6 | It follows the volumes «everything» and «city» ([FR-054](#fr-054)) and is silent when the sound is off. | Unit test |
| 7 | It does not cover the murmur of [FR-108](#proposed-fr-108), which stays audible next to him, nor the car radio ([FR-027](#fr-027)): with the radio on, the radio is clearly louder. | Unit test of the levels, Adrian listens |
| 8 | Two or three passers-by stand in a half circle at some distance, change now and then, and clap briefly after a tune. They do not block the way. | Browser test, picture |
| 9 | When the player stays within 4 m for 3 seconds, he nods and says with voice and speech bubble «Hock ane, füf Minute Musig tued jedem guet.», at most once per visit. A new visit starts after the player was more than 30 m away. | Unit test |
| 10 | When the player stays until the end of a tune, he lifts his hat: «Merci fürs Zuelose!». There is no money: a coin in the case is only part of the picture. | Unit test, picture |
| 11 | He has his own generated voice, different from the other figures. He does not speak while another figure near the player speaks. | Unit test, Adrian listens |
| 12 | Name, place, look, tunes and lines are one entry in the content of 2027. A further musician is a new entry without program code ([NFR-014](#nfr-014)). | Unit test with an invented second musician |

### <a id="proposed-fr-104"></a>FR-104 Plants and animals of St. Gallen

Status: **Confirmed** by Adrian on 2 January 2027, with the proposals for the open questions. Not built yet. Adrian asked on 2 January 2027 to define the flora and fauna of St. Gallen. Facts, models and licences: [flora-and-fauna.md](assets/sources/flora-and-fauna.md).

Today the districts have about 112,000 trees at measured places, all with the same two kinds of crown. There are flower beds and tubs, birds can be heard, and no animal is visible.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Every kind of plant and animal, and every area with its kinds and numbers, is an entry in the content of 2027. A new kind or area needs no program code ([NFR-014](#nfr-014)). A short guide says how. | Add one kind by the guide, content check with a broken entry |
| 2 | Trees stay where they were measured and keep their height and crown width. Only their look depends on the area. Bushes and flowers stand where the map shows parks, gardens, forest or water banks. | Compare six places before and after |
| 3 | Animals appear in the areas of the table below, in about these numbers. | Visit each area |
| 4 | Animals move as in the table. They avoid the player and the traffic, nobody can hurt or run over them. | Walk and drive towards them |
| 5 | Animals are computed and drawn only near the player. A phone shows about half. The speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). All files for plants and animals are at most 3 MB, part of the 8 MB of [FR-089](#proposed-fr-089). | `tools/test.sh speed` and `memory` before and after, size of the folder |
| 6 | Nothing of it appears in 1910 ([NFR-013](#nfr-013)). | Test of the years |
| 7 | Every model is listed with its source and licence ([NFR-005](#nfr-005)). | Review against the list |

The numbers are the animals visible around the player. The choice of kinds per area is an estimate until it is checked against data or by Adrian.

| Area | Plants | Animals, about | Behaviour |
|---|---|---|---|
| Old town, Klosterhof | Single limes, flower tubs | 12 pigeons, 6 sparrows, 10 swifts, 1 dog, 1 cat | Pigeons and sparrows peck and fly up, swifts circle high above the abbey, the dog walks with its owner |
| Stadtpark | Large old limes, beeches, chestnuts, flower beds | 8 pigeons, 4 crows, 2 dogs, no squirrel | Crows walk on the grass |
| Drei Weieren | Willows, alders, reeds, bushes | 8 ducks, 2 crows, 1 squirrel | Ducks swim and dive |
| Rosenberg | Garden trees, hedges, blooming shrubs | 2 squirrels, 2 cats, 1 dog | Squirrels run up trunks, cats sit on walls |
| Sitter valley | Alders, willows, maples, firs, thick undergrowth | 4 ducks, 1 fox, 2 crows | The fox runs away early |
| Residential quarters | Fruit trees, maples, hedges, front gardens | 2 cats, 2 dogs, 4 sparrows | Dogs walk with their owners |
| Edge of the town | Meadows with fruit trees, forest edge | 6 cows, 1 fox | Cows graze and stay on their pasture |

Sample first: the jetty at Drei Weieren with three kinds of trees, one bush, reeds and six ducks. The rest is built after Adrian has confirmed the look. It starts after the samples for bus, light and people ([FR-089](#proposed-fr-089)).

Not part of this: swans (not documented for these places), the Wildpark Peter und Paul, and the dog of [FR-084](#fr-084). Seasons ([FR-103](#proposed-fr-103)) would only change the colour of the leaves.

### <a id="proposed-fr-104-leaves"></a>FR-104 addition: leaves and wind

Status: **Confirmed** by Adrian on 2 January 2027. Adrian accepted the sample on the Marktplatz on the same day, built for all trees: `world/city/leaves.ts`. Frame rate not tested yet. Asked for by Adrian on 2 January 2027, after he was shown that leaves look too large and too bright and that nothing moves in the wind.

Today one leaf of a tree is about 30 cm wide, several times its real size. The green is light and nearly the same on every tree, and the crowns stand still. Only the grass moves ([FR-106](#proposed-fr-106)).

| # | Requirement | Checked by |
|---:|---|---|
| 8 | A leaf near the player is at most about 15 cm long, half of today. Crowns stay as dense as now and keep their measured size. | Pictures of the same place before and after, Adrian compares |
| 9 | The green is darker and less saturated, a little different from tree to tree, and darker inside and below the crown than at the top. | Same pictures |
| 10 | Near the player the leaves and the ends of the branches move lightly and not all together. Trunks stand still. It is the same wind as in the grass. | Watch a tree for ten seconds |
| 11 | Far trees do not move. The switch from near to far is not noticeable. | Walk towards a tree |
| 12 | Draw calls and triangles do not grow compared with pull request 98, above all at the Neumarkt. A phone gets the new size and colour, and no wind on the level low. | `tools/test.sh speed`, same view before and after |
| 13 | 2027 only ([NFR-013](#nfr-013)). Pictures are self-made or CC0 and listed ([NFR-005](#nfr-005)). | Test of the years, review |

Sample first: the trees of the Marktplatz. The rest of the city is built after Adrian has confirmed the look.

### Open questions for FR-104

Decided by Adrian on 2 January 2027 as proposed.

| # | Question | Decision |
|---:|---|---|
| 1 | Duck, sparrow, crow and squirrel were only found with the licence CC BY, but [FR-089](#proposed-fr-089), point 7, allows only CC0 or self-made. Allow CC BY with the author named in the info menu? | Yes, for models of animals and plants |
| 2 | Is the jetty at Drei Weieren the right sample? | Yes |
| 3 | If the city publishes no tree data with species, is the estimate per area enough? | Yes |

### <a id="proposed-fr-106"></a>FR-106 Natural grass

Status: **Confirmed** by Adrian on 2 January 2027. Built as a sample on 2 January 2027: `world/nature/grass-field.ts`, looks and areas in `content/2027/grass.json`, high grass on open land at the edge of the town by the number of houses (`edgeOfTown`), speed and memory not tested yet. Adrian asked on 2 January 2027 for more natural grass. Today meadows are one flat, evenly tinted picture. The other surfaces are covered by [FR-089](#proposed-fr-089), point 11.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | On a PC, single blades and a few flowers stand near the player (about 25 m) and move lightly in the wind. Farther away only the picture is seen, without a visible edge. | Walk over a meadow |
| 2 | Meadows have several shades of green and patches instead of one even colour. | Pictures before and after, Adrian compares |
| 3 | Lawns in parks such as the Stadtpark are short. Meadows at Drei Weieren and at the edge of the town are high. Which is which is content, not program code ([NFR-014](#nfr-014)). | Visit the places, change one entry |
| 4 | A phone shows only the better picture of points 2 and 3, without blades. | Compare on the phone |
| 5 | The speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | `tools/test.sh speed` and `memory` before and after |
| 6 | 2027 only ([NFR-013](#nfr-013)). Pictures are self-made or CC0 and listed ([NFR-005](#nfr-005)). | Test of the years, review |

Sample first: together with the sample of [FR-104](#proposed-fr-104), the meadow at the jetty of Drei Weieren.

### <a id="proposed-fr-124"></a>FR-124 Cyclists passing by

Status: **Confirmed** by Adrian on 2 January 2027.

Why: Adrian wishes that a cyclist comes by now and then. Only 2027. This is other traffic: the bicycle the player rides is not part of it, and Beat Breu ([FR-069](#fr-069)) stays as before.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Cyclists ride on streets and cycle lanes, on the right, in the direction of traffic. They do not ride through people, vehicles or houses. | Browser test, picture |
| 2 | Now and then one comes by: on average about one a minute is seen in a busy street. | Play |
| 3 | Riders and bicycles differ: several people, clothes, helmets and bicycle types. Legs and wheels move with the speed. | Picture side by side, play |
| 4 | Somebody standing in the way is passed or waited for. The cyclist rings the bell once. | Browser test |
| 5 | Cars and buses treat a cyclist like other traffic and do not drive through them. | Browser test |
| 6 | At most 4 at a time on a PC and 2 on a phone. Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` before and after |

### <a id="proposed-fr-122"></a>FR-122 Cars as in reality

Status: **Confirmed** by Adrian on 2 January 2027.

Why: Adrian wants buses and cars to look more real, with windows. Buses are [FR-087](#proposed-fr-087). Cars are still simple shapes with painted windows. Only 2027. Extends [FR-035](#fr-035).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Driving and parked cars use several shapes: small car, hatchback, saloon, estate, SUV and van. They carry no brand sign and copy no particular model. | Picture of all shapes side by side |
| 2 | Bodies are rounded, with see-through tinted windows, and seats and a steering wheel behind them. A driving car has a driver. | Picture from outside |
| 3 | Wheels have tyre, rim and wheel arch and turn while driving. | Browser test, picture |
| 4 | Head lights, tail lights, indicators, mirrors and number plate are there. | Picture from front and back |
| 5 | The colours stay the mix seen on local roads ([FR-035](#fr-035)). The own car keeps its colour and plate. | Picture |
| 6 | Near the player a car is shown in full, far away and on a phone in a simpler form. Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` before and after |
| 7 | One sample car comes first. The other shapes follow after Adrian has confirmed the look. | Adrian looks at the sample |
| 8 | Shapes and pictures are made by our own scripts, no foreign model or picture. | Review of the source list |
| 9 | Delivery vans, panel vans and small lorries look as real as the cars, without brand signs. Added on Adrian's wish on 2 January 2027; they follow the car sample. The Schützengarten lorry is a later topic of its own. | Picture of each |

### <a id="proposed-fr-108"></a>FR-108 Murmur, Drei Weieren and organ

Status: **Confirmed** by Adrian on 2 January 2027. Built, tests in [plan-011](plan/plan-011-ambient-sounds.md).

Why: Adrian asked on 2 January 2027 for quiet conversations in the city where there are people, and at the ponds for background music from loudspeakers and splashing people, and organ music when passing the church of St. Laurenzen. Only 2027.

What exists: [FR-094](#proposed-fr-094) plays a crowd at fixed places of the old town, whether figures stand there or not. [FR-093](#proposed-fr-093) covers the splashes of the own swimming only. This requirement adds the other people and does not change these.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | A quiet murmur is heard where figures really stand or walk. It grows with their number and closeness. Without figures there is none. | Walk to a busy and to an empty street, unit test of the level |
| 2 | No word can be understood, or it sounds Swiss German. | Adrian listens |
| 3 | At Drei Weieren quiet music comes from loudspeakers on the lawns. It has a direction and gets quieter with distance. The music is made in the game like the radio, with a calm style. | Walk around the ponds |
| 4 | At the water people are heard splashing, and now and then laughter from further away. | Walk to all three ponds |
| 5 | It follows the volume «city», stays far quieter than the other sounds ([FR-026](#fr-026)) and stays within the limits of [FR-094](#proposed-fr-094): 40 MB of memory, loaded after the start, only CC0, CC BY or own. | Measurement, check of the source list |
| 6 | At St. Laurenzen an organ is heard when walking past, clearly above the city, muffled through the walls and clearest at the portal. It fades in and out slowly. Louder since Adrian's feedback on 2 January 2027 (volume 0.4, up to 70 m). | Walk around the church |
| 7 | The organ plays a public domain piece, for example by Bach, made in the game. A recording would need CC0 or CC BY for the performance too. | Adrian listens, check of the source list |

The game is always a summer day, so no switch for season or time of day is needed.

#### <a id="proposed-fr-108-lively"></a>FR-108 addition: lively places

Status: **Confirmed** by Adrian on 2 January 2027. Built, checked by unit tests, not heard yet.

Why: Adrian asked on 2 January 2027: «generell etwas lebendiger auch mit sound von sprechenden oder laufenden menschen wenn es viele hat», «und vor bars sind leute am reden und gläser klirren», «z.B am marktplatz oder süd bar seeger etc».

What exists: the murmur follows the visible walkers, is quiet and already loudest with 4 people close by. Steps are heard only from the player. One recorded terrace plays at südbar.

| # | Requirement | Checked by |
|---:|---|---|
| 8 | The murmur grows with the number of people up to about 15 within 20 m and is clearly heard over the city. This counts walking, standing and seated people, also those of [FR-111](#fr-062). | Unit test of the level, Adrian listens |
| 9 | Where 5 or more people walk within 15 m, their steps are heard, more steps with more people. A single passer-by stays silent. | Unit test, Adrian listens |
| 10 | In front of bars and restaurants with outdoor tables, among them at Marktplatz, südbar and Café Seeger, people talk and glasses clink now and then. | Walk to each place |
| 11 | All of it follows the volume «city» and stays within 40 MB of decoded memory. No new download: recordings already there, the clinking is generated. | Measurement, check of the source list |

The game knows no time of day (always a summer day), so there is no «more in the evening».

Adrian's wish on 2 January 2027 («es soll einfach leiser werde je weniger menschen zu sehen sind»): murmur, old town crowd, terraces and glasses follow the people nearby, softly. Without people about 5 % of the full level is left. The full levels stay.

#### Recordings

Licences read on 2 January 2027 from the Freesound pages. Nobody has listened to them.

| For | Recording | Licence | Length | State |
|---|---|---|---:|---|
| Murmur | [Talking in a theatre foyer](https://freesound.org/people/trezz77/sounds/546676/), trezz77 | CC0 | 1:03 | In the game |
| Murmur, second | [Small crowd in a room](https://freesound.org/people/Breviceps/sounds/457043/), Breviceps | CC0 | 0:16 | In the game |
| Splashing | [Splashing in a lake](https://freesound.org/people/vero.marengere/sounds/524524/), vero.marengere | CC0 | 0:15 | In the game |
| Swimming | [Jumping into a lake and swimming](https://freesound.org/people/lurpsis/sounds/444015/), lurpsis | CC0 | 0:42 | In the game |
| Swimming, second | [Swimming and paddling](https://freesound.org/people/tbsounddesigns/sounds/530158/), tbsounddesigns | CC0 | 0:17 | In the game |
| Laughter | [Women laughing outdoors](https://freesound.org/people/Martina_Leitschuh/sounds/582757/), Martina_Leitschuh | CC BY 4.0 | 0:02 | In the game, credit in the game |
| Music | none | own | | Made in the game |
| Organ | none needed, Bach is made in the game | own | | Made in the game |
| Organ, only if the made one does not convince | [Organ chords, no known piece](https://freesound.org/people/Beetlemuse/sounds/527206/), Beetlemuse | CC0 | 0:43 | Optional |

### <a id="proposed-fr-109"></a>FR-109 Ride the Mühleggbahn

Status: **Confirmed** by Adrian on 2 January 2027. Order of work and state in [plan-015](plan/plan-015-muehleggbahn.md). 2027 only.

Why: Adrian asked on 2 January 2027 to be able to ride the funicular, with a kiosk at the top in St. Georgen.

There already: the valley station with a short stretch of track, a car and the tunnel mouth, and the upper station with the kiosk as a painted front and a table. Both cars stand still, nobody can board, the kiosk does nothing. Facts, sources and the recordings needed: [muehleggbahn.md](assets/sources/muehleggbahn.md).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The player walks into the valley station and into the upper station in St. Georgen. Nothing blocks the way to the car. | Browser test, Adrian walks in |
| 2 | Near the car a button and the key for getting into vehicles let the player board. The doors close and the car starts without a driver. | Browser test |
| 3 | The ride shows the cabin from inside, and from outside as long as it is outside the tunnel. The view can be switched as in the train. Inside the tunnel, its walls and lamps pass by in the light of the car. | Adrian rides |
| 4 | A ride takes about 45 seconds from closing to opening the doors (the real one about 90). At the other end the player gets out into the station and walks on. The way back works the same. | Unit test, browser test |
| 5 | If the car is at the other station, a button calls it. It arrives within 15 seconds. A display shows that it is coming. | Unit test |
| 6 | The car looks like the one of today: red, glazed on three sides, doors at both ends, no seats. | Picture beside a photo ([FR-035](#fr-035)) |
| 7 | At the kiosk the player buys a coffee, an ice cream or a nut croissant. The figure holds it for a while, as with the mustard. Prices and texts are invented. | Browser test |
| 8 | A friendly, invented person serves at the kiosk. No real member of the staff is shown. | Review of texts and figure |
| 9 | Sounds for the ride, the doors, the signal and the arrival, from Adrian's recordings or, until then, from free ones. They load only near the stations. The rules of [FR-094](#proposed-fr-094) apply. | Adrian listens, test of the licence list |
| 10 | Works on PC and phone. Frame rate and memory stay within [NFR-001](#nfr-001) and [NFR-002](#nfr-002). 1910 is unchanged ([NFR-013](#nfr-013)). | `tools/test.sh speed`, `memory`, `years` |

Sample first: the ride from the valley station up with the cabin and the tunnel. The way back and the kiosk follow after Adrian has confirmed the look.

### <a id="proposed-fr-114"></a>FR-114 Logo of the game

Status: **Confirmed** by Adrian on 2 January 2027: draft A, two towers, in the dark version. Implementation and tests: [plan-014](plan/plan-014-logo.md).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The logo is a mark and the lettering «SANGAL ONE». It keeps the look of today: dark blue-green, white italic, «ONE» in light yellow-green. | Adrian compares |
| 2 | It is self-drawn as SVG, the lettering as paths from a font with a free licence, both listed in the sources ([NFR-005](#nfr-005)). It uses no coat of arms and no logo of the city, the canton, a club or a company. | Review |
| 3 | The logo is seen on the start screen, on the loading screen ([FR-092](#proposed-fr-092), [FR-095](#proposed-fr-095)) and at the top left in the game. On a phone not during the game, the map has that corner ([FR-127](#proposed-fr-127)). | Browser test on PC and phone |
| 4 | The mark alone is the browser icon and the icon on the home screen of a phone. It can be told apart at 16 px. | Open the game, save it to the home screen |
| 5 | The README of the game shows the logo, readable on light and dark ground. | Look at GitHub in both themes |
| 6 | The logo appears without a wait and without a further font, all files together are at most 20 KB, apart from the PNG app icon. | Size check |

### <a id="proposed-fr-115"></a>FR-115 Grabenhalle alive outside

Status: **Confirmed** by Adrian on 2 January 2027. Sample confirmed by Adrian on 2 January 2027, who asked for rock music. Rock music and the full number of people are built. 2027 only ([NFR-013](#nfr-013)). It adds to [FR-043](#fr-043). Sources: [interiors.md](assets/sources/interiors.md#grabenhalle-unterer-graben-17).

Why: Adrian, 2 January 2027: something is always going on at the Grabenhalle. Everything outside is finished first; going inside comes later ([FR-118](#proposed-fr-118)).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The outside matches real photos: red building, annexes, poster walls, entrance, forecourt. Differences to today's model are listed with their photo and fixed. Photos are a model only, except CC0 or CC BY. Posters and logo stay invented. | Pictures next to the photos, Adrian compares |
| 2 | At any time at least 60 people are in front of the hall on a PC at high quality and 25 on a phone (quality low): standing in groups, sitting, a few walking. The numbers are content. | Count, Adrian looks |
| 3 | They follow [FR-111](#fr-111): not on a carriageway. A murmur follows the visible people ([FR-108](#fr-108)). The way to the door stays free. | Look, walk to the door |
| 4 | Muffled music, made in the game, is heard near the hall and gets clearer at the door (FR-096 point 6, [pull request 65](https://github.com/brandadrian/oryn-ai-portal/pull/65)). It follows the volume settings. No real song or band. | Walk to the door |
| 5 | A PC keeps 60 frames per second, the phone goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | `tools/test.sh speed` and `memory` |
| 6 | The existing texts of the place stay. | Review |
| 7 | The music is rock of an invented band, made in the game: drums, bass and distorted guitar, no known song. From far away it is quiet and muffled, near the entrance louder and clear. | Adrian listens, unit test |

Sample first: the entrance front with ten people. The rest after Adrian has confirmed the look.

Order of work and test results: [plan-016](plan/plan-016-grabenhalle.md).

### <a id="proposed-fr-118"></a>FR-118 Walk into buildings (list for later)

Status: **Later**. Adrian, 2 January 2027: the outside is finished first. Nothing is worked out further until then. Each line becomes its own requirement before it is built. Effort: S small, M medium, L large. Sources for the first three: [interiors.md](assets/sources/interiors.md); the others are not researched. All rooms should share the room solution of [plan-007](plan/plan-007-hsg-audimax.md). The university is planned on its own ([FR-073](#proposed-fr-073)).

| Priority | Building | Inside: see and do | In the game today | Effort | Rights and notes |
|---:|---|---|---|:---:|---|
| 1 | Grabenhalle | Foyer, hall 18 x 12 m with stage, bar, gallery, invented band with own music, audience | Outside | M | No real bands, posters or logos |
| 2 | McDonald's, Markt am Bohl 9 | Counter, order kiosks, tables, order something small and eat it, no money | Outside | M | Name as text; no copied advertising, packaging or figures |
| 3 | Cathedral | Nave, rotunda, choir grille, ceiling paintings, confessionals, organs, quiet visitors | Outside | L | Building is old; newer altar and lamps neutral, respectful |
| 4 | Stiftsbibliothek | Baroque hall with gallery and book cases, felt slippers, globe, mummy case | Place in the abbey, outside | L | Building is old; exhibits neutral, mummy respectful |
| 5 | St. Laurenzen tower | Climb the stairs, view over the old town | Church outside, city already there | S | Check public access |
| 6 | Textilmuseum | Embroidery, old machines, sample books | Place | M | Invented patterns, no protected designs |
| 7 | Kulturmuseum (former Historisches und Völkerkundemuseum) | Halls, town model, objects from the world | Place | M | Neutral exhibits, no copies of sacred objects |
| 8 | Lokremise | Round hall, cinema, bar, art | Place | M | No real works of art or films |
| 9 | Tonhalle | Concert hall, orchestra plays public domain music | Outside | M | Own recording made in the game |
| 10 | Theater | Foyer, auditorium, rehearsal on stage | Outside | L | Modern building: keep simple, no real productions |
| 11 | Kunstmuseum | Rooms with invented pictures | Outside | M | No real works |
| 12 | Naturmuseum | Animals, relief of the region, dinosaur | Not checked | M | Own models |
| 13 | Bibliothek Hauptpost | Shelves, reading seats | Not checked | S | No real book covers |
| 14 | Botanischer Garten | Tropical house, beds (mostly outdoors) | Not checked | M | Goes with FR-104 |
| 15 | Wildpark Peter und Paul | Ibex, deer, view (outdoors) | Not checked | M | Goes with FR-104 |

### <a id="proposed-fr-110"></a>FR-110 Drei Weieren as in reality

Status: **Confirmed** by Adrian on 2 January 2027, with the proposals for the open questions. Points 12 to 14 follow his wish of the same day to make the ponds nicer after pictures from the web; he approved the plan in advance. Work and results: [plan-024](plan/plan-024-drei-weieren.md).

Why: Adrian asked on 2 January 2027 to make the ponds as realistic as possible, with research online for the pictures, and to add the Milchhüsli, where one can get a Glace. This requirement supplements [FR-051](#fr-051) and says how it is checked. Facts and sources: [drei-weieren-2027.md](assets/sources/drei-weieren-2027.md). Only 2027.

What exists: western changing house with jetty, eastern changing house, women's bath, store house with turret, Milchhüsli as a house without function, mapped jetties, seats on the south slope, reeds, lawns as light patches and a water polo field.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Outline, size and place of Mannenweier, Buebenweier and Frauenweiher (Familienbad) follow the city's aerial photo and OpenStreetMap. Shores, dams and paths are at most 3 m off. | Top view in the game next to the aerial photo |
| 2 | Each bath house is compared with at least two photos from different sides: shape, roof, colours, windows and doors. | Pictures side by side, Adrian compares |
| 3 | Mannenweier: western bank with its jetty, 1 m and 3 m diving boards, the northern changing house with jetty, divided swimming area and 3 m board, two jetties with a 50 m lane and 8 starting blocks each and the grandstand in the south-east, water polo in the south-west. Each is checked on the aerial photo before it is built. | Walk around the pond, pictures |
| 4 | Frauenweiher: women's bath hut of 1896/97 with its entrance tower, large lawn with trees, children's pools and playground. Anyone can walk in, without an entry fee. | Walk around, pictures |
| 5 | Lawns, paths, fences and larger single trees stand where the aerial photo shows them. Places where one cannot walk in reality because of fences or houses are closed in the game too. | Compare six places |
| 6 | From the slope above the ponds the city is seen below, with the twin towers of the abbey church recognisable, without a visible end of the world. | Picture from two viewpoints, compared with a photo |
| 7 | The Milchhüsli stands at its place between Mannenweier and Buebenweier and looks as on the photos, with counter, Glace sign, and seats outside. | Pictures side by side |
| 8 | At the counter the game offers «E Glace hole». The player picks one of three: Vanille, Erdbeer or Schoggi. An invented seller says «Do isch dini Glace, en Guete!» with voice and speech bubble. The figure holds the Glace and eats it within 30 seconds, while walking is possible. There is no money in the game, so it costs nothing. | Browser test on PC and phone, Adrian tries it |
| 9 | Jumping into the water, swimming or getting into a vehicle ends the Glace. A new one can be fetched afterwards. | Unit test |
| 10 | Speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | `tools/test.sh speed` and `memory` before and after |
| 11 | No photo or part of a photo is used as a picture in the game unless it is CC0 or CC BY and listed ([NFR-005](#nfr-005)). Data of the city is named as source. 1910 stays unchanged ([NFR-013](#nfr-013)). | Review, test of the years |
| 12 | Trees at the shore have crowns down to the water where the photos show it, with dense bushes, reeds and water lilies between them. This holds for all three ponds. | Pictures before and after, next to photos |
| 13 | The water is dark green and calm, and trees, bushes, reeds, ducks and houses are reflected in it. | Pictures before and after |
| 14 | The water reaches under the jetty of the western changing house up to the wall. The jetty can be reached on foot. | Walk onto the jetty, unit test of the shore |

Sample first: Mannenweier with the western changing house and its jetty, the Milchhüsli with Glace, together with the jetty samples of [FR-104](#proposed-fr-104) and [FR-106](#proposed-fr-106).

Not part of this and unchanged: swimming ([FR-078](#fr-078), [FR-093](#proposed-fr-093)), further animals and the grass of the city ([FR-104](#proposed-fr-104), [FR-106](#proposed-fr-106)), sounds and bathing people (FR-108), existing texts about places.

### Open questions for FR-110

Decided by Adrian on 2 January 2027 as proposed.

| # | Question | Proposal |
|---:|---|---|
| 1 | Is the Mannenweier with western bath house, jetty and Milchhüsli the right sample? | Yes |
| 2 | Glace: three kinds (Vanille, Erdbeer, Schoggi), free of charge, eaten while walking? The real kinds and prices were not found. | Yes |
| 3 | In reality nobody swims in the Buebenweier because of water plants. Keep it swimmable as confirmed in [FR-093](#proposed-fr-093)? | Yes, keep |

### <a id="proposed-fr-105"></a>FR-105 Displays, signs and posters

Status: **Confirmed** by Adrian on 2 January 2027. Order of work in [plan-017](plan/plan-017-displays.md).

Why: Adrian asked on 2 January 2027 for nicer displays, «alles»: public transport, the displays on the screen and advertising. Order agreed with Adrian the same day: part A, then B, then C. Each part starts with a sample, the rest is built after Adrian has confirmed its look. Facts and sources: [signs-2027.md](assets/sources/signs-2027.md).

#### Part A: departure boards

| # | Requirement | Checked by |
|---:|---|---|
| A1 | Each VBSG stop with a shelter or board in the game shows the next buses, at most three: line, destination and minutes, sorted by time. | Browser test, picture |
| A2 | Only buses that really stop there in the game are listed. A bus leaves the list when it drives off, and the minutes are at most 1 minute wrong while the road is free. If none is coming, the board says so. | Unit test, Adrian waits at a stop |
| A3 | The boards at Bahnhof St. Gallen show the trains that really run in the game: line, time, destination and track. They replace the fixed times of today, also in the underpass. | Unit test, browser test |
| A4 | Line and destination on the board are the same as on the arriving bus ([FR-036](#fr-036)). The look of the display on the bus belongs to [FR-087](#proposed-fr-087). | Browser test |
| A5 | The boards look like today's: at large stops yellow letters on a dark ground, in shelters a small colour screen. The station boards are compared with photos before the sample. | Adrian compares |

Sample: the stop Marktplatz Bohl and one platform at the station.

#### Part B: map, tasks, hints and buttons

| # | Requirement | Checked by |
|---:|---|---|
| B1 | Map, task box, hints and buttons share one style: font, colours, corners and spacing. | Pictures before and after, Adrian compares |
| B2 | On PC and phone, upright and across, nothing overlaps or is cut off. | Browser test |
| B3 | On a phone text is at least 14 px and buttons at least 44 x 44 px. Text contrast is at least 4.5:1. | Browser test |
| B4 | Keys, functions and the places of the controls stay as they are. | Existing tests |
| B5 | The content of the phone ([FR-069](#fr-069)) and the start texts ([FR-097](#proposed-fr-097)) are not changed here. | Review |
| B6 | On the start screen all cards lie on the dark ground. It fades out only to the right of them and leaves the figure free. Wish of Adrian on 2 January 2027. | Picture at several widths |
| B7 | On the start screen no object close to the camera and no trunk close by stands in the picture beside the figure, at any start place. The direction is `turn` in `start.json`. Wish of Adrian on 2 January 2027. | Picture of each start place, PC and phone |
| B8 | The start place «Stadion» is at the edge of the pitch and looks over the grass to the stand, «Drei Weieren» is at the corner of the stone wall in the south-west of the Mannenweier and looks over the water to the field for water polo, as on his picture. The player can walk away from there. Wish of Adrian on 2 January 2027. | Browser test `start`, picture |

Sample: map, task box, one hint and the buttons, on PC and phone.

#### Part C: advertising and posters

| # | Requirement | Checked by |
|---:|---|---|
| C1 | Poster columns, bus stops and shop windows show invented posters about St. Gallen themes, at least twelve different ones. | Picture, Adrian reads them |
| C2 | Real shop and brand names may appear as text. No real advertisement, picture or logo is copied into the repository ([NFR-005](#nfr-005)). | Review of the change |
| C3 | A new poster or board is one content entry with a short guide, without program code ([NFR-014](#nfr-014)). | Content check, add one by the guide |
| C4 | Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` |

Sample: one poster column and one bus stop on Marktplatz with three posters.

All three parts: only 2027, 1910 stays unchanged ([NFR-013](#nfr-013)).

### <a id="proposed-fr-111"></a>FR-111 People off the streets, more people in the old town

Status: **Confirmed** by Adrian on 2 January 2027. Not built yet. Adrian asked on 2 January 2027 that people cross streets instead of walking on them, and for more people at Marktplatz, Bärenplatz, Multergasse and the lanes between. It adds to [FR-062](#fr-062).

A street here is a carriageway on which vehicles drive, or a track. Walking less than 40 degrees to it for more than 5 m counts as walking along it, and a way across is at most 12 m long.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | People walk and stand only on pavements, squares, paths and in pedestrian zones, never along a street. | `street-rule.test.ts`: every walk and place of the whole city against the street surfaces |
| 2 | They cross a street on a short straight way, at a zebra crossing if one is within 30 m, and never stand still on it. | Same test, and watching a crossing |
| 3 | Cars and buses stop while someone crosses. | Watch a crossing |
| 4 | Exceptions: parade and fan march on closed streets, and the player's figure. | Start the parade, walk onto a street |
| 5 | On a PC at high quality there are about twice as many people at these places as today (table below), as walkers, standing groups and seated people. | Count per place, Adrian looks |
| 6 | Quality low shows fewer, about as many as today. | Compare both levels |
| 7 | The numbers per place and quality level are content, not program code ([NFR-009](#nfr-009)). | Change one entry |
| 8 | A PC keeps 60 frames per second at high quality, and the phone goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). If not, the numbers go down. | `tools/test.sh speed` and `memory`, measured on the PC |
| 9 | 2027 only ([NFR-013](#nfr-013)). | Test of the years |

Numbers of people within 35 m of a place, on a PC at high quality. Today's values are averages calculated from the walks; all of these people walk.

| Place | Today | Proposed | Walking | Standing in groups | Seated |
|---|---:|---:|---:|---:|---:|
| Marktplatz | 11 | 26 | 14 | 8 | 4 |
| Bärenplatz | 13 | 24 | 16 | 6 | 2 |
| Multergasse | 5 | 18 | 12 | 4 | 2 |

The lanes between these places get about twice as many walkers. The old town as a whole has 106 walkers today.

Findings for point 1: according to the map data, about 15 of the 105 walkers in groups walk along a street today (Marktplatz and Marktgasse, Goliathgasse and Magnihalden, Augustinergasse). About 2 more only cross one. Bus lanes were not checked yet. Walkers outside the old town already keep off the roads.

#### <a id="proposed-fr-111-places"></a>FR-111 addition: busy places

Status: **Confirmed** by Adrian on 2 January 2027 (both tables). Order of work in [plan-022](plan/plan-022-lively-places.md). Adrian said on 2 January 2027 that Multergasse, the station, Marktplatz, Bohl, restaurants and the Drei Weieren always have many people.

| # | Requirement | Checked by |
|---:|---|---|
| 10 | Multergasse, station, Marktplatz, Bohl and the Drei Weieren (bathing weather) always show the numbers of the table below, on every day and at every hour of the game. | Count per place |
| 11 | People walk, wait at bus stops and platforms, stand in groups or sit; at the Drei Weieren they also lie on towels and swim. | Adrian looks |
| 12 | Restaurants and cafés with outdoor tables have guests at about a third of their tables (Adrian, 2 January 2027, before: more than half), built with FR-128. One or two people stand at the entrance on a PC, none on a phone. | Walk past the terraces |
| 13 | The numbers are content per place and level, and rules 1 to 4 and the speed goals (point 8) hold. If a goal fails, the numbers go down. | Tests `speed` and `memory` on PC and phone |

Numbers of people within 35 m (station: on the square in front and the platforms near the player; Drei Weieren: around one pond). PC is quality high, phone is quality low. The Marktplatz and Multergasse values on the PC are the ones confirmed above.

| Place | Today | PC | Phone | Basis |
|---|---:|---:|---:|---|
| Multergasse | 5 | 18 | 8 | Counted: about 11,300 passers-by a day in 2025 |
| Station | only the walkers that follow the player (up to 28 in a wider area) | 45 | 20 | Counted: 46,900 boardings and alightings a day in 2025 |
| Marktplatz | 11 | 26 | 12 | Assumption, no count found |
| Bohl (bus stop) | 14 | 30 | 14 | Assumption, no count found |
| Drei Weieren, each pond | not counted | 40 | 15 | Assumption, no visitor numbers found |

How the counts become game numbers (assumption): about a tenth of a day's people pass in a busy hour, and each is in view for about one minute. For the Multergasse this gives about 17 people at once. The station value is set lower than the about 70 this would give, because the game shows only its square and platforms.

Sources: [passers-by in the Multergasse, city of St. Gallen](https://daten.stadt.sg.ch/explore/assets/fussganger-stgaller-innenstadt-multergasse/), average of all days of 2025; [passengers at the stations, city of St. Gallen](https://daten.stadt.sg.ch/explore/assets/passagierfrequenz/) (SBB, SOB and Thurbo, without Appenzeller Bahnen).

Adrian added on the same day that the hotspots of St. Gallen should be livelier in general. The further places of the game:

| Place | Today | PC | Phone | What people do |
|---|---:|---:|---:|---|
| Klosterplatz | 3 | 30 | 12 | Walk, stand in groups, take photos, sit on the lawn in fine weather |
| Marktgasse with the Vadian monument | 3 | 20 | 9 | Walk, shop, talk at the monument |
| Spisergasse | 11 | 20 | 10 | Walk, shop, wait at shop windows |
| Blumenbergplatz | 0 | 12 | 6 | Walk, cross, wait |
| Broderbrunnen | only following walkers | 15 | 7 | Meet and talk at the fountain, wait |
| Roter Platz | only following walkers | 20 | 8 | Sit in the red lounge, talk |
| Neumarkt and Vadianstrasse | only following walkers | 35 | 14 | Walk, shop, wait for the bus |
| Stadtpark (theatre, museums) | only following walkers | 20 | 8 | Stroll, sit on benches and on the grass |
| Grabenhalle (evening events) | only following walkers | 15 | 7 | Stand in groups; FR-115 takes precedence |
| University (HSG) | only following walkers | 25 | 10 | Walk between buildings, sit on steps, talk |

On the phone, the Neumarkt stays as today until its draw calls are within the limit; that is the case since 2 January 2027, and 14 are on. "Today" counts the fixed walks within 35 m. All numbers of this table are assumptions. The stadium and Olma have crowds of their own with their events.

| # | Requirement | Checked by |
|---:|---|---|
| 14 | At every place of both tables the people do something that fits: stand and talk, sit, shop at a stall or a window, wait, or walk. Not everybody walks. | Adrian looks at each place |

Bars: Adrian added on 2 January 2027 that people stand in front of bars, talk and clink glasses, for example at the Marktplatz, the Südbar and Café Seeger. Status of point 15: **Confirmed** by Adrian on 2 January 2027. The sounds of talk and glasses belong to the work on the ambient sounds (FR-108).

| # | Requirement | Checked by |
|---:|---|---|
| 15 | In front of bars people stand in groups of two to four with a glass in the hand and talk: at the Marktplatz, the Südbar and Café Seeger 12 people each on a PC and 6 on a phone, at the other bars of the old town 4 and 2. The numbers are assumptions. | Walk past the bars |

Lanes: Adrian asked on 2 January 2027 that the inner city has people everywhere, «einfach dezent belebter». Status of point 16: **Confirmed** by that message, the numbers are ours.

| # | Requirement | Checked by |
|---:|---|---|
| 16 | In every lane of the old town a few people are in view by day: about 3 to 6 on a PC and 2 to 3 on a phone, in side lanes about 2 to 3. They walk, stand in pairs or look into a shop window, and keep to rules 1 to 4. The numbers of the large places stay. | Count per lane, Adrian walks through |
| 17 | People near the player differ in body, age, hair, skin, clothes and colours. People with the same body are drawn in one call, so that more people and more looks cost no draw calls. | Unit test, draw calls before and after |

### <a id="proposed-fr-125"></a>FR-125 Saba and Ueli in the style of the new people

Status: **Confirmed** by Adrian on 2 January 2027. The sample is built ([plan-025](plan/plan-025-player-figures.md)) and waits for Adrian's look. Adrian asked on 2 January 2027 for the two player characters in the same style as the new people of [FR-089](#proposed-fr-089). It changes the looks of [FR-049](#fr-049).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Saba and Ueli are built like the new people: same free base body with skeleton (CC0), same proportions, folds in the clothes, relaxed standing and walking without sliding feet. | Picture next to new people, Adrian compares |
| 2 | Both stay recognisable by hair, clothes and build as in [characters.md](characters.md): Saba with grey curls, toothpick, belly and dark red shirt; Ueli with moustache, gold glasses and edelweiss shirt. | Picture from the front and the side, Adrian compares |
| 3 | Ueli is tall and slim, about 1.88 m, Saba about 1.75 m and wide, as already confirmed in the [character changes](#proposed-characters). | Picture of both side by side |
| 4 | The faces stay stylised. No photo and no lifelike portrait of a real person is used, and nothing private. | Review of the change ([NFR-005](#nfr-005)) |
| 5 | Everything the characters can do today still works: walking, running, bike, scooter, riding along, Probetraining, Saba's punch and the choice of the character at the start. | Unit tests, browser tests on PC or Mac |
| 6 | The speed and memory goals hold on PC and phone ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). Until the model is loaded, or if it is missing, today's figure is shown. | `tools/test.sh speed` and `memory` |
| 7 | 2027 only ([NFR-013](#nfr-013)). | Test of the years |
| 8 | While they stand, on the start screen and in the game, both breathe, look around and shift their weight from one leg to the other. The feet stay in place. It stops as soon as they walk, punch, greet or hold a vehicle. | Unit tests, picture sequence, Adrian looks |
| 9 | Each does it in their own way: Saba slowly and with more sway, Ueli upright and looking around more often. | Unit test, Adrian looks |
| 10 | With «reduced motion» in the system settings they do not do this. | Unit test |

Points 8 to 10: Adrian said yes to movement while standing on 2 January 2027 and allowed building it as a sample. He has not seen it yet.

Order: first a sample of both in the preview. It is switched on in the game after Adrian likes it.

### <a id="proposed-fr-121"></a>FR-121 Buses and cars honk

Status: **Confirmed** by Adrian on 2 January 2027. Built, checked by unit tests, not heard yet.

Why: Adrian asked on 2 January 2027: «achja busse und autos hupen wenn man davor steht».

Today (read in the code, not tried): a bus or car in traffic stops before the player. Standing for 3 s with less than 4 m free, it honks once, and again every 5 to 11 s. The tone is generated, short (0.3 s), lower for the bus than for cars, and heard up to 70 m. It also honks at passers-by and at the player's parked vehicle.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | A bus or car that stands because the player or their vehicle is less than 4 m in front of it honks after 2 s. | Unit test |
| 2 | While the player stays there, it honks again every 4 to 6 s. Where there is room, it drives around after 3.5 s instead. | Unit test |
| 3 | A car honks twice, short. A bus honks once, long (1 s) and low. The van sounds between them. | Unit test, Adrian listens |
| 4 | The horn is clearly heard over the city, comes from the place of the vehicle and follows the volume «city». | Adrian listens |
| 5 | No honking at a normal halt at a bus stop when nobody stands in front. | Unit test |
| 6 | The horns are generated in the game (own, no recording). | Check of the source list |
| 7 | 2027 only. 1910 is not built yet; it gets no electric horn, its sounds are a separate requirement. | Review |

### <a id="proposed-fr-123"></a>FR-123 Balkan musician at the Vadian monument

Status: **Confirmed** by Adrian on 2 January 2027. Built in [plan-013](plan/plan-013-street-musician.md), Adrian has not seen or heard it yet.

Why: Adrian asked on 2 January 2027 for a Balkan musician in front of the Vadian monument. Figure: [Mirko](characters.md#mirko). Builds on [FR-113](#proposed-fr-113). Only 2027.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Mirko, an invented clarinet player, stands a few metres south of the Vadian monument on Marktplatz, facing away from it, with his open case in front of him. He does not block the way. Only in 2027, never in 1910 ([NFR-013](#nfr-013)). | Browser test of both years, picture |
| 2 | He is drawn with respect and without clichés: everyday clothes of his profile, no caricature of face, accent or origin. His fingers, arms and upper body move with the music. | Picture, Adrian compares |
| 3 | He plays three different tunes in turn with pauses, at least one of them in 7/8 time. | Unit test, Adrian listens |
| 4 | The tunes are composed for the game and the clarinet sound is made in the game. A traditional tune or a recording is only used if the tune is checked to be public domain and a recording is CC0 or CC BY, listed with its source ([NFR-005](#nfr-005)). | Review against the source list |
| 5 | Distance, side and volume work as for Köbi ([FR-113](#proposed-fr-113), points 5 to 7). | Unit test |
| 6 | Mirko and Köbi are never heard at the same time: they are about 90 m apart and each is silent beyond 35 m. Near Wurst-Trudi's stand the music stays quiet while somebody speaks. | Unit test with both places, Adrian walks from one to the other |
| 7 | Two or three passers-by listen and clap, as for Köbi. | Picture |
| 8 | Who stays hears once per visit «Zell mit: das goht uf sibe, nöd uf vier!», and after a whole tune «Hvala, merci vilmol!». Generated voice of his own. No money. | Unit test, Adrian listens |
| 9 | He is one entry in the content of 2027; the instrument shape and sound are added once ([NFR-014](#nfr-014)). | Content check |

### <a id="proposed-fr-120"></a>FR-120 Continue after a reload

Status: **Confirmed** by Adrian on 2 January 2027. Built, see [plan-018](plan/plan-018-continue-after-reload.md).

Why: Adrian asked on 2 January 2027 that the last position is kept in the browser. Today the place is only kept if the browser takes the page away, a reload by the player starts at the start screen.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | A reload of the same browser tab shows no start screen. The player stands at the same place (at most 3 m away) and looks in the same direction. The saved place is at most 2 seconds old. | Browser test on PC and phone |
| 2 | Figure and settings are as before (already kept today). The place is kept per year, so 2027 and 1910 never use each other's place ([NFR-013](#nfr-013)). | Unit test |
| 3 | A new tab, or a visit after the tab was closed, starts with the start screen as today. | Unit test, browser test |
| 4 | On a scooter or bike the player continues on foot at the same place. In a bus or train the player stands where they last were on foot. A mission in progress is not kept and can be started again. | Unit test, browser test |
| 5 | If the saved place cannot be read or lies outside the city, the start screen is shown. If it is inside a house, for example after an update, the player stands at the nearest free place. | Unit test |
| 6 | A place in the address has priority over the saved place. The start screen stays reachable from the game. | Browser test |
| 7 | If the page is interrupted several times in a row, the start screen is shown, as today. | Unit test |

### <a id="proposed-fr-119"></a>FR-119 Banks, Tibits and Neumarkt closer to reality

Status: **Confirmed** by Adrian on 2 January 2027. In progress, see [plan-019](plan/plan-019-banks-tibits-neumarkt.md). Adrian asked for nicer Kantonalbank, Raiffeisen and Tibits buildings and a more realistic Neumarkt.

Why: these places are well known. Today the Tibits house is a standard town house, the headquarters of the Kantonalbank has no look of its own, and the Neumarkt and the houses at the Red Square are flat.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Tibits, Bahnhofplatz 1a (former Eidgenössische Bank): light sandstone front with its division into base, floors and roof, framed windows, the small round entrance hall with the three-part relief above it (drawn neutrally, not copied), tall ground-floor windows and the lettering «tibits». | Pictures next to photos, Adrian compares |
| 2 | St.Galler Kantonalbank, headquarters in St.-Leonhard-Strasse: its real outline, number of floors, materials and window grid, a ground floor all of glass so that the building seems to float, the entrances and the name. The branch in Multergasse also shows its name. | Pictures next to photos, Adrian compares |
| 3 | Raiffeisen houses at Raiffeisenplatz: windows and piers with depth, visible entrances and lettering. Number 8 has dark, long, flat clinker bricks, five floors, a set-back top floor and box windows on the stairs to the west. | Pictures next to photos, Adrian compares |
| 4 | Neumarkt 1 to 5: window frames, joints and panels with depth instead of a flat picture, glass that reflects the sky, deep shop windows with canopies, clear entrances and structures on the roofs. Shops and signs stay where they are. | Pictures before and after, Adrian compares |
| 5 | Names are written as plain text, without copied logos or advertising. Art is a neutral placeholder. No photos of others are stored in the repository ([NFR-005](#nfr-005)). | Review |
| 6 | 2027 only ([NFR-013](#nfr-013)). The look is content where possible ([NFR-014](#nfr-014)). The speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | Test of the years, `tools/test.sh speed` and `memory` before and after |

Sample first: the Tibits house. The others are built after Adrian has seen it in the preview.

Not part of this: interiors ([FR-118](https://github.com/brandadrian/oryn-ai-portal/pull/84)), ground, kerbs, trees and street furniture, and the existing place descriptions, which stay unchanged.

Sources: [tibits, event rooms](https://www.tibits.ch/tl_files/content/file/catering/Angebot/tibits_Eventlocation_StGallen.pdf), [Saiten on the Tibits house](https://www.saiten.ch/essen-in-der-bankschalterhalle/), [RLC on the Kantonalbank](https://www.rlc.ch/de/referenzen/hauptsitz-st-galler-kantonalbank-st-gallen-263), [Raiffeisenplatz 8](https://www.swiss-arc.ch/de/projekt/neubau-geschaeftshaus-raiffeisen-schweiz/13187405), [Aepli on Neumarkt 3 to 5](https://www.aepli.ch/referenze/sanierung-neumarkt-3-4-5-st-gallen/), [Mint on Neumarkt 1 and 2](https://world-architects.com/de/mint-architecture/project/neumarkt-1-and-2). Photos are compared before building.

### <a id="proposed-fr-126"></a>FR-126 Signposts with directions

Status: **Confirmed** by Adrian on 2 January 2027, with street names in the whole city and the further destinations. Order of work in [plan-023](plan/plan-023-signs.md). Adrian wished for road signs with directions, and for more of those that already exist.

Already in the game (2027):

| Where | What |
|---|---|
| Marktplatz and Bohl, three places | Posts with the names Marktplatz, Kloster, Bahnhof, Museen, Spisergasse, the same on all three and without arrows |
| Blumenbergplatz, four places | Road signs with arrows: Gossau, Herisau, Altstätten, Appenzell, Rotmonten, Wildpark, Universität, Zentrum, parking |
| University, two places | Campus posts with a lit panel |
| Blumenbergplatz, Multergasse | Street name plates. Blue signs at the Graben and signs at the south station and church |

| # | Requirement | Checked by |
|---:|---|---|
| 1 | More road signs for drivers at the important junctions, in the Swiss colours: blue for main roads, green for the motorway, white for local destinations. The four at Blumenbergplatz stay as they are. | Drive the main roads, pictures |
| 2 | Signs for walkers in the old town and on the ways out of it, to Kloster, Bahnhof, Marktplatz and Drei Weieren, with an arrow on every board. The three posts at Marktplatz and Bohl get arrows and only the destinations that make sense from there. | Walk to each destination by following the signs |
| 3 | Every arrow points the way one has to go from that post. The direction is computed from the positions of the post and the next junction towards the destination, not typed by hand. | Unit test of all arrows, Adrian follows three routes |
| 4 | Places of the posts are the real ones where OpenStreetMap has them (31 guide posts for hikers in the game area). Where it has none, for example for road signs, they stand at the junction and the list says so. | Comparison with the map, review |
| 5 | A sign is one entry in the content: place, destinations and kind, no program code ([NFR-014](#nfr-014)). | Add one by hand |
| 6 | The frame rate and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | `tools/test.sh speed` and `memory` before and after |
| 7 | 2027 only. 1910 gets its own signs in a later requirement ([NFR-013](#nfr-013)). No logos are copied ([NFR-005](#nfr-005)). | Test of the years, review |

Sample first: the posts at Marktplatz and Bohl and one road junction.

### Decisions for FR-126

Decided by Adrian on 2 January 2027.

| # | Question | Decision |
|---:|---|---|
| 1 | Street name plates in the whole city as well? | Yes |
| 2 | Destinations for walkers besides Kloster, Bahnhof, Marktplatz and Drei Weieren? | Stadion, Universität and OpenAir as well |

Style, after photos Adrian showed on 2 January 2027: name plates are blue enamel with a white edge and drawn-in corners. A plate that explains a name hangs only where one hangs in reality, with an own short text.
### <a id="proposed-fr-127"></a>FR-127 Simple touch controls

Status: **Confirmed** by Adrian on 2 January 2027. Order of work in [plan-035](plan/plan-035-simple-touch.md). Changes [FR-014](#fr-014), [FR-049](#fr-049) and [FR-114](#proposed-fr-114).

Why: Adrian finds the controls on the phone too complicated, with too many buttons. Today nine buttons are visible on foot with Saba. Five of them cover the figure, one is only called «E» and one «Prcc».

![Sketch: today, on foot, beside a car, in the car, menu open](assets/images/touch-controls.svg)

| 1 | The joystick stays at the bottom right. Pulled a little the figure walks, pulled to the edge it runs, and the ring lights up. There is no sprint button. | Unit test, browser test |
| 2 | One wide action button at the bottom left names what is possible right now, for example «Einsteigen», «Ausleihen», «Mitfahren» or «Aussteigen». Without anything to do it is not there. No button is called «E». | Browser test on foot, beside and in a vehicle |
| 3 | Below it are two small buttons, always at the same two places: on foot «Hüpfen» and, with Saba, «Boxen», in a vehicle «Bremse» and «Hupe». | Browser test |
| 4 | A second way to ride («Selber fahren», «Ansicht») takes the place of «Boxen». So there are never more than three buttons at the bottom left. | Browser test beside a bus |
| 5 | There is no button for «Prcc». Saba still grumbles on his own, on a PC also with the key P. | Browser test |
| 6 | One menu button at the top right opens a short list: Hotspots, sound, settings, controls, and the radio in a vehicle that has one. A tap beside the list closes it. The city goes on meanwhile. | Browser test |
| 7 | The small map is at the top left without the logo and without «St. Gallen CH». In a vehicle the speed stands below the map. | Picture |
| 8 | Held upright and across, no button covers the figure, another button or a text. Every button is at least 44 x 44 px with text of at least 14 px. | The test compares the areas |
| 9 | Looking around by swiping, the large map, the phone ([FR-069](#fr-069)) and shooting by a tap ([FR-070](#proposed-fr-070)) stay as they are. On a PC nothing changes. | Existing browser tests |

Talking and buying need no action button: questions of people already appear with their own answers when the player walks up to them. The look comes from `hud.css` of [FR-105](#proposed-fr-105) part B.
### <a id="proposed-fr-130"></a>FR-130 Station as in reality

Status: **Confirmed** by Adrian on 2 January 2027. Order of work in [plan-028](plan/plan-028-station.md).

Why: Adrian asked on 2 January 2027 to make everything around the station more realistic, with photos as reference. Only 2027 ([NFR-013](#nfr-013)). Extends [FR-050](#fr-050).

What exists: station building, glass cube with binary clock, Rathaus, Hauptpost, Fachhochschule, roofs, overhead wires and the square stand at their real places. From nearby, many parts are still plain boxes. The parts are ordered by effect and built in this order.

| # | Part | Today | Requirement | Checked by |
|---:|---|---|---|---|
| 1 | Platform edge and ground | Box with thin lines, plain grey | Light concrete slab that juts out over a dark wall, one wide band of white tactile lines with fields at the junctions, asphalt with visible grain and joints. | Picture at platform 1, Adrian compares |
| 2 | Columns and roofs | Square columns with a block as foot, flat underside | Steel columns with foot, flanges and brackets. Under the roof: beams, boards, gutter and lamps. | Picture at platform 1 |
| 3 | Train hall | Plain arch | Steel trusses, timber underside and a glazed strip in the middle that lets daylight in. | Picture along the tracks |
| 4 | Tracks | Flat ballast | Sleepers, fastenings and dark ballast near the player, signals, catenary masts in lattice form. | Picture from the platform end |
| 5 | Things on the platform | Benches, boards and bins of a few boxes, no machine | Benches with slats and armrests, bins for sorted waste, ticket machine, station clock, loudspeakers, sector letters, railings with bars around the stairs. | Picture, count per platform |
| 6 | People who wait | Hardly anyone | On each platform at least 6 people on PC and 3 on a phone stand, sit, look at the board or have luggage. They use the people of [FR-089](#proposed-fr-089). | Count, browser test |
| 7 | Underpass and stairs | Plain walls | Entrances with handrails, steps with marked edges, tiles, lamps and direction signs. | Walk from the square to platform 1 |
| 8 | Bahnhofplatz | Roofs and steles of boxes | Glass and steel roofs on the bus platforms, steles with readable signs, joints in the slabs, kerbs, tree pits, slim lamps, market stall at the entrance. | Picture from the square |
| 9 | Station building and Hauptpost | Good from afar | Doors with wood and glass, lamps, window depth, rough stone at the base, SBB lettering as plain text. | Picture from 10 m |
| 10 | Rathaus and glass cube | One painted picture as facade | Panels with real depth, edges and reflections, entrance with doors. Cube with visible frosted panels. | Picture from 10 m |

For all parts:

| 11 | The player can walk everywhere as today: every platform, the stairs and the underpass stay reachable. | Browser test |
| 12 | The game keeps within [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). At the station the number of draw calls stays within the limits of the speed test. It is measured before the first part. | `tools/test.sh speed` and `memory` |
| 13 | Texts, positions and colours are content with named fields ([NFR-014](#nfr-014)). | Content check |
| 14 | Photos are only looked at, with their source in the list. No logo and no advertisement is copied ([NFR-005](#nfr-005)). | Review |

Sample first: platform 1 with parts 1, 2, 5 and 6. The rest is built after Adrian has confirmed its look.

Not part of this, because it has its own requirement or thread: trains ([FR-088](#proposed-fr-088)), real times on the boards ([FR-105](#proposed-fr-105)), people who walk (FR-111), the small park with fountain and ice cream (FR-129), signposts (FR-126), beer gardens (FR-128). The station hall from inside is on the list of [FR-118](#proposed-fr-118) and comes later, as Adrian decided on 2 January 2027.

Sources: photos of Wikimedia Commons, section «Railway station, Hauptpost, Rathaus» in [photo-references.md](assets/sources/photo-references.md).

### <a id="proposed-fr-131"></a>FR-131 Hotspots as in reality

Status: **Confirmed** by Adrian on 2 January 2027. Built after [FR-130](#proposed-fr-130).

Why: Adrian asked on 2 January 2027 to make the hotspots of the city as realistic as possible, with details. Only 2027 ([NFR-013](#nfr-013)). Extends [FR-033](#fr-033). Six places, in this order:

| # | Place | Requirement | Checked by |
|---:|---|---|---|
| 1 | Marktplatz and Bohl | Waaghaus with shutters, window grilles, arches with depth and a green and gold clock. The white stop roof with ribs and glass in between, benches and at least 8 waiting people on PC, 4 on a phone. Overhead wires with their holders. | Picture at the stop and in front of the Waaghaus |
| 2 | Spisergasse | Oriels with painted and carved fields, wrought iron lanterns on curved arms, awnings, goods and boards in front of the shops, a drain line in the cobbles. | Picture from both ends |
| 3 | Multergasse and Vadian | Balconies with iron bars, window frames with depth, lamps on wires across the lane. The Vadian figure with folds, face and hands instead of balls and sticks. | Picture in the lane, picture from 5 m |
| 4 | Broderbrunnen | Figures with real body shapes, bronze with green and dark patches, shield with ornaments, water that runs and ripples in the basin. | Picture from 5 m, Adrian looks at the water |
| 5 | Klosterplatz and Karlstor | Rubble stone, relief and small barred windows at the Karlstor. Window depth and ornaments at the cathedral front, edges between lawn and path. | Picture per building |
| 6 | Blumenbergplatz | Worn road markings, kerbs, masts and traffic lights with real shapes, window depth at the large houses. | Picture from the crossing |

For all places:

| 7 | Each place is compared with at least three photos before it is built. What is already good stays as it is. | List in the plan |
| 8 | Each place is one pull request with pictures before and after. | Review |
| 9 | Points 11 to 14 of [FR-130](#proposed-fr-130) apply here too. | As there |

Sample first: the Waaghaus and the stop roof at Marktplatz Bohl.

Not compared in detail yet: Klosterplatz and Blumenbergplatz. Their points can change after step 7, then Adrian is told.

Not part of this: the Stadtpark, which moved to FR-136 (museum quarter to OLMA), Drei Weieren ([FR-110](#proposed-fr-110)), Neumarkt and the banks (FR-119), Roter Platz, kerbs and grounds of the whole city ([FR-089](#proposed-fr-089)), guests outside restaurants (FR-128).

Decision of Adrian on 2 January 2027: the order is right, more places come later.

Sources: photos of Wikimedia Commons, section «Hotspots for FR-131» in [photo-references.md](assets/sources/photo-references.md).
### <a id="proposed-fr-129"></a>FR-129 Small parks at the station

Status: **Confirmed** by Adrian on 2 January 2027, with the proposals for the open questions below. Order of work and results in [plan-027](plan/plan-027-station-parks.md). 2027 only ([NFR-013](#nfr-013)).

Why: Adrian asked on 2 January 2027: «beim bahnhof hat es so einen park mit einem brunnen, dort ist immer so eine esdiele und leute die auf den bänken sitzen» (a park with a fountain at the station, with an ice cream parlour and people on the benches). Asked which place, Adrian answered «alle drei»: all three below.

| Place | In the game about | In reality | In the game before |
|---|---|---|---|
| Bahnhofpärkli, beside the town hall at the start of Poststrasse | x -411, z 11 | Small gravel park with two rows of trees, high flower beds, many seats, a fountain and the bronze «Schreitende mit erhobenen Armen» by Wilhelm Meier ([city brochure on the station square](https://www.stadt.sg.ch/home/raum-umwelt/staedtische-projekte/realisierte-projekte/tiefbauamt/_jcr_content/Par/stsg_accordion_list/AccordionListPar/stsg_accordion/AccordionPar/downloadlist/DownloadListPar/download.ocFile/201549_Stadt_SG_Bahnhofbrosch_low.pdf), page 23). OpenStreetMap has a drinking fountain made of a stone block there ([node](https://www.openstreetmap.org/node/9946768625), [park](https://www.openstreetmap.org/way/635407881)). | Lawn with a path and trees, no fountain, no benches, no figure |
| Kornhausplatz, in front of the station | x -440, z 145 | Lämmlerbrunnen (the textile sculpture), seats under groups of trees, outdoor restaurants, floor of large natural stone slabs (same brochure, page 25) | Fountain, trees and benches are drawn already |
| Leonhardspärkli | x -657, z 378 | Round fountain with the almost life-size figure «Mädchen mit Krug» by Wilhelm Meier, 1927 ([Wikipedia](https://de.wikipedia.org/wiki/Brunnen_im_Leonhardspärkli_(St._Gallen))) | About 24 trees in the map data. No fountain. Benches only along the paths further out. |

No source was found for a real ice cream parlour at any of the three places. The ice cream in the game is invented.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Each of the three places has its fountain at the real spot and in the real shape, with moving water. The figure and the sculptures are simplified own shapes. | Pictures from street level next to photos, Adrian compares |
| 2 | A quiet splashing is heard near each fountain, louder when closer, silent beyond 25 m. It follows the volume setting ([FR-067](#fr-067)). | Unit test, Adrian listens |
| 3 | Trees, flower beds and ground are as in reality: lawn only where there is lawn, gravel in the Bahnhofpärkli, stone slabs on Kornhausplatz. | Compare with map and photos |
| 4 | Each place has benches, and people sit on some of them: at least 4 sitting figures per place, never all benches taken. A phone may show fewer, but at least 2. People do not stand or sit inside each other or inside things. | Count, picture on PC and phone |
| 5 | An ice cream stand with an invented name stands at each place. The player gets a glace there and sees it in the hand, as at the Milchhüsli. The name is plain text, no logo or brand is copied. | Buy one at each stand |
| 6 | The places stay open to walk through. Stands and benches block no path, road, stop or entrance. Nothing is put beside the main entrance on Bahnhofplatz, where the chestnut stand of FR-137 belongs. | Walk through all three |
| 7 | At these places a phone draws at most 1,200 objects per picture (draw calls), a PC at most 1,800, and the frame rate goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002)). | Measurement |
| 8 | Pictures and sounds are made for the game or are CC0 or CC BY with their source listed ([NFR-005](#nfr-005)). | Review against the source list |
| 9 | The places, stands, benches and people are content entries, not program code of their own for each place ([NFR-014](#nfr-014)). | Content check |
| 10 | 1910 stays unchanged ([NFR-013](#nfr-013)). | Test of the years |

Reused, not built again: the ice cream and its sale from the Milchhüsli at Drei Weieren, the fountain sound of the game's sounds, the fountain, trees and benches that Kornhausplatz has already, and, once they are merged, the new figures (PR [97](https://github.com/brandadrian/oryn-ai-portal/pull/97)), benches (PR [94](https://github.com/brandadrian/oryn-ai-portal/pull/94)), grass and trees (PR [98](https://github.com/brandadrian/oryn-ai-portal/pull/98)) and kiosk (PR [102](https://github.com/brandadrian/oryn-ai-portal/pull/102)).

Open questions, each answered with the proposal:

1. Ice cream at all three places or only at one? Proposal: at all three, the same small stand each time.
2. Name of the stand? Proposal: «Glace am Brunne».
3. Which place is the sample? Proposal: Bahnhofpärkli, because a park with a fountain at the station fits it best.

Sample first: one place complete with fountain, water sound, benches, people and ice cream stand. Adrian then asked to build everything, so the other two followed at once, and Adrian still gets pictures of all three.

### <a id="proposed-fr-128"></a>FR-128 Restaurants with guests outside

Status: **Confirmed** by Adrian on 2 January 2027. Adrian liked the sample on the same day: «gartenbeiz mache überall in dem stil das ist cool». Built at all places below, see [plan-026](plan/plan-026-beer-gardens.md). Speed, memory and sound are not tested yet.

Why: Adrian asked on 2 January 2027 for the gardens of Gasthof Schwanen, Splügen and Wirtschaft zur alten Post, with sunshades, guests and the sound of a restaurant (clinking, talking, laughing), and for the restaurants at US-Mex and Blumenbergplatz. His measure: «einfach dezent belebter». Only 2027 ([NFR-013](#nfr-013)).

What existed before: café tables at several places of the old town, among them four in front of US-Mex, all without guests. The terrace sound of [FR-108](#proposed-fr-108-lively) plays at 13 places, at none of the three gardens. People who stand in front of bars with a glass are part of FR-111 and are not repeated here.

| 1 | Every place of the first table below has tables, chairs or benches and sunshades outside, on the side where they are in reality. Trees or a pergola only where a photo or Adrian confirms them. | Picture per place, Adrian compares |
| 2 | On a PC about a third of the tables are taken, with two to four guests each. They sit, talk and have drinks. On a phone about half as many guests. | Count per place |
| 3 | The guests are the new people of [FR-089](#proposed-fr-089). They look different from each other and do not all move at the same time. | Adrian looks |
| 4 | Talking, clinking glasses and now and then a laugh are heard, quietly and only nearby: not louder than the terraces of today, silent beyond 28 m. It gets quieter with fewer visible guests. No word can be understood. No new recording. | Unit test of the level, Adrian listens |
| 5 | The way to the door, the pavement and the carriageway stay free, and the player can walk past. | Walk to each door |
| 6 | The name of a restaurant is plain text. No logo is copied, no photo without a free licence is in the repository ([NFR-005](#nfr-005)). | Review |
| 7 | «Beer garden» is one building block. Another restaurant is one entry in the content: place, direction, tables. The sunshade colour and the share of taken tables are the same for all ([NFR-009](#nfr-009), [NFR-014](#nfr-014)). | Add one entry |
| 8 | The speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). If not, the number of guests goes down first. | `tools/test.sh speed` and `memory` |
| 9 | Nothing of it appears in 1910. | Test of the years |

Point 2 replaces point 12 of FR-111 («more than half of their tables»), also for the tables that are already in the game. Decided by Adrian on 2 January 2027: «ein drittel der tische besetzt ja».

#### Places

Asked for by Adrian. The numbers of tables are assumptions.

| Place | Address | Outside according to | In the game today | Tables |
|---|---|---|---|---:|
| Gasthof Schwanen | Webergasse 23 | [Cvent](https://www.cvent.com/venues/st-gallen/hotel/schwanen-hotel-restaurant/venue-fc8a3b53-9fe6-424d-8ee4-fa5f99775bb6): 80 seats outside. [Closed since October 2023](https://stgallen24.ch/articles/334610-der-schwanen-soll-zu-neuem-leben-erwachen), future open (August 2025) | House and name | 12 |
| Restaurant Splügen | St. Georgen-Strasse 4 | [Own website](https://www.xn--restaurantsplgen-vzb.ch/about): summer garden | House. The garden lies at the car park, on the side away from the abbey (Adrian, 2 January 2027) | 8 |
| Wirtschaft zur alten Post | Gallusstrasse 4 | [MySwitzerland](https://www.myswitzerland.com/de-de/erlebnisse/essen-trinken/restaurant/wirtschaft-zur-alten-post/): terrace, street café in summer | House | 6 |
| US-Mex | Bohl 4 | [Restaurant Guru](https://restaurantguru.com/US-Mex-Saint-Gallen): outdoor seating | House, name, 4 tables | 4, as today |
| Restaurant at Blumenbergplatz 6 | Blumenbergplatz 6 | [Speisekarte.menu](https://speisekarte.menu/restaurants/st-gallen/blumenberg): seats outside on the square, under the name Blumenberg. [Lunchgate](https://www.lunchgate.ch/restaurant/paparazzo-bar/) and the map data name Paparazzo Bar there | House | 4 |

Proposed in addition, built after the places above. The numbers of tables are assumptions.

| Place | Outside according to | Tables |
|---|---|---:|
| Restaurant Marktplatz, Neugasse 2 | [MySwitzerland](https://www.myswitzerland.com/de-ch/erlebnisse/essen-trinken/restaurant/restaurant-marktplatz/): garden terrace on two floors. One floor is built | 5 |
| Drahtseilbähnli, St. Georgen-Strasse 3 | [Falstaff](https://www.falstaff.com/en/listings/outdoor-dining-area-restaurants-in-st-gallen), [Restaurant Guru](https://de.restaurantguru.com/outdoor-Saint-Gallen-m9640) | 4 |
| Genuss Manufaktur Neubad, Bankgasse 6 | [Falstaff](https://www.falstaff.com/en/listings/outdoor-dining-area-restaurants-in-st-gallen) | 3 |
| Hans im Glück, Osteria San Gallo, Stars and Stripes, Burgermeister at Spisertor | [Restaurant Guru](https://de.restaurantguru.com/outdoor-Saint-Gallen-m9640), from reviews | 4, 1, 4, 4. At Osteria San Gallo the street leaves no more room |

The café tables that were in the game before have the same look and guests now: Bärenplatz, Starbucks and Kölbener with 3 tables each, Gallusstrasse, Blumenmarkt, Bierfalken, Café Olé and Blum Kaffee with 2 each. The group in Marktgasse stood inside a house and is gone. The terraces at Seeger, südbar, Neugasse, Roter Platz and Neumarkt keep their own look ([FR-056](#fr-056)) and have guests now.

No source for seats outside was found for the Meeting Point at Blumenbergplatz 9, so it is left out.

Sample first: Wirtschaft zur alten Post, because its side to the street is known. The rest followed after Adrian had confirmed the look.

#### Open questions for FR-128

| # | Question | Proposal |
| 1 | Schwanen is closed in reality. Show it open with guests? | Yes |
| 2 | On which side of the house is the garden of Schwanen? No plan or free photo was found that shows it. A newspaper places the house [at Gallusplatz](https://www.businessclassost.ch/article/228156-wqlbmhch). | On the side of Gallusplatz. Built like this, still an assumption |
### <a id="proposed-fr-136"></a>FR-136 Museum quarter as in reality

Status: **Confirmed** by Adrian on 2 January 2027 for the whole of it, before he has seen the sample. He gets the pictures of each stage and can still change the look.

Why: Adrian asked on 2 January 2027 to make the museum quarter more realistic, from the Waaghaus past the Kantonsschule and the Stadtpark to the Olma. Outside only, 2027 only ([NFR-013](#nfr-013)). Extends [FR-043](#fr-043). Facts and sources: [museum-quarter.md](assets/sources/museum-quarter.md).

| # | Part | Today | Requirement | Checked by |
|---:|---|---|---|---|
| 1 | Kulturmuseum (Museumstrasse 50) | Plain house without details | Neoclassical museum: broad west front with six tall Ionic columns over both storeys, stairs and raised terrace, columns again on the east side, hipped roof with dormers | Picture from the terrace and from Parkstrasse |
| 2 | Voliere and pond | Only the water | The listed aviary building beside the Kulturmuseum with its pond, fountain and footbridge, in its state of 2027 (question 1) | Picture from the path |
| 3 | Stadtpark | Lawns, paths and trees of the map | Paths with edges, old trees, the round fountain bed in front of the Kunstmuseum, the oval garden with beds, benches, the Frauenpavillon. Art in the park only as a neutral placeholder | Walk from the theatre to the Kulturmuseum |
| 4 | Kunstmuseum | Facade by hand, good from afar | Compare with photos: steps, doors, window depth, the curved terrace on the park side | Picture from the park |
| 5 | Theatre and forecourt | Folded concrete with planted walkway | State since 2023: board-marked concrete, small canopy, extension at the north-west corner, gravel forecourt with new trees and fountain | Picture from the forecourt |
| 6 | Tonhalle | Facade with round bay | Compare with photos: steps, iron and glass canopy over the door, lamps, grooves in the plaster | Picture from the steps |
| 7 | Kantonsschule am Burggraben | Front of the old town kit | Main building of 1856 by Kubly with cornices, window surrounds and portal; the annexe of 1964 as a building of its own time; the small Kantonsschulpark | Picture from the Burggraben |
| 8 | Museumstrasse and the way to the Olma | Streets of the map | Kerbs, parking bays, trees and lamps up to the edge of the grounds of [FR-138](#proposed-fr-138) | Walk along the street |

For all parts:

| # | Requirement | Checked by |
|---:|---|---|
| 9 | Each building is compared with at least three photos or plans before it is built. What could not be verified is named in the plan and not invented as a fact. | List in the plan |
| 10 | Every path of today stays walkable, and nobody walks on a carriageway ([FR-111](#fr-111)). | Browser test |
| 11 | No new textures, because phones are close to the memory limit: existing surfaces are used again. At most 1,200 draw calls and 1.8 million triangles on a phone, 1,800 and 3.5 million on a PC. [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011) hold. | `tools/test.sh speed` and `memory` |
| 12 | Existing texts of the places stay. Names appear as plain text, no logo is copied. Pictures in the repository are CC0, CC BY with credit, or made in the game ([NFR-005](#nfr-005)). | Review |

Sample first: the west front of the Kulturmuseum with steps and terrace.

Not part of this: Waaghaus and stop roof (FR-131), ordinary house fronts (FR-134), leaves, grass and grounds ([FR-104](#proposed-fr-104), [FR-106](#proposed-fr-106)), insides ([FR-118](#proposed-fr-118)). The Stadtpark moves here from FR-131. The Naturmuseum is not in this area.

| # | Assumption, open to change by Adrian | Chosen |
|---:|---|---|
| 1 | The Voliere closed at the end of 2025 and becomes a hen house. What does the game show? | The listed building with hens, without the shop |
| 2 | Order after the sample? | As in the table |

Plan: [plan-033](plan/plan-033-museum-quarter.md).

### <a id="proposed-fr-138"></a>FR-138 Olma grounds on a normal day

Status: **Confirmed** by Adrian on 2 January 2027 for the whole of it, before he has seen the sample. He gets the pictures of each stage and can still change the look.

Why: Adrian asked on 2 January 2027 for the basics of the Olma, still without people, so that the surroundings look good. 2027 only ([NFR-013](#nfr-013)). Extends [FR-045](#fr-045). The fair itself stays in [FR-064](#proposed-fr-064) and [FR-107](#proposed-fr-107) and is built on top of this. Facts and sources: [olma.md](assets/sources/olma.md#normal-day).

| # | Part | Today | Requirement | Checked by |
|---:|---|---|---|---|
| 1 | St.Galler Kantonalbank Halle | Plain hall | Dark textured concrete piers as base, concrete ring above, glazed foyer towards the grounds, flat roof with solar panels and a separate strip along the north-west side. Name as plain text | Picture from the forecourt |
| 2 | Halls 2, 3, 4 and 5 | Same sheet-metal look for all | Row along St. Jakob-Strasse with its lower linking blocks, light roofs with solar panels, doors, number on each hall | Walk along the street |
| 3 | Hall 9 | Same sheet-metal look | Large dark roof with many small skylights, steel, timber, glass and concrete | Picture from the forecourt |
| 4 | Arena and Hall 7 | Closed block and plain hall | Open oval of sand with stands. Hall 7 as a triangle with a planted roof. Replaces the arena part of [FR-064](#proposed-fr-064) point 1 | Walk into the arena |
| 5 | Forecourts and paths | Ground of the map | Asphalt with joints and wear, the light curved path between the halls, gravel area, green strip along Splügenstrasse, kerbs | Walk across the grounds |
| 6 | Trees, fences, signs | None by hand | Trees where the aerial photo shows them, gates and fences that stand open, hall numbers and direction signs, lamps, bollards | Picture, walk |

For all parts:

| # | Requirement | Checked by |
|---:|---|---|
| 7 | No visitors, stalls, animals, banners or fair decoration. Nothing blocks the places of [FR-064](#proposed-fr-064) for stalls and rides. | Look, review |
| 8 | The player can walk everywhere between the halls and into the arena. The halls stay closed. | Browser test |
| 9 | Points 9 to 12 of [FR-136](#proposed-fr-136) apply here too. | As there |

Sample first: the St.Galler Kantonalbank Halle with the forecourt in front of it.

| # | Assumption, open to change by Adrian | Chosen |
|---:|---|---|
| 1 | The canopy, roof lantern and surroundings of the new hall were to follow within about four years of its opening in 2024. Their state in 2027 is not verified. Show them? | No, as in the latest aerial photo |

Plan: [plan-036](plan/plan-036-olma-grounds.md).

### <a id="proposed-fr-137"></a>FR-137 Market crier, chestnut seller and Pipo's greeting

Status: **Confirmed** by Adrian on 2 January 2027. Pipo's greeting is built in [plan-034](plan/plan-034-pipo-greeting.md), checked by unit tests, not looked at or heard in the running game yet.

The Magenbrot crier and the chestnut seller are **postponed** by Adrian on 2 January 2027 until there are better recordings. Their first version is not part of the game. It is on the branch `feat/fr-137-market-callers`, commit `aaf8e80`.

Why: Adrian asked on 2 January 2027 for more life through voices: somebody who cries «Rohner Magebrot!» as on a market, hot chestnuts at the station, and a greeting of Pipo at the start. Only 2027, 1910 stays unchanged ([NFR-013](#nfr-013)).

| # | Requirement | Checked by | State |
|---:|---|---|---|
| 1 | An invented market crier stands at a Magenbrot stand on Marktplatz. The stand says «Rohner Magenbrot» in plain letters, not a copied logo, and the figure stands for nobody of the company. It blocks no way. Only in 2027. | Unit test of the place, picture | Postponed |
| 2 | The crier calls only «Rohner Magebrot!», drawn out as on a market, in three slightly different intonations in turn. | Unit test, Adrian listens | Postponed |
| 3 | The call is only heard near the stand, comes from its place and has pauses in between, so that it does not get on one's nerves. | Unit test of distance and pause, Adrian walks around | Postponed |
| 4 | An invented chestnut seller with a stall and an oven stands all year on Bahnhofplatz, outside at the main entrance and not on the platforms. The wooden stall with a roof is also the market stall at the entrance of FR-130, no second one is built. It overlaps nothing and leaves ways and entrances free. Its place is one value in the content. | Unit test of the place, look in the running game | Postponed |
| 5 | The seller calls «Heissi Maroni!» when the player is near, with pauses. | Unit test | Postponed |
| 6 | With E, on a phone with the button, the player buys a bag of chestnuts, in the same way as at Wurst-Trudi's sausage stand ([FR-068](#fr-068)). | Unit test, browser test on PC and phone | Postponed |
| 7 | At every start of the game, after «Los gehts», Pipo says «Hoi mitenand», once per start. Away from him it comes as a short radio call with subtitle, near him he waves and says it directly. | Unit test, Adrian listens | Built |
| 8 | When the game goes on after a reload ([FR-120](#proposed-fr-120)), the greeting comes after the first click or key press, when the browser allows sound. | Unit test, browser test | Built |
| 9 | The call «Hoi mitänaaaand» of [FR-052](#fr-052) stays, but never follows the greeting directly. | Unit test | Built |
| 10 | Voices are made with the free voice generator of the game, never after a real person, and sounds are CC0, CC BY with the author named or own ([NFR-005](#nfr-005)). They follow the volume settings ([FR-054](#fr-054)) and never start before the first input. | Check of the source list, unit test | Built for the greeting |
| 11 | Both figures look like the new people of [FR-089](#proposed-fr-089). | Picture, Adrian compares | Postponed |
### <a id="proposed-fr-133"></a>FR-133 Haus des Döners

Status: **Confirmed** by Adrian on 2 January 2027, with the proposals for the open questions. The sample is built, the rest is not. Order of work and tests: [plan-031](plan/plan-031-haus-des-doeners.md).

Why: Adrian asked on 2 January 2027: «mach noch haus der döners in der spisergasse möglichst realistisch, man kann rein und einen döner bestellen. der inhaber ist immer gut gelaunt und begrüsst jeden mit "Chef"». Figure: [the Döner man](characters.md#doener-man). Facts and sources: [interiors.md](assets/sources/interiors.md#haus-des-döners-spisergasse-41). Only 2027.

Before: the house Spisergasse 41/43 with its colour and the shop name as a sign, the front painted and closed.

Relation to other requirements: this is one shop of [FR-016](#fr-016). [FR-118](#proposed-fr-118) keeps all other interiors for later, Adrian asked for this one now.

| 1 | The shop is on the ground floor of Spisergasse 41. It has a real shop window with glass through which the inside is seen, an open door and the name «Haus des Döners» as plain lettering. The neighbouring shops and the upper floors stay as they are. | Picture from the lane, Adrian compares |
| 2 | The player walks through the door and out again without a loading screen and without getting stuck. The camera stays inside the room and does not show the back of walls. | Browser test on PC and phone |
| 3 | Inside there are a counter near the entrance, a turning Döner spit with a glowing grill, a display with salad and sauces, a menu board, at least three tables with chairs, lamps and hanging plants, black walls and a wooden floor. | Picture |
| 4 | Two to four guests sit at the tables or wait at the counter. They leave the way from the door to the counter free. | Picture, browser test |
| 5 | The man behind the counter greets the player once per visit when they come in, and always with «Chef». The same greeting goes to every player figure. He has at least six greetings in turn and never uses the same one twice in a row. Voice and speech bubble. | Unit test, Adrian listens |
| 6 | At the counter the game offers «E Döner bstelle». He asks «Was dörfs si, Chef?», and the player picks one of three: «Mit allem», «Ohni Zwieble» or «Mit Scharf». It costs nothing, as the Glace of [FR-110](#proposed-fr-110). | Browser test on PC and phone |
| 7 | He cuts meat from the spit and hands the Döner over within 4 seconds, with «Bitte sehr, Chef. En Guete!» or another line. | Browser test |
| 8 | The figure holds the Döner in its hand, it gets smaller with the bites and is eaten within 30 seconds, while walking inside and outside is possible. Water or a vehicle ends it. There is one hand: with a Glace or something from Kiosk Georg in it, nothing can be ordered, and the other way round. | Unit test |
| 9 | When the player leaves, he calls a goodbye with «Chef». He is never annoyed, also if nothing is ordered. | Unit test, review of the lines |
| 10 | Quiet sounds inside: sizzling at the spit and a low murmur. The sounds of the lane are muffled. Own or free sounds, listed with their source. | Adrian listens |
| 11 | The inside is loaded near the shop and removed when the player is far away. From a distance it costs no draw calls. Frame rate and memory meet [NFR-001](#nfr-001), [NFR-002](#nfr-002) and [NFR-011](#nfr-011). | `tools/test.sh speed` and `memory` before and after |
| 12 | The man is invented and has nothing of the real owners: no name, face or voice. No cliché about origin. No copied logo, menu, prices, packaging or advertising. Photos are only looked at ([NFR-005](#nfr-005)). | Review |
| 13 | Nothing of it exists in 1910 ([NFR-013](#nfr-013)). Lines, kinds and menu board are content entries ([NFR-014](#nfr-014)). | `tools/test.sh years`, content check |

Sample first: the front with the open door, the room with counter and spit, and the man with one greeting. Ordering, eating, guests, all lines and sounds follow after Adrian has confirmed the look.

Not part of this: upper floors, kitchen, toilets, the neighbouring shops, money, opening hours, a mission.

### Open questions for FR-133

Decided by Adrian on 2 January 2027 as proposed. He sent no photo.

| 1 | No picture of this front or of the inside was found. Does Adrian have one or two photos? | Without photos: inside like the described branch in Bremen (black walls, wooden floor, hanging plants), front plain and dark |
| 2 | Three kinds to pick from, or one Döner with a single press? | Three: «Mit allem», «Ohni Zwieble», «Mit Scharf» |

### <a id="proposed-fr-132"></a>FR-132 Berit Sitterstadion as in reality

Status: **Confirmed** by Adrian on 2 January 2027, after the pictures of the sample («stadion ist super»). All points are built, the browser tests on a Mac or PC are open. Results: [plan-030](plan/plan-030-berit-sitterstadion.md).

Why: Adrian asked on 2 January 2027 to make the stadium of St. Gallen still more realistic, with its new name, and to look online at how it and its surroundings look. This supplements [FR-044](#fr-044) and says how it is checked. Facts, sources and the comparison with the game: [stadium-2027.md](assets/sources/stadium-2027.md). Only 2027.

| # | Requirement | Checked by |
|---:|---|---|
| 1 | The stadium is called «Berit Sitterstadion» everywhere in the game: start screen, list of places, map, search, signposts and texts. The old names Kybunpark and AFG Arena only remain as search words. Apart from the name, the texts about places stay unchanged. | Search in the content, search field |
| 2 | «BERIT SITTERSTADION» stands in white letters, about 75 m wide, on the edge of the roof in the north and in the south. Plain text, no logo of the sponsor or the club. | Picture next to the sign application of the city |
| 3 | The base has its real height: shops at the level of the street, above them the concrete terrace about 6 m higher, and the stands begin on the terrace. The grass slope in front of the shops is gone. | Side view, walk along the shops and over the terrace |
| 4 | Outer side of the stands as on the photos: grey steel frames with a second slanting strut, stepped underside, light perforated band, open gap below the roof. | Pictures side by side |
| 5 | Roof: light metal with solar panels in fields, as on the aerial photo. | Top view next to the aerial photo |
| 6 | Forecourt in the south-east: paved instead of grass, trees in rows, low concrete wall at Zürcher Strasse, the advertising column with its separate title. | Top view, walk across |
| 7 | IKEA in the east is a blue hall with a yellow entrance side, a green roof with solar panels and its name as plain text. The building in the west has glass sides and a green roof. | Pictures side by side |
| 8 | The pedestrian bridges over Zürcher Strasse and the motorway are dark steel bridges that end on the terrace. They can be walked on. | Walk over all four |
| 9 | Surroundings: lanes and arrows of Zürcher Strasse, motorway with its slip roads, the halls and Westcenter south of the street, car parks, the way to the station Winkeln, trees as on the aerial photo. | Top view, compare six places |
| 10 | North side with its glass front and the entrances are compared with at least two photos each before they are changed. | Pictures side by side |
| 11 | At most 1200 draw calls on a phone and 1800 on a PC at the stadium. Speed and memory goals hold ([NFR-001](#nfr-001), [NFR-002](#nfr-002), [NFR-011](#nfr-011)). | `tools/test.sh speed` and `memory` before and after |
| 12 | No photo is used as a picture in the game unless its licence allows it and it is listed ([NFR-005](#nfr-005)). In 1910 nothing changes ([NFR-013](#nfr-013)). | Review, test of the years |

Sample first: the south side with points 1 to 7. Points 8 to 10 and the finishing follow after Adrian has confirmed the look.

Not part of this: running match, fans and derby ([FR-098](#proposed-fr-098)), which come at the very end, and rooms inside the shopping centre ([FR-118](#proposed-fr-118)).

### Open questions for FR-132

| # | Question | Proposal |
|---:|---|---|
| 1 | Does the look of the sample fit, and should the rest be built like this? | Yes, decided by Adrian on 2 January 2027 |
| 2 | May the shops on the advertising column and the fronts carry their real names as plain text, as elsewhere in the city? | Already decided for the whole game in [ADR 0015](adr/0015-real-names-of-shops-and-brands.md): yes. Here as plain text without logos |

### <a id="proposed-fr-134"></a>FR-134 Lived-in facades

Status: **Confirmed** by Adrian on 2 January 2027. Released for the whole city by Adrian on the same day («ich akzeptiere alles baue mal»). Built; he has not seen the pictures of the running game yet.

Why: proposed on 2 January 2027, because the facades look smooth and clean. Adrian: «ja mach mal 1 bis 4», this is point 2. It adds to [FR-030](#fr-030) and [FR-042](#fr-042).

| # | Requirement | Checked by |
|---:|---|---|
| 1 | Plastered walls show rough plaster from close by. The colour of the house stays recognisable. | Picture before and after, Adrian compares |
| 2 | Light stains: dirt below the eave and at the foot, streaks below some windows, a few pale patches. No house looks run down. | Picture, Adrian compares |
| 3 | Some old houses have shutters beside the windows. Shutters never overlap and are left out where the wall is too narrow. | Unit test, picture |
| 4 | Some windows have boxes with leaves and blossoms. | Picture |
| 5 | Light is seen behind single windows, at most 3 of 10 per house. | Unit test, picture |
| 6 | Which house gets what is content of 2027 and can be changed without code ([NFR-014](#nfr-014)). Nothing changes in 1910 ([NFR-013](#nfr-013)). | Content check, review |
| 7 | All pictures are painted by the game. Real photos are only a model, none is used in the game ([NFR-005](#nfr-005)). | Review |
| 8 | At most 1800 draw calls and 3.5 million triangles on a PC, 1200 and 1.8 million on a phone, and the memory goal holds ([NFR-011](#nfr-011)). Quality «Niedrig», the start level of a phone, loads no new picture: the row at Marktplatz gets shutters, boxes and plain light there, the rest of the city stays as it is. | `tools/test.sh speed` and `memory` |

Sample first: the row of houses on the north side of Marktplatz, from number 24 to Ryser Optik. Then the houses of the building kit in the old town and the districts. Shutters, flower boxes, stains and lit windows are invented there; the models drawn after the photos of the city had none, except the boxes at Ryser Optik. The banks, Tibits, Neumarkt and the hotspots belong to [FR-119](#proposed-fr-119) and are not touched.

Order of work and test results: [plan-032](plan/plan-032-facades.md).

### <a id="proposed-fr-141"></a>FR-141 Real dialect recordings

Status: **Confirmed** by Adrian on 2 January 2027, with the proposals for the open questions. The speaker agreed on the same day that the voice is public. Not built yet, and no recording is in the repository. Order of work and tests: [plan-038](plan/plan-038-dialect-recordings.md).

Why: Adrian sent 47 short recordings in St. Gallen dialect on 2 January 2027, and the raw version they were cut from, and asked what can be made of them. He added that the sentences are to be spread at random and in different pitches. Real voices make the city more alive than generated ones.

**What is known:** the assignment below follows **only the file names**. Claude cannot listen to recordings, so the exact wording, the tone and the voice (man, woman, age) are open.

| Measured | Result |
|---|---|
| Length | 47 clips of 0.8 to 2.7 s, 65 s together |
| Format | WAV, 48 kHz, 16 bit, mono, 6.3 MB. As MP3 like the other voices about 0.35 MB |
| Loudness | -17.8 to -21.6 LUFS, peaks at most -1.3 dB: even, nothing overdriven. `11_hoi_wie_gohts` and `47_jetzt_langets` are the quietest |
| Edges | At most 0.15 s of silence, every clip starts and ends quietly, none looks cut off |
| Raw version | 2 minutes. All clips come from it, it holds no further sentence |

| # | Requirement | Checked by |
|---:|---|---|
| 1 | No recording is pushed before the speaker agrees that the voice is public, also in a changed pitch: in the game and in this public repository, where a file stays in the history even after it is deleted. The consent is noted in [QUELLEN.md](assets/sources/QUELLEN.md) without the speaker's name, unless the speaker wants to be named. Only the clips that the game uses go into the repository, without metadata, and never the raw version. | Review before the first push |
| 2 | The recordings are used as in the table below. A speech bubble shows the sentence exactly as it is spoken. | Unit test that every line has its file, Adrian listens |
| 3 | [Walti](characters.md#walti) speaks with the real voice only, never mixed with his generated one. Sentences without a recording are dropped for him, except «Sowieso ohni!», which stays as a speech bubble without sound until it is recorded. | Unit test, Adrian listens |
| 4 | Pipo and Wurst-Trudi keep their voices. The parodies never get this voice. | Unit test of the voices per figure |
| 5 | All recordings are one voice, so it is played in different pitches and sounds like several people. Every figure keeps its own pitch: Walti the original, the spectator and every passer-by a fixed one between about two semitones lower and two higher. The pitch is changed while playing, without more files. Only figures that fit the voice use it. | Unit test, Adrian listens whether it still sounds natural |
| 6 | The sentences of passers-by are spread at random over the people in the street. They speak only close to the player (8 m), at most once every 40 seconds, and no sentence comes again before the others of its group were used. Sentences that only fit one place, such as the sausage stand or «Goal», stay there. | Unit test with fixed random numbers |
| 7 | Two figures with this voice never talk at the same time, and two that stand within 30 m of each other differ by at least one semitone. | Unit test |
| 8 | An invented spectator stands at the edge of the pitch at Espenmoos ([FR-070](#fr-070)) and comments the shots. He never talks over Barnetta or Zellweger and blocks no way. | Unit test, picture |
| 9 | The files have the format and the loudness of the other voices, follow the volume settings ([FR-054](#fr-054)) and are loaded only when they are needed. | Unit test, measurement |
| 10 | Only 2027, 1910 stays unchanged ([NFR-013](#nfr-013)). | Unit test |

| Who | When | Recordings |
|---|---|---|
| Walti, Marktplatz | The player comes near | 01, 10 `hets_no_wuerscht` |
| Walti | The player stays near | 14 `lust_uf_e_worscht`, 19 `nimm_au_eini` |
| Walti | The player bought a sausage without mustard | 22 `en_guete`, 23 `loh_ders_schmecke` |
| Passers-by | The player comes near | 02, 07 `hoi_mitenand`, 11 `hoi_wie_gohts`, 18 `sali` |
| Passers-by | The player walks on | 12 `schoene_tag`, 13 `wieder_vorbii` |
| Passers-by | The player stands in front of them for a while | 25 `hae_wa_luegsch`, 04, 09 `du_luegsch_gaell`, 30 `jetzt_stuunsch`, 27 `jo_jo` |
| Passers-by | Horn or near miss ([FR-024](#fr-024)) | 29 `du_bisch_mer_no_eine`, 42 `noed_scho_wieder`, 43 `da_gits_doch_noed`, 44 `so_en_saich`, 45 `also_wuerkli`, 47 `jetzt_langets` |
| Spectator, Espenmoos | The player starts, or waits long before the shot | 05, 06 `hopp_san_galle`, 34 `jetzt_aber_los`, 35 `chom_chom` |
| Spectator | Goal | 36 `goal`, 37 `sensationell`, 38 `unglaublich`, 39 `so_mue_da_sii`, 33 `jo_genau_so`, 26 `anders_erwartet`, 28 `noed_denkt` |
| Spectator | Miss, post or save | 46 `knapp_gsi`, 40 `no_ainisch`, 31 `schneller_sii` |
| Later: sellers at OLMA and on match day ([FR-063](#fr-063), [FR-064](#proposed-fr-064)) | With these events | 03, 08 `woetsch_e_worscht`, 20 `frisch_vom_grill`, 21 `doerfs_meh_sii`, 24 `chunsch_wieder` |
| Not used yet, the meaning is unclear | | 15 `alli_gaesse`, 16 `wie_du_das_machsch`, 17 `funktioniert_gliich`, 32 `mit_senf`, 41 `mer_schaffed_da` |

Changes to other requirements, made together with the code: [FR-059](#fr-059) and [FR-102](#proposed-fr-102) point 6 ask for generated voices, and [FR-067](#fr-067) excludes recordings at events. All three then allow recordings whose speaker agreed. Real chants and recordings from others stay excluded.

The market crier and the chestnut seller of [FR-137](#proposed-fr-137) stay postponed, no file name fits them.

**Decided on 2 January 2027**

| # | Question | Decision |
|---:|---|---|
| 1 | May the voice be public in the game and in the repository? | Yes, the speaker agreed |
| 2 | Does Walti get the real voice, while Pipo and Trudi keep theirs? | Yes |
| 3 | What about 15, 16, 17, 32 and 41, whose meaning is unclear? | Left out at first |

Order of work: after preview 6.

## Assumptions and open issues

| # | Topic | Affects | Owner | Status |
|---:|---|---|---|---|
| A-01 | 1910 is the best year for the heyday of embroidery, based on exports and available photos. | FR-010, FR-012 | S-01 | Assumption, reasons in [plan-002](plan/plan-002-st-gallen-1910.md) |
| A-02 | The game is developed further in the folder `sangal-one`, not in a new repository. | NFR-007 | S-01 | Assumption, derived from the request to rename its `html` folder to `src` |
| A-03 | The map of 1899 is close enough to 1910 if the map of 1911 cannot be used. | FR-010, FR-012 | S-03 | Assumption, checked in the test area |
| O-01 | How large is the playable area? | FR-010 | S-01 | Decided on 1 January 2027: old town first, around 660 x 680 m. Extended by Adrian on the same day: afterwards from St. Fiden to Winkeln including Rosenberg, around 8.3 x 4.7 km, see stages 7 to 9 in [plan-001](plan/plan-001-st-gallen-2027.md) |
| O-02 | Should missions be included from the start? | FR-020 | S-01 | Decided by Adrian on 1 January 2027: not for now. Delivery missions come later. A draft is kept in the branch `delivery-missions-draft`. Other missions follow in [plan-006](plan/plan-006-missions.md) |
| O-03 | Should real brand names and logos stay in the public game? Proposal: replace them with invented names. | FR-016, NFR-005 | S-01 | Decided by Adrian on 2 January 2027: real names stay, the game is only for himself. The address and the repository are public, a password was offered |
| O-04 | Usage rights for the city map of 1911. | FR-010 | S-03 | Open |
| O-05 | Adrian sends a recording of Saba's grumble as a model. May it be stored in the public repository? | FR-049 | S-01 | Open |
| O-08 | Download the chosen originals from Freesound (needs an account), see the [list](assets/sources/ambient-sounds.md#to-download). | FR-094 | S-01 | Open, Adrian does it later |
| O-07 | Record the bells of the abbey and a VBSG bus with the phone. | FR-094 | S-01 | Open, Adrian does it later |
| O-06 | How do the students from Germany look? | FR-074 | S-01 | Decided by Adrian on 2 January 2027: boat shoes, polo shirt, pullover over the shoulders, sunglasses, see [characters.md](characters.md#students-from-germany) |
