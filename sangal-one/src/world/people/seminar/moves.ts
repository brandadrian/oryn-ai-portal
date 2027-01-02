/** Shoulder forwards, sideways and around itself, elbow forwards and sideways. Sideways is away from the body. */
export type ArmPose = readonly [raise: number, spread: number, twist?: number, bend?: number, aside?: number];

export interface SeminarPose {
  /** The arm on the right as the viewer sees it, then the left one. */
  arms: readonly [ArmPose, ArmPose];
  /** Head to the front. */
  nod: number;
  /** Metres above the ground. */
  lift?: number;
  sway?: number;
}

export interface Moment {
  /** Seconds, already shifted by the phase. */
  time: number;
  /** 0 is silent, 1 speaks. */
  loudness: number;
  phase: number;
  hasLaptop: boolean;
}

export type MoveName = 'sales' | 'lecturer' | 'jakob' | 'student';

const { sin } = Math;
const SPEAKING = 0.2;
const HANDS_ON_LECTERN: ArmPose = [-0.6, 0.1, -0.3, -0.95];

/** Phone at the ear, the cup in the other hand. */
function sellAlways({ time, loudness }: Moment): SeminarPose {
  const isSpeaking = loudness > SPEAKING;
  const cupArm: ArmPose = isSpeaking
    ? [-0.75 + 0.35 * sin(time * 5.1), 0.3 + 0.15 * sin(time * 3.3), -0.3, -1.25 + 0.3 * sin(time * 6.3)]
    : sin(time * 0.55) > 0.75
      ? [-0.8, 0.1, -0.5, -1.62]
      : [-0.35, 0.12, -0.25, -1.25];
  return {
    arms: [cupArm, [-1.26, 0.17, -0.57, -2.35, -0.05]],
    nod: 0.06 * sin(time * 1.3) + (isSpeaking ? 0.07 * sin(time * 7) : 0),
    lift: 0.012 * Math.abs(sin(time * 2.1)),
  };
}

function lecture({ time, loudness }: Moment): SeminarPose {
  const isSpeaking = loudness > SPEAKING;
  const isPointing = isSpeaking && sin(time * 1.5) > -0.35;
  return {
    arms: [
      isPointing ? [-1.3 + 0.16 * sin(time * 8), 0.12, -0.1, -0.5 + 0.2 * sin(time * 8)] : HANDS_ON_LECTERN,
      isSpeaking ? [-0.85 + 0.2 * sin(time * 4.1), 0.35, -0.1, -1 + 0.25 * sin(time * 5)] : HANDS_ON_LECTERN,
    ],
    nod: isSpeaking ? 0.09 * sin(time * 6) : 0.03 * sin(time * 0.8),
  };
}

/** Looks at his watch now and then, the briefcase stays in the other hand. */
function showOff({ time, loudness }: Moment): SeminarPose {
  const isSpeaking = loudness > SPEAKING;
  const isReadingWatch = sin(time * 0.42) > 0.45;
  const watchArm: ArmPose = isSpeaking
    ? [-0.9 + 0.3 * sin(time * 3.4), 0.75 + 0.2 * sin(time * 2.7), -0.2, -1.1 + 0.35 * sin(time * 4.4)]
    : isReadingWatch
      ? [-0.62, 0.15, -0.7, -1.35]
      : [-0.1, 0.3, 0, -0.3];
  return {
    arms: [watchArm, [0.02 + 0.03 * sin(time * 1.1), 0.2, 0, -0.08]],
    nod: isSpeaking ? 0.06 * sin(time * 4.5) - 0.06 : isReadingWatch ? 0.28 : -0.04,
    sway: 0.018 * sin(time * 0.9),
  };
}

function chat({ time, loudness, phase, hasLaptop }: Moment): SeminarPose {
  const isSpeaking = loudness > SPEAKING;
  return {
    arms: [
      isSpeaking
        ? [-0.7 + 0.3 * sin(time * 5 + phase), 0.25, -0.2, -1.1 + 0.3 * sin(time * 6)]
        : [-0.12 + 0.05 * sin(time + phase), 0.1, 0, -0.25],
      hasLaptop ? [-0.25, 0.06, -0.25, -1.35] : [-0.1 + 0.04 * sin(time * 0.8 + phase), 0.1, 0, -0.35],
    ],
    nod: 0.05 * sin(time * 0.9 + phase) + (isSpeaking ? 0.06 * sin(time * 6) : 0),
  };
}

export const SEMINAR_MOVES: Readonly<Record<MoveName, (moment: Moment) => SeminarPose>> = {
  sales: sellAlways,
  lecturer: lecture,
  jakob: showOff,
  student: chat,
};
