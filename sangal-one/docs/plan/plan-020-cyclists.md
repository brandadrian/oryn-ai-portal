# Plan 020: cyclists passing by (FR-124)

| Step | Where | State |
|---|---|---|
| Cyclists drive in the traffic like the other vehicles: same lanes, stop or pass, cars stay behind | `domain/traffic`, type `velo` in `content/2027/road-vehicles.json` | Built |
| Three riders, racing and town bikes, legs and wheels move | `world/people/cyclist.ts`, `racing-bike.ts`, `app/parts/traffic/cyclists.ts` | Built |
| Rings once instead of honking, no engine sound, not boarded | `drive-traffic.ts`, `reactions.ts`, `sound.ts` | Built |
| 3 at a time on a PC, 2 on a phone | `content/2027/road-traffic.json` | Built |

## Results

`npm run check` on 2 January 2027: all unit tests, layers and build pass. Not yet checked: look and behaviour in the game, how often one comes by, speed and memory on real devices.
