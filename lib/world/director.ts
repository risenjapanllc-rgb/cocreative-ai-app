import type {
  ShotGraph,
} from "./shot-builder";

import type {
  EventGraph,
} from "./event-builder";

import type {
  VisualPriorConflictPlan,
} from "./build-visual-prior-conflicts";

import {
  type SceneTimeline,
  type TimelineMoment,
} from "./build-scene-timeline";

import {
  planCamera,
  type PlannedCamera,
} from "./director/camera-planner";

import {
  planSubject,
  type PlannedSubject,
} from "./director/subject-planner";

import {
  planAction,
  type PlannedAction,
} from "./director/action-planner";

import {
  planForbidden,
  type PlannedForbidden,
} from "./director/forbidden-planner";

import type {
  FramePlan,
} from "./frame-planner";

import type {
  WitnessState,
} from "./build-witness-state";

export type DirectorDecision = {
  currentShot: number;

  currentEvent: string;

  currentBeat: {
    title: string;
    description: string;
    stopBefore: string[];
  };

  /*
    Scene Bibleに記録された出来事を、
    今回どのように観測するかを示す。
    新しい出来事や意味を創作しない。
  */
  intent: string;

  /*
    描画時に優先して保持する順序。
    Worldの事実そのものは
    Render Contractが保持する。
  */
  priority: string[];

  subject: PlannedSubject;

  action: PlannedAction;

  /*
    Cameraは今回の観測方法として
    Directorが決定する。
  */
  camera: PlannedCamera;

  timing: {
    moment: string;
  };

  mustShow: string[];

  mustNotShow: string[];

  forbidden: PlannedForbidden;

  /*
    画像AIが持つ視覚的先入観と、
    それを抑制するための拘束。
  */
  visualPriorConflicts:
    VisualPriorConflictPlan;

  witnessState:
    WitnessState;
};

type DirectSceneInput = {
  shots: ShotGraph;

  events: EventGraph;

  sceneTimeline?: SceneTimeline;

  framePlan?: FramePlan;

  visualPriorConflicts:
    VisualPriorConflictPlan;

  witnessState:
    WitnessState;

  scene?: number;
};

function removeEmptyValues(
  values: string[]
): string[] {
  return Array.from(
    new Set(
      values
        .map(
          (value) =>
            value.trim()
        )
        .filter(
          (value) =>
            value.length > 0
        )
    )
  );
}

export function directScene({
  shots,
  events,
  sceneTimeline,
  framePlan,
  visualPriorConflicts,
  witnessState,
  scene = 1,
}: DirectSceneInput): DirectorDecision {
  const shot =
    shots.shots[scene - 1];

  const event =
    events.events[scene - 1];

  const currentMoment:
    | TimelineMoment
    | undefined =
    sceneTimeline
      ?.moments[scene - 1];

  /*
    Timelineがあれば、
    物語全体ではなく
    現在の瞬間だけを使う。
  */
  const currentEvent =
    currentMoment?.title ||
    event?.title ||
    `Scene ${scene}`;

  const eventDescription =
    framePlan?.exactMoment ||
    currentMoment?.description ||
    event?.description ||
    currentEvent;

  /*
    今この瞬間に見える内容。
  */
  const timelineMustShow =
    currentMoment
      ? [
          ...currentMoment
            .visibleAction,

          ...currentMoment
            .visibleEmotion,
        ]
      : [];

  /*
    Frame Planが存在する場合は、
    選択されたBeatだけを正本にする。
  */
  const mustShow =
    removeEmptyValues(
      framePlan
        ? framePlan.mustShowNow
        : [
            ...(
              shot?.mustShow ??
              []
            ),

            ...timelineMustShow,
          ]
    );

  console.log(
    "MUST SHOW SOURCES =",
    JSON.stringify(
      {
        shotMustShow:
          shot?.mustShow ?? [],

        timelineMustShow,

        framePlanMustShowNow:
          framePlan?.mustShowNow ??
          [],

        finalMustShow:
          mustShow,
      },
      null,
      2
    )
  );

  /*
    Frame Planがある場合は、
    選択された決定的瞬間を基準に
    未来イベントを決める。

    元Timelineのscene番号基準へ
    戻らない。
  */
  const mustNotYet =
    framePlan
      ? framePlan.stopBefore
      : currentMoment
          ?.mustNotYet ?? [];

  const mustNotShow =
    removeEmptyValues([
      ...(
        shot?.mustNotShow ??
        []
      ),

      ...mustNotYet.map(
        (futureEvent) =>
          `Future event: ${futureEvent}`
      ),
    ]);

  return {
    currentShot:
      shot?.shot ?? scene,

    currentEvent,

    currentBeat: {
      title:
        currentEvent,

      description:
        `Freeze the exact instant: ${eventDescription}`,

      stopBefore: [
        "Any movement toward the next moment",
        "Any physical contact before it actually happens",
        "Any action that belongs to the following scene",
      ],
    },

    intent:
      `Observe only the current witnessed moment faithfully: ${eventDescription}`,

    priority: [
      "current witnessed moment",
      "must show facts",
      "temporal fidelity",
      "scene fidelity",
      "impossible observations",
      "current action",
      "current emotion",
    ],

    subject:
      planSubject({
        mustShow,
        eventTitle:
          currentEvent,
        witnessState,
      }),

    action:
      planAction({
        eventTitle:
          currentEvent,

        eventDescription,
      }),

    camera:
      shot?.camera ??
      planCamera({
        mustShow,
        mustNotShow,

        eventTitle:
          currentEvent,

        eventDescription,
      }),

    timing: {
      moment:
        eventDescription,
    },

    mustShow,

    mustNotShow,

    forbidden:
      planForbidden({
        extraRules: [
          ...(
            framePlan
              ? [
                  framePlan
                    .temporalInstruction,
                ]
              : []
          ),
        ],
      }),

    visualPriorConflicts,

    witnessState,
  };
}