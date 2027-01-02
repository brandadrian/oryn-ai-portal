#!/usr/bin/env python3
"""Sprechstimmen von SANGAL ONE erzeugen: Text -> Piper -> Tonhöhe, Tempo, Lautheit -> kleine Mono-Dateien (mp3, läuft in jedem Browser).

  tools/build_voices.py                 alle Sätze neu erzeugen
  tools/build_voices.py jakob_1 m_2     nur diese Kennungen
  tools/build_voices.py --check         Dateien mit whisper (base, CPU) wieder in Text verwandeln, Dauer und Lautheit zeigen

Startet sich selbst in einem Container (höchstens 2 GB). Modelle und Zwischenablage: ~/.cache/sangal-voices
Ziel: Umgebungsvariable VOICES_OUT, sonst public/assets/voices.

Lizenzen: Stimmen thorsten, thorsten_emotional und kerstin trainiert mit CC0-Aufnahmen (Thorsten-Voice, dataset-voice-kerstin),
ljspeech mit gemeinfreien Aufnahmen (LJ Speech Dataset); Modelle aus rhasspy/piper-voices (MIT). Programm piper-tts: GPL-3.0-or-later, läuft nur hier, nichts davon kommt ins Spiel.
"""
import json, os, subprocess, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = Path(os.environ.get('VOICES_OUT', HERE.parent / 'public/assets/voices')).resolve()
CACHE = Path(os.environ.get('VOICES_CACHE', Path.home() / '.cache/sangal-voices'))
IMAGE = 'sangal-voices'
MODELS = {'thorsten_low': 'thorsten/low', 'thorsten': 'thorsten/medium', 'emotion': 'thorsten_emotional/medium', 'kerstin': 'kerstin/low', 'lj': 'en_US/ljspeech/medium'}
MOOD = dict(amused=0, angry=1, disgusted=2, drunk=3, neutral=4, sleepy=5, surprised=6, whisper=7)

# Figur, Kennung, angezeigter Text, gesprochener Text, Stimme[:Stimmung], Tonhöhe, Tempo[, Melodie aus voice_melody.py, der gesprochene Text ist dann mit | in Stücke geteilt]
# Der gesprochene Text ist so geschrieben, dass die deutsche Stimme schweizerisch klingt; [[...]] sind Lautzeichen
TABLE = [
 ('koebi', 'koebi_1', 'Hock ane, füf Minute Musig tued jedem guet.', 'Hock aane, füüf Minute Musig tued jedem guet.', 'thorsten_low', 0.86, 0.88),
 ('koebi', 'koebi_2', 'Merci fürs Zuelose!', 'Merssi fürs Zueloose!', 'thorsten_low', 0.86, 0.88),
 ('mirko', 'mirko_1', 'Zell mit: das goht uf sibe, nöd uf vier!', 'Zell mit! Das goot uf siibe, nööd uf vier!', 'thorsten_low', 1.04, 0.95),
 ('mirko', 'mirko_2', 'Hvala, merci vilmol!', 'Chwala, merssi vilmol!', 'thorsten_low', 1.04, 0.92),
 ('doener', 'doener_1', 'Hoi Chef! Schö bisch do!', 'Hoi Scheff! Schöö bisch doo!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_2', 'Sali Chef, chum ine!', 'Sali Scheff, chumm ine!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_3', 'Chef! Du chunsch grad richtig!', '[[ʃˈɛf! duː xˈʊnʃ ɡrˈaːd rˈɪxtɪɡ!]]', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_4', 'Hoi Chef, hüt gsehsch guet us!', 'Hoi Scheff, hüt gseesch guet uus!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_5', 'Ah, de Chef persönlich!', '[[ˈaː, də ʃˈɛf, pɛrsˈøːnlɪx!]]', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_6', 'Hunger, Chef? Do bisch richtig!', '[[hˈʊŋər, ʃˈɛf? doː bˈɪʃ rˈɪxtɪɡ!]]', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_7', 'Was dörfs si, Chef?', 'Was dörfs sii, Scheff?', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_8', 'Füf Minute? Nei Chef, füf Sekunde!', 'Füüf Minute? Nei Scheff, füüf Sekunde!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_9', 'Bitte sehr, Chef. En Guete!', 'Bitte seer, Scheff. En Guete!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_10', 'Extra vill dri, Chef!', 'Extra vill drii, Scheff!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_11', 'Tschau Chef, bis morn!', 'Tschau Scheff, bis morn!', 'thorsten_low', 1.1, 0.9),
 ('doener', 'doener_12', "Mach's guet, Chef!", 'Machs guet, Scheff!', 'thorsten_low', 1.1, 0.9),
 ('sales', 'sales_1', 'Ich bin mega busy, lass mal connecten!', 'Ich bin meega bisi! Lass mal konnekten!', 'emotion:amused', 1.06, 1.0),
 ('sales', 'sales_2', 'Das sind easy multiple Hundert!', '[[das zɪnt ˈiːzi maltˈɪpəl hˈʊndərt!]]', 'emotion:amused', 1.06, 0.9),
 ('sales', 'sales_3', 'Sorry, i han grad en Call i de Pipeline.', '[[sˈɔri! iː han ɡrat ən kˈɔːl, ɪ də pˈaɪplaɪn.]]', 'emotion:amused', 1.06, 0.9),
 ('sales', 'sales_4', 'Mini Inbox isch voll, aber i bi im Flow!', '[[mˈiːni ˈɪnbɔks ɪʃ fˈɔl, ˈaːbər iː biː ɪm flˈoʊ!]]', 'emotion:amused', 1.06, 0.95),
 ('sales', 'sales_5', 'Das isch e Win-win, hundert Prozent!', '[[das ɪʃ ə vˈɪn vˈɪn! hˈʊndərt protsˈɛnt!]]', 'emotion:surprised', 1.04, 0.92),
 ('sales', 'sales_6', 'Mir closed da no hüt, versproche!', '[[miːr klˈoʊzət daː no hˈyːt! fərʃprˈɔxə!]]', 'emotion:neutral', 1.06, 0.9),
 ('sales', 'sales_7', 'Schick mer en Invite, i sync mi spöter.', '[[ʃˈɪk mər ən ˈɪnvaɪt! iː zˈɪŋk mi ʃpˈøːtər.]]', 'emotion:neutral', 1.06, 0.92),
 ('sales', 'sales_8', 'I bruuch en Kafi. Triple Shot. As soon as possible!', '[[iː brˈuːx ən kˈafi! trˈɪpəl ʃˈɔt! ɛs sˈuːn, ɛs pˈɔsɪbəl!]]', 'emotion:amused', 1.06, 0.92),
 ('student', 'stud_1', 'Hesch s Deck scho ready?', '[[hɛʃ s dˈɛk ʃoː rˈɛdi?]]', 'emotion:neutral', 1.15, 0.85),
 ('student', 'stud_2', 'I pitch das morn, no stress!', '[[iː pˈɪtʃ das mˈɔːɾn! noː stɾˈɛs!]]', 'emotion:amused', 1.15, 0.88),
 ('studentin', 'stud_3', 'Chasch mer d Slides quick forwarde?', '[[xˈaʃ mɛɾ diː slˈaɪts kvˈɪk fˈɔɾvɑːdə?]]', 'kerstin', 1.04, 0.85),
 ('studentin', 'stud_4', 'Mir müend das unbedingt skaliere!', '[[miːɾ mˈyːənt das ʊnbədˈɪŋt skalˈiːrə.]]', 'kerstin', 1.04, 0.88),
 ('student2', 'stud_5', 'Nach de Vorlesig no en After-Work?', '[[naːx də fˈoːrleːzɪɡ, no ən ˈaːftər vˈœːrk?]]', 'thorsten', 1.1, 0.9),
 ('student2', 'stud_6', 'Min Kalender isch komplett blocked.', '[[miːn kalˈɛndər ɪʃ kɔmplˈɛt blˈɔkt!]]', 'thorsten', 1.1, 0.92),
 ('martullo', 'm_1', 'You dreamer, du!', '[[ju dɹˈiːmə! dˈuː!]]', 'lj', 1.0, 0.76),
 ('martullo', 'm_2', 'What do you do when the beamer breaks down?', '[[vˈɑt du ju dˈuː, vɛn də bˈiːmə bɹˈeɪks dˈaʊn?]]', 'lj', 1.0, 0.88),
 ('martullo', 'm_3', 'Can you tell me the seven thinking steps?', '[[kˈɛn ju tˈɛl mi, də sˈɛvən sˈɪŋkɪŋ stˈɛps?]]', 'lj', 1.0, 0.9),
 ('martullo', 'm_4', 'The beamer breaks down!', '[[də bˈiːmə bɹˈeɪks dˈaʊn!]]', 'lj', 1.0, 0.82),
 ('martullo', 'm_5', 'You dream, du!', '[[ju dɹˈiːm! dˈuː!]]', 'lj', 1.0, 0.76),
 ('martullo', 'm_6', 'Welcome to the management seminar!', '[[vˈɛlkʌm tə də mˈænɪdʒmənt sˈɛmɪnɑːɹ!]]', 'lj', 1.0, .9),
 ('jakob', 'jakob_1', 'Ich chönt täglich Millione verdiene i dem Büsney!', '[[ɪç xˈønt tˈɛːklɪç mɪliˈoːnə fɛɾdˈiːnə, ɪ dɛm bˈyːsneɪ!]]', 'thorsten', .9, .85),
 ('jakob', 'jakob_2', 'Mini Uhr isch grösser als dini Wohnig!', '[[mˈiːni ˈuːɾ ɪʃ ɡrˈøːsɜ, als dˈiːni vˈoːnɪɡ!]]', 'thorsten', 0.88, 0.85),
 ('jakob', 'jakob_3', 'I ha drü Jacht. Eini nume für d Badtüecher!', '[[iː han drˈyː jˈaxtə! ˈaɪni nˈʊmə fyːɾ t bˈaːttyːəxɜ!]]', 'thorsten', 0.88, 0.85),
 ('jakob', 'jakob_4', 'De Koffer? Randvoll mit Erfolg!', 'De Koffer? Randvoll, mit Erfolg!', 'thorsten', 0.88, 0.9),
 ('pipo', 'pipo_hoi', 'Hoi mitänaaaand!', '[[hhˈɔɪ mˈɪt]]|[[tɛnːˈaːːnt!]]', 'emotion:amused', 1.2, .7, 'greeting'),
 ('pipo', 'pipo_lueg', 'Lueg, d Rega!', '[[lˈuːəɡ! d rˈeːɡa!]]', 'emotion:surprised', 1.2, 0.82),
 ('pipo', 'pipo_rega', 'D Rega! D Rega!', '[[d rˈeːɡa! d rˈeːɡa!]]', 'emotion:amused', 1.2, 0.8),
 ('pipo', 'pipo_flug', 'Hüt fliegt si no!', '[[hˈyːt flˈiːkt siː nˈoː!]]', 'emotion:amused', 1.2, 0.78),
 ('stutz', 'stutz_frag', 'Heschmer no en Stutz?', '[[hˈɛʃ mər no ən ʃtˈʊts?]]', 'emotion:neutral', .93, 0.85),
 ('stutz', 'stutz_merci', 'Merci vilmol, schöne Tag no!', '[[mˈɛrsi fˈɪlmɔl! ʃˈøːnə tˈaːk no!]]', 'emotion:amused', .93, 0.88),
 ('stutz', 'stutz_kei', 'Kei Problem, schöne Tag!', 'Kei Probleem! Schööne Tag!', 'emotion:neutral', 0.93, 0.85),
 ('saba', 'saba_1', 'Prcc', '[[pʁˈʁʁʁkx]].', 'thorsten', .74, .7),
 ('saba', 'saba_2', 'Prrrcc', '[[pʁʁʁʁʁʁkx]].', 'thorsten', .7, .7),
 ('passant', 'aua_1', 'Aua! Spinnsch?!', '[[ˈaʊ, a! ʃpˈɪnʃ?!]]', 'kerstin', 1.03, 0.85),
 ('passant', 'aua_2', 'Hey! Wa söll da?!', '[[hˈɛɪ! va zˈœl dˈaː?!]]', 'emotion:angry', 1.0, 0.92),
 ('passant', 'aua_3', 'Aua, mini Nase!', '[[ˈaʊa! mˈiːni nˈaːzə!]]', 'emotion:surprised', 1.1, 0.85),
 ('ueli', 'ueli_hoi', 'Hoi zäme!', '[[hˈɔɪ tsˈɛmə!]]', 'emotion:amused', 0.95, 0.82),
 ('ueli', 'ueli_gruezi', 'Grüezi!', '[[ɡrˈyətsiː!]]', 'thorsten', .95, .75),
 ('trudi', 'trudi_11', 'Mir isch d Luft usgange.', 'Mir isch d Luft uusgange.', 'kerstin', 0.92, 1.0),
 ('trudi', 'trudi_12', 'Nögscht Mol ohni Senf, versproche?', 'Nögscht Mool ooni Sämf, versproche?', 'kerstin', 0.92, 1.0),
 ('trudi', 'trudi_13', 'I stand scho hinder dir, gäll!', 'Ii stand schoo hinder dir, gäll!', 'kerstin', 0.92, 1.0),
 ('trudi', 'trudi_15', 'Wötsch e Wurst?', 'Wötsch e Wurscht?', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_16', 'Kulturbanaus, du! Sicher nöd mit Senf!', 'Kulturbanaus, duu! Sicher nöd mit Sämf!', 'kerstin', 0.95, .95),
 ('trudi', 'trudi_19', 'Und die do … die ghört jetz dir. En Guete!', 'Und die do. Die ghört jetz dir. En Guete!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_20', 'Und s Bürli het gseit: Nimm mi mit!', 'Und s Bürli het gseit: Nimm mi mit!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_21', 'Und wenn sie nöd gässe isch … denn isch si no warm!', 'Und wenn sie nöd gässe isch. Denn isch si noo warm!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_22', 'Ohni Senf! Und so het die Gschicht es guets End.', 'Ooni Sämf! Und so het die Gschicht es guets End.', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_23', 'Ohni Senf … wie im Märli. En Guete!', 'Ooni Sämf. Wie im Märli. En Guete!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_30', 'Und wenn d Trudi nöd umgheit isch … denn schnuuft si no.', 'Und wenn d Trudi nöd umgheit isch. Denn schnuuft si no.', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_31', 'Fortsetzig folgt … wart nu!', 'Fortsetzig folgt. Wart nu!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_32', 'Metzgerei Rietmann, do isch d Wurst-Trudi! Mit oder ohni Senf?', 'Metzgerei Rietmann, doo isch d Wurst-Trudi! Mit oder ooni Sämf?', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_33', 'Jetz nöd! I renn grad öpperem mit Senf noch!', 'Jetz nöd! I renn grad öpperem mit Sämf noch!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_34', 'So söll s sii! Und d Trudi … macht sich uf de Weg.', 'So söll s sii! Und d Trudi. Macht sich uf de Weg.', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_36', 'Es isch emol e Bratwurscht gsi … Fortsetzig am Stand!', 'Es isch emol e Brootwurscht gsi. Fortsetzig am Stand!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_37', 'Dur sibe Gasse isch si cho … dini Bratwurscht!', 'Dur sibe Gasse isch si choo. Dini Brootwurscht!', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_38', 'D Trudi muess zrugg an Grill. Und wenn sie nöd gässe isch …', 'D Trudi muess zrugg an Grill. Und wenn sie nöd gässe isch.', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_39', 'Und? Schmöckt si, wie im Märli?', 'Und? Schmöckt si, wie im Märli?', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_40', 'Merksch? Die bruucht kei Senf.', 'Merksch? Die bruucht kei Sämf.', 'kerstin', 0.95, .88),
 ('trudi', 'trudi_41', 'Für di immer, Walti. Aber ohni Senf!', 'Für di immer, Walti. Aber ooni Sämf!', 'kerstin', 0.95, .88),
 ('walti', 'walti_1', 'Hets no Würst?', 'Hets no Würscht?', 'thorsten', 0.84, 0.85),
 ('walti', 'walti_2', 'Sowieso ohni!', 'Sowieso ooni!', 'thorsten', 0.84, 0.85),
 ('walti', 'walti_3', 'Mmh, das schmöckt bis an Bahnhof!', 'Mmh, das schmöckt bis an Baanhof!', 'thorsten', 0.84, 0.85),
 ('walti', 'walti_4', 'Nume no eini. Oder zwei.', 'Nume noo eini. Oder zwei.', 'thorsten', 0.84, 0.85),
 ('walti', 'walti_5', 'Uf e gueti Wurst wart i au füf Minute.', 'Uf e gueti Wurscht wart ii au füüf Minute.', 'thorsten', 0.84, 0.85),
 ('pipo', 'pipo_tel_1', 'Hoi, do isch de Pipo!', 'Hoi! Doo isch de Piipo!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_2', 'I chume! De Feldstecher nimm i mit!', 'Ii chumme! De Feldstecher nimm i mit!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_3', 'No nöd. Aber i los ganz guet!', 'Noo nöd. Aber ii loos ganz guet!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_4', 'I stand doch scho bi dir!', 'Ii stand doch schoo bi dir!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_5', 'Jetz nöd, i lueg grad ue!', 'Jetz nöd! Ii lueg grad ue!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_6', 'Vo do us gseht mer de Himmel super!', 'Vo doo us gseet mer de Himmel super!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_7', 'Lueg, d Rega! … Ah nei, e Taube.', 'Lueg, d Reega! Ah, nei, e Tuube.', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_8', 'I ha scho drü Föteli gmacht!', 'Ii ha schoo drüü Föteli gmacht!', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_9', 'Losed emol … nei, no nüt.', 'Loosed emool. Nei, noo nüt.', 'emotion:amused', 1.2, .8),
 ('pipo', 'pipo_tel_10', 'I muess wieder go luege. Tschau zäme!', 'Ii muess wieder go luege. Tschau zämme!', 'emotion:amused', 1.2, .8),
 ('sales', 'sales_tel_1', 'Hoi, bi grad im Call. Was lauft?', 'Hoi! Bi grad im Kool. Was lauft?', 'emotion:amused', 1.06, .92),
 ('sales', 'sales_tel_2', 'Mega! I ha es Slot, i fünf Minute bini do!', 'Meega! Ii ha es Slot! I füf Minute bini doo!', 'emotion:amused', 1.06, .92),
 ('sales', 'sales_tel_3', 'Perfekt, denn mached mer es Meeting!', 'Perfekt! Denn mached mer es Miiting!', 'emotion:amused', 1.06, .92),
 ('sales', 'sales_tel_4', 'I stand näbed dir. Das isch Premium-Support!', 'Ii stand näbed dir. Das isch Premium Sapport!', 'emotion:amused', 1.06, .92),
 ('sales', 'sales_tel_5', 'So, lass mal connecten!', 'So! Lass mal konnekten!', 'emotion:amused', 1.06, .92),
 ('sales', 'sales_tel_6', 'Sorry, nögschte Call. Mir ghöred üs!', 'Sorri, nögschte Kool. Mir ghööred üs!', 'emotion:amused', 1.06, .92),
 ('breu', 'breu_tel_1', 'Hoi, do isch de Beat! I sitz grad ufem Velo.', 'Hoi, doo isch de Beeat! Ii sitz grad uf em Welo.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_2', 'Jo klar! Am liebschte bergauf.', 'Joo klar! Am liebschte bergauf.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_3', 'Ruggewind! Besser gohts nöd.', 'Ruggewind! Besser goots nöd.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_4', 'I bi scho do. Uf em Velo goht das schnell!', 'Ii bi schoo doo. Uf em Welo goot das schnell!', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_5', 'Jetz grad nöd, i bi im Aastieg!', 'Jetz grad nöd! Ii bi im Aaschtieg!', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_6', 'So, do bin i! Nöd emol gschwitzt.', 'So, doo bin i! Nöd emool gschwitzt.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_7', 'Chunsch mit? Mir fahred gmüetlich uf Drei Weiere.', 'Chunnsch mit? Mir faared gmüetlich uf Drei Weiere.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_8', 'D Alp d Huez isch no chli stiler gsi.', 'D Alp dü Ees isch noo chli stiiler gsii.', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_9', 'Hesch gnueg Luft i de Reife?', 'Hesch gnueg Luft i de Reife?', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_10', 'Im chliine Gang chunt mer überall ue!', 'Im chliine Gang chunnt mer überall ue!', 'thorsten', 1.0, .92),
 ('breu', 'breu_tel_11', 'I fahr no gschwind en Hoger. Tschau!', 'Ii faar noo gschwind en Hooger. Tschau!', 'thorsten', 1.0, .92),
 ('zellweger', 'zellweger_1', 'Hoi! Hüt stoh i emol im Goal.', 'Hoi! Hüt schtoo i emool im Gool.', 'thorsten', 0.94, 0.95),
 ('zellweger', 'zellweger_2', '517 Spiel für Grüen-wiss, und jetz stoh i im Goal!', 'Füüfhundert siibezee Schpiil für Grüen wiss, und jetz schtoo i im Gool!', 'thorsten', 0.94, 0.95),
 ('barnetta', 'barnetta_1', 'Hoi! Schö, dass du mitmachsch!', 'Hoi! Schöö, dass du mitmachsch!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_2', 'Chum, stell di ane. I spil der de Ball zue!', 'Chumm, schtell di aane. Ii schpiil der de Ball zue!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_3', 'Achtung, de Ball chunt flach zu dir!', 'Achtung, de Ball chunnt flach zu dir!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_4', 'Do chunt din Pass. Zieh ab!', 'Doo chunnt diin Pass. Zie ab!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_5', 'I leg der de Ball uf!', 'Ii leeg der de Ball uuf!', 'emotion:neutral', 1.04, 0.95),
 ('zellweger', 'zellweger_3', 'Dä han i! Und das als Verteidiger!', 'Dää han i! Und das als Verteidiger!', 'thorsten', 0.94, 0.95),
 ('zellweger', 'zellweger_4', 'Starche Schuss, aber i bi wach!', 'Schtarche Schuss, aber ii bi wach!', 'thorsten', 0.94, 0.95),
 ('zellweger', 'zellweger_5', 'Guete Versuech, aber s Goal bliibt zue!', 'Guete Versuech, aber s Gool bliibt zue!', 'thorsten', 0.94, 0.95),
 ('barnetta', 'barnetta_6', 'De Goalie isch schneller gsi als de Ball!', 'De Gooli isch schneller gsii als de Ball!', 'emotion:neutral', 1.04, 0.95),
 ('zellweger', 'zellweger_6', 'Dä isch dinne. De nöchscht heb i!', 'Dää isch dinne. De nööchscht heeb i!', 'thorsten', 0.94, 0.95),
 ('zellweger', 'zellweger_7', 'Ui, do bin i en Schritt z spoot gsi.', 'Ui, doo bin i en Schritt z schpoot gsii.', 'thorsten', 0.94, 0.95),
 ('barnetta', 'barnetta_7', 'Was für es Goal! Super gschosse!', 'Was für es Gool! Super gschosse!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_8', 'Dinne! Dä isch richtig schö gsi!', 'Dinne! Dää isch richtig schöö gsii!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_9', 'Aluminium! Das tönt jo wie e Glocke.', 'Aluminium! Das töönt joo wie e Glocke.', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_10', 'Knapp dernebet! Grad nomol!', 'Knapp dernebet! Graad nomool!', 'emotion:neutral', 1.04, 0.95),
 ('barnetta', 'barnetta_11', 'De nöchscht Schuss sitzt!', 'De nööchscht Schuss sitzt!', 'emotion:neutral', 1.04, 0.95),
 ('zellweger', 'zellweger_8', 'I bi parat, schüss emol!', 'Ii bi paraat, schüss emool!', 'thorsten', 0.94, 0.95),
 ('zellweger', 'zellweger_9', 'Als Verteidiger han i meh müese springe.', 'Als Verteidiger han i mee müese schpringe.', 'thorsten', 0.94, 0.95),
 ('barnetta', 'barnetta_12', 'Bim letschte Heimspiel han i gege YB no troffe!', 'Bim letschte Heimschpiil han i geege Üpsilon Bee noo troffe!', 'emotion:neutral', 1.04, 0.95),
 ('pipo', 'pipo_mitenand', 'Hoi mitenand', '[[hˈɔɪ mˈɪtənand!]]', 'emotion:amused', 1.2, .82),
]


def write_index():
    """data/content/2027/voices.json: displayed line -> file, so that figures find their voice by the line itself."""
    index = {shown: key for figure, key, shown, *_ in TABLE if figure != 'saba'}
    (HERE.parent / 'src/content/2027/voices.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n')


def container(args):
    """Ausserhalb des Containers: Bild bauen, falls es fehlt, und darin weiterlaufen."""
    if subprocess.run(['docker', 'image', 'inspect', IMAGE], capture_output=True).returncode:
        subprocess.check_call(['docker', 'build', '-t', IMAGE, '-f', str(HERE / 'voices.Dockerfile'), str(HERE)])
    OUT.mkdir(parents=True, exist_ok=True); CACHE.mkdir(parents=True, exist_ok=True)
    return subprocess.call(['docker', 'run', '--rm', '--memory', '2g', '--cpus', '6', '--user', f'{os.getuid()}:{os.getgid()}', '-e', 'IN_BOX=1', '-e', 'HOME=/cache',
        '-e', 'VOICES_OUT=/out', '-e', 'VOICES_CACHE=/cache', '-v', f'{HERE}:/tools:ro', '-v', f'{OUT}:/out', '-v', f'{CACHE}:/cache', IMAGE, 'python3', '/tools/build_voices.py', *args])


def model(name):
    # thorsten_low came from the piper release v0.0.2 as de-thorsten-low.onnx; huggingface has the same voice
    from urllib.request import urlretrieve
    *lang, voice, quality = MODELS[name].split('/'); lang = (lang or ['de_DE'])[0]; stem = f'{lang}-{voice}-{quality}'; path = CACHE / 'piper' / f'{stem}.onnx'; path.parent.mkdir(exist_ok=True)
    for p in (path, Path(f'{path}.json')):
        if not p.exists():
            urlretrieve(f'https://huggingface.co/rhasspy/piper-voices/resolve/main/{lang[:2]}/{lang}/{voice}/{quality}/{p.name}', p)
    return path


def whisper():
    """Kleine Spracherkennung ohne Netz; sie kennt keine Mundart, zeigt aber, ob man die Wörter heraushört."""
    import numpy as np
    from faster_whisper import WhisperModel
    w = WhisperModel('base', device='cpu', compute_type='int8', cpu_threads=6, download_root=str(CACHE / 'whisper'))
    def hear(f, figure):
        pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        return ' '.join(s.text.strip() for s in w.transcribe(np.frombuffer(pcm, np.float32), language='en' if figure == 'martullo' else 'de', beam_size=5)[0])
    return hear


def build(only, takes=6):
    """Piper spricht jedes Mal etwas anders: mehrere Fassungen, behalten wird die verständlichste."""
    import re, shutil
    from difflib import SequenceMatcher
    from piper import PiperVoice, SynthesisConfig
    voices, hear, plain = {}, whisper(), lambda t: re.sub(r'[^a-zäöü ]', '', t.lower())
    raw, tmp = CACHE / 'raw.wav', CACHE / 'take.mp3'
    for figure, key, shown, spoken, voice, pitch, speed, *melody in TABLE:
        if only and key not in only: continue
        name, _, mood = voice.partition(':'); v = voices.get(name)
        if v is None: v = voices[name] = PiperVoice.load(str(model(name)))
        rate, best = v.config.sample_rate, -1
        # asetrate verändert Höhe und Tempo zugleich, darum spricht Piper um den gleichen Faktor langsamer oder schneller
        config = SynthesisConfig(length_scale=pitch / speed, noise_scale=.5, noise_w_scale=.4, speaker_id=MOOD[mood] if mood else None)
        trim = 'silenceremove=start_periods=1:start_threshold=-45dB'
        raised = f'asetrate={int(rate * pitch)},aresample=24000,'
        # Ein gesungener Ruf ist heller als gesprochene Sprache
        chain = f'{"equalizer=f=2600:t=q:w=0.7:g=9," if melody else raised}{trim},areverse,{trim},areverse,highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=7,aresample=24000,apad=pad_dur=0.06'
        for _ in range(1 if figure == 'saba' else takes * 3 if melody else takes):
            for part, text in enumerate(spoken.split('|')):
                with wave.open(str(raw), 'wb') as w: v.synthesize_wav(text, w, syn_config=config)
                if melody: subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', raised.rstrip(','), str(CACHE / f'part{part}.wav')])
            if melody:
                from voice_melody import sing
                parts = [CACHE / f'part{i}.wav' for i in range(len(spoken.split('|')))]
                sing(parts, raw, melody[0])
                for p in parts: p.unlink()
            subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', chain, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-map_metadata', '-1', str(tmp)])
            score = SequenceMatcher(None, plain(shown), plain(hear(tmp, figure))).ratio()
            if score > best: best = score; shutil.copyfile(tmp, OUT / f'{key}.mp3')
        print(f'{key:12} {best:.2f}')
    raw.unlink(missing_ok=True); tmp.unlink(missing_ok=True)
    files = list(OUT.glob('*.mp3')); print(len(files), 'Dateien,', round(sum(f.stat().st_size for f in files) / 1024), 'KB')


def check(only):
    import re
    hear = whisper()
    for figure, key, shown, *_ in TABLE:
        if only and key not in only: continue
        f = str(OUT / f'{key}.mp3'); text = hear(f, figure)
        log = subprocess.run(['ffmpeg', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        d = re.search(r'Duration: 00:00:([\d.]+)', log)[1]; m = re.search(r'mean_volume: (\S+)', log)[1]
        print(f'{key:12} {d}s {m:>6} dB | {shown} | {text}')


if __name__ == '__main__':
    args = sys.argv[1:]
    if not os.environ.get('IN_BOX'): write_index(); sys.exit(container(args))
    (check if '--check' in args else build)([a for a in args if not a.startswith('-')])
