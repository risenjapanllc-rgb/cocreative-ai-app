import {
  buildFramePlan,
} from "./frame-planner";

import {
  understandWorld,
} from "./understand-world";

import {
  buildEventGraph,
} from "./event-builder";

import {
  buildShotGraph,
} from "./shot-builder";

import {
  buildSceneTimeline,
} from "./build-scene-timeline";

import {
  buildDecisiveMomentPlan,
} from "./decisive-moment-planner";

import {
  evaluateMoments,
} from "./moment-evaluator";

import {
  buildSceneSelectionPlan,
} from "./scene-count-planner";

import {
  assembleDecisiveBeat,
} from "./assemble-decisive-beat";

import {
  buildVisualPriorConflicts,
} from "./build-visual-prior-conflicts";

import {
  buildWitnessState,
} from "./build-witness-state";

import {
  directScene,
} from "./director";

import {
  buildDirectorScript,
} from "./director-script";

type BuildWitnessWorldInput = {
  characterBible: unknown;

  environmentBible: unknown;

  compositionBible: unknown;

  objectBible: unknown;

  sceneBible: unknown;

  scene?: number;
};

function normalizeSceneNumber(
  value: number
): number {
  if (
    !Number.isInteger(value) ||
    value < 1
  ) {
    return 1;
  }

  return value;
}

export function buildWitnessWorld({
  characterBible,
  environmentBible,
  compositionBible,
  objectBible,
  sceneBible,
  scene = 1,
}: BuildWitnessWorldInput) {
  /*
    Scene番号を安全な正数へ補正する。
  */
  const safeScene =
    normalizeSceneNumber(
      scene
    );

  /*
    Character・Environment・Composition・
    Object・Sceneを、Witness Worldの
    内部モデルへまとめる。
  */
  const world =
    understandWorld({
      characterBible,
      environmentBible,
      compositionBible,
      objectBible,
      sceneBible,
    });

  /*
    Scene Bibleから、
    証言された出来事の構造を作る。
  */
  const events =
    buildEventGraph(
      sceneBible
    );

  /*
    Composition BibleとScene Bibleから、
    Shot情報を作る。
  */
  const shots =
    buildShotGraph(
      compositionBible,
      sceneBible
    );

  /*
    証言された出来事を、
    時系列のTimeline Momentへ変換する。
  */
  const sceneTimeline =
    buildSceneTimeline({
      events,
    });

  /*
    単独Momentおよび連続Momentから、
    Decisive Beat候補を作る。
  */
  const decisiveMomentPlan =
    buildDecisiveMomentPlan({
      timeline:
        sceneTimeline,
    });

  /*
    Decisive Beat候補を評価する。

    現在は同期ルールベース評価器を使用する。
  */
  const evaluatedMomentPlan =
    evaluateMoments({
      decisiveMomentPlan,
    });

  /*
    評価結果から、
    出力する1〜4個のSceneを選択する。
  */
  const sceneSelectionPlan =
    buildSceneSelectionPlan({
      decisiveMomentPlan:
        evaluatedMomentPlan,

      maxScenes:
        4,
    });

  /*
    Character・Environment・Sceneと、
    画像モデルが持ちやすい視覚的先入観との
    衝突候補を検出する。

    この層は、証言内容そのものではなく、
    画像モデルが証言を一般的表現へ
    置き換える危険を扱う。
  */
  /*
    Character/Environment/Sceneの
    既存拘束を画像向けに翻訳する。

    衝突抑制は
    visualPriorConflictPlanに保持し、
    この層と役割を分離する。
  */
  /*
    現在要求されているSceneを取得する。

    Sceneが存在しない場合はundefinedとなり、
    後続処理では空のMoment群を使用する。
  */
  const selectedScene =
    sceneSelectionPlan
      .selectedScenes[
        safeScene - 1
      ];

  const witnessState =
    buildWitnessState({
      sceneBible,

      sourceStartIndex:
        selectedScene
          ?.sourceStartIndex,

      sourceEndIndex:
        selectedScene
          ?.sourceEndIndex,
    });

  const visualPriorConflictPlan =
    buildVisualPriorConflicts({
      characterBible,
      environmentBible,
      sceneBible,

      sourceStartIndex:
        selectedScene
          ?.sourceStartIndex,

      sourceEndIndex:
        selectedScene
          ?.sourceEndIndex,
    });

  /*
    選択されたDecisive Beatを構成する
    元Timeline Momentだけを取得する。

    sourceMomentIdsを正本とし、
    Scene番号から元Momentを推測しない。

    filterをTimeline側にかけることで、
    元の時系列順を維持する。
  */
  const sourceMomentIds =
    selectedScene
      ?.sourceMomentIds ?? [];

  const sourceMoments =
    sceneTimeline.moments.filter(
      (moment) =>
        sourceMomentIds.includes(
          moment.id
        )
    );

  /*
    選択されたMoment群を、
    一つの描画可能なDecisive Beatへ
    組み立てる。

    この層では推測・補完・意味付けを行わない。
  */
  const decisiveBeat =
    assembleDecisiveBeat({
      moments:
        sourceMoments,
    });

  /*
    組み立て済みDecisive Beatを、
    画像化する静止瞬間のFrame Planへ変換する。
  */
  const framePlan =
    buildFramePlan({
      sceneTimeline,
      sceneSelectionPlan,
      decisiveBeat,
      scene:
        safeScene,
    });

  /*
    現在のSceneを演出する。

    AI Prior Overrideと
    Visual Prior Conflict Planを
    Directorへ渡す。
  */
  const director =
  directScene({
    shots,
    events,
    sceneTimeline,
    framePlan,

    visualPriorConflicts:
      visualPriorConflictPlan,

    witnessState,

    scene,
  });

  /*
    人間が確認できるDirector Scriptを作る。
  */
  const directorScript =
    buildDirectorScript(
      director
    );

  return {
    world,

    events,

    shots,

    sceneTimeline,

    decisiveMomentPlan,

    evaluatedMomentPlan,

    sceneSelectionPlan,

    visualPriorConflictPlan,

    selectedScene,

    sourceMoments,

    decisiveBeat,

    framePlan,

    director,

    directorScript,
  };
}