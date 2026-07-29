import type {
  SceneTimeline,
  TimelineMoment,
} from "./build-scene-timeline";

export type FramePlan = {
  scene: number;

  title: string;

  /*
    画像に描く、現在の静止した瞬間。
  */
  exactMoment: string;

  /*
    この瞬間に見えてよい内容。
  */
  mustShowNow: string[];

  /*
    この画像では、まだ始まってはいけない内容。
  */
  stopBefore: string[];

  /*
    画像モデルが出来事を先へ進めないための固定命令。
  */
  temporalInstruction: string;
};

type BuildFramePlanInput = {
  sceneTimeline: SceneTimeline;
  scene?: number;
};

function getCurrentMoment(
  sceneTimeline: SceneTimeline,
  scene: number
): TimelineMoment | undefined {
  return sceneTimeline.moments[scene - 1];
}

export function buildFramePlan({
  sceneTimeline,
  scene = 1,
}: BuildFramePlanInput): FramePlan {
  const currentMoment =
    getCurrentMoment(
      sceneTimeline,
      scene
    );

  const title =
    currentMoment?.title ||
    `Scene ${scene}`;

  const exactMoment =
    currentMoment?.description ||
    title;

  const mustShowNow =
  currentMoment
    ? [
        currentMoment.visibleAction[0],
        currentMoment.visibleEmotion[0],
      ].filter((item): item is string => Boolean(item))
    : [exactMoment];

  const stopBefore =
    currentMoment?.mustNotYet ?? [];

  return {
    scene,
    title,

    exactMoment:
      `Show only the earliest clearly recognizable instant of this moment: ${exactMoment}`,

    mustShowNow,

    stopBefore,

    temporalInstruction:
      [
        "Freeze the scene at its earliest recognizable instant.",
        "Do not summarize the whole event.",
        "Do not show the emotional climax.",
        "Do not advance toward a later action.",
        "No approaching, reaching, touching, or embracing unless the current moment explicitly requires it.",
      ].join(" "),
  };
}