import {
  buildVisualPriorConflicts,
} from "./build-visual-prior-conflicts";
import { buildFramePlan } from "./frame-planner";
import { understandWorld } from "./understand-world";
import { buildEventGraph } from "./event-builder";
import { buildShotGraph } from "./shot-builder";
import { buildSceneTimeline } from "./build-scene-timeline";


import {
  buildDecisiveMomentPlan,
} from "./decisive-moment-planner";

import {
  evaluateMoments,
} from "./moment-evaluator";

import {
  buildSceneSelectionPlan,
} from "./scene-count-planner";

import { assembleDecisiveBeat } from "./assemble-decisive-beat";

import { directScene } from "./director";
import { buildDirectorScript } from "./director-script";

export function buildWitnessWorld({
  characterBible,
  environmentBible,
  compositionBible,
  objectBible,
  sceneBible,
  scene = 1,
}: {
  characterBible: any;
  environmentBible: any;
  compositionBible: any;
  objectBible: any;
  sceneBible: any;
  scene?: number;
}) {
  const world = understandWorld({
    characterBible,
    environmentBible,
    compositionBible,
    objectBible,
    sceneBible,
  });

  const events =
    buildEventGraph(
      sceneBible
    );

  const shots =
    buildShotGraph(
      compositionBible,
      sceneBible
    );

  /*
    証言された時系列を構築する。
  */
  const sceneTimeline =
    buildSceneTimeline({
      events,
    });

  /*
    Timelineの各Momentを、
    決定的瞬間の候補へ変換する。
  */
  const decisiveMomentPlan =
    buildDecisiveMomentPlan({
      timeline:
        sceneTimeline,
    });

  /*
    現在は同期のルールベース評価器を使用する。

    GPT API版は別の非同期経路で
    後から接続する。
  */
  const evaluatedMomentPlan =
    evaluateMoments({
      decisiveMomentPlan,
    });

  /*
    評価結果から、
    1〜4個のSceneを選択する。
  */
  const sceneSelectionPlan =
    buildSceneSelectionPlan({
      decisiveMomentPlan:
        evaluatedMomentPlan,
      maxScenes: 4,
    });

 /*
  Character・Scene・Environmentと
  画像モデルの典型的先入観との衝突を検出する。
*/
const visualPriorConflictPlan =
  buildVisualPriorConflicts({
    characterBible,
    environmentBible,
    sceneBible,
  });

/*
  既存のDirector入力形式へ変換する。

  DirectorとPrompt Translatorは変更せず、
  新しいConflict Engineのconstraintsを渡す。
*/
const aiPriorOverride = {
  constraints:
    visualPriorConflictPlan.constraints,
};

  /*
  現在のSceneとして選択された
  Decisive Momentを取得する。
*/
const selectedScene =
  sceneSelectionPlan.selectedScenes[
    scene - 1
  ];

/*
  選択されたBeatを構成する
  元Timeline Momentだけを取得する。
*/
const sourceMoments =
  selectedScene
    ? sceneTimeline.moments.filter(
        (moment) =>
          selectedScene.sourceMomentIds.includes(
            moment.id
          )
      )
    : [];

/*
  確認済みの行為・発話を、
  一つのDecisive Beatへ組み立てる。

  ここでは推測しない。
*/
const decisiveBeat =
  assembleDecisiveBeat({
    moments: sourceMoments,
  });

/*
  組み立て済みBeatを
  Frame Planへ渡す。
*/
const framePlan =
  buildFramePlan({
    sceneTimeline,
    sceneSelectionPlan,
    decisiveBeat,
    scene,
  });

  const director =
  directScene({
    shots,
    events,
    sceneTimeline,
    framePlan,
    aiPriorOverride,
    scene,
  });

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

    framePlan,

    director,

    directorScript,
  };
}