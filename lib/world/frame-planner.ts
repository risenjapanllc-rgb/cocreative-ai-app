import type {
  SceneTimeline,
  TimelineMoment,
} from "./build-scene-timeline";

import type {
  SceneSelectionPlan,
  SelectedScene,
} from "./scene-count-planner";

import type {
  DecisiveBeat,
} from "./assemble-decisive-beat";

export type FramePlan = {
  scene: number;

  title: string;

  /*
    選ばれたBeat全体の決定的瞬間。
  */
  exactMoment: string;

  /*
    このBeatの中で、
    現在見えてよい内容。
  */
  mustShowNow: string[];

  /*
    このBeat終了後に起きるため、
    まだ描いてはいけない内容。
  */
  stopBefore: string[];

  /*
    Beat内で確認された感情。
  */
  visibleEmotion: string[];

  /*
    Moment Evaluatorによる分類。
  */
  momentReason: string;

  /*
    このBeatを構成する
    元Timeline Moment。
  */
  sourceMomentIds: string[];

  /*
    画像モデルがBeatの前後へ
    移動しないための命令。
  */
  temporalInstruction: string;
};

type BuildFramePlanInput = {
  sceneTimeline: SceneTimeline;

  sceneSelectionPlan:
    SceneSelectionPlan;

  decisiveBeat:
    DecisiveBeat;

  scene?: number;
};

function removeEmptyValues(
  values: Array<string | undefined>
): string[] {
  return Array.from(
    new Set(
      values
        .map((value) =>
          typeof value === "string"
            ? value.trim()
            : ""
        )
        .filter(
          (value): value is string =>
            value.length > 0
        )
    )
  );
}

function getSelectedScene(
  sceneSelectionPlan:
    SceneSelectionPlan,
  scene: number
): SelectedScene | undefined {
  return sceneSelectionPlan
    .selectedScenes[scene - 1];
}

function getSourceMoments(
  sceneTimeline: SceneTimeline,
  selectedScene:
    | SelectedScene
    | undefined
): TimelineMoment[] {
  if (!selectedScene) {
    return [];
  }

  const start =
    selectedScene.sourceStartIndex;

  const end =
    selectedScene.sourceEndIndex;

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start
  ) {
    return [];
  }

  return sceneTimeline.moments.slice(
    start,
    end + 1
  );
}

function collectFutureActions(
  sceneTimeline: SceneTimeline,
  selectedScene:
    | SelectedScene
    | undefined
): string[] {
  if (!selectedScene) {
    return [];
  }

  const futureMoments =
    sceneTimeline.moments.slice(
      selectedScene.sourceEndIndex + 1
    );

  return removeEmptyValues(
    futureMoments.flatMap(
      (moment) => [
        ...(moment.visibleAction ?? []),
        ...(moment.visibleDialogue ?? []),
      ]
    )
  );
}

export function buildFramePlan({
  sceneTimeline,
  sceneSelectionPlan,
  decisiveBeat,
  scene = 1,
}: BuildFramePlanInput): FramePlan {
  const selectedScene =
    getSelectedScene(
      sceneSelectionPlan,
      scene
    );

  const sourceMoments =
    getSourceMoments(
      sceneTimeline,
      selectedScene
    );

  const title =
    selectedScene?.title ||
    sourceMoments[0]?.title ||
    `Scene ${scene}`;

  /*
    Assemble済みのDecisive Beatを
    正本にする。
  */
  const rawExactMoment =
    decisiveBeat.exactMoment ||
    selectedScene?.description ||
    sourceMoments
      .map(
        (moment) =>
          moment.description
      )
      .filter(Boolean)
      .join(" → ") ||
    title;

  /*
    Assemble済みBeatの内容だけを
    MUST SHOWへ渡す。
  */
  const mustShowNow =
    removeEmptyValues([
      rawExactMoment,
      ...decisiveBeat.actions,
      ...decisiveBeat.dialogue,
      ...decisiveBeat.expressions,
      ...decisiveBeat
        .impossibleConditions,
    ]);

  /*
    Beat終了後の行為と発話だけを
    Future扱いにする。
  */
  const stopBefore =
    collectFutureActions(
      sceneTimeline,
      selectedScene
    );

  const visibleEmotion =
    removeEmptyValues(
      decisiveBeat.expressions
    );

  return {
    scene,

    title,

    exactMoment:
      `Show exactly this selected decisive beat: ${rawExactMoment}`,

    mustShowNow,

    stopBefore,

    visibleEmotion,

    momentReason:
      selectedScene?.reason ?? "",

    sourceMomentIds:
      selectedScene
        ?.sourceMomentIds ?? [],

    temporalInstruction: [
      "Freeze the image at the decisive instant represented by this selected beat.",
      "Treat all source moments inside this beat as one coherent cinematic instant.",
      "Do not move backward to an earlier setup moment.",
      "Do not advance beyond the final source moment of this beat.",
      "Do not include any action or dialogue listed in stopBefore.",
      "Show only witnessed actions, dialogue, expressions, and impossible conditions belonging to this beat.",
      "Do not invent intermediate actions, expressions, dialogue, or contact.",
    ].join(" "),
  };
}