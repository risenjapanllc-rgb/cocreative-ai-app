/*
  World Builder is the canonical integration layer.

  Responsibilities:

  - Integrate canonical Bible outputs.
  - Build the canonical WorldModel.
  - Build the canonical Scene Timeline.

  Never infer.

  Never reinterpret.

  Never generate new facts.

  Never modify Bible contents.
*/

import { WorldModel } from "./world-model";

import {
  extractCharacters,
  buildLocations,
  buildObjects,
} from "./world";

import {
  buildEventGraph,
} from "./event-builder";

import {
  buildSceneTimeline,
  type SceneTimeline,
} from "./build-scene-timeline";

export type WitnessWorld = {
  world: WorldModel;

  characters: unknown;
  environment: unknown;
  composition: unknown;
  objects: unknown;
  scenes: unknown;

  sceneTimeline: SceneTimeline;
};

export type BuildWorldInput = {
  characterBible?: unknown;
  environmentBible?: unknown;
  compositionBible?: unknown;
  objectBible?: unknown;
  sceneBible?: unknown;
};

export function buildWorld({
  characterBible,
  environmentBible,
  compositionBible,
  objectBible,
  sceneBible,
}: BuildWorldInput): WitnessWorld {
  console.log(
    "🔥 BUILD WORLD CALLED"
  );

  const characters =
    extractCharacters(
      characterBible
    );

  console.log(
    "🔥 CHARACTERS =",
    JSON.stringify(
      characters,
      null,
      2
    )
  );

  /*
    Scene Bible を EventGraph に変換する。
  */
  const events =
    buildEventGraph(
      sceneBible
    );

  console.log(
    "🔥 EVENTS =",
    JSON.stringify(
      events,
      null,
      2
    )
  );

  /*
    EventGraph を時間順の瞬間へ変換する。
  */
  const sceneTimeline =
    buildSceneTimeline({
      events,
    });

  console.log(
    "🔥 SCENE TIMELINE =",
    JSON.stringify(
      sceneTimeline,
      null,
      2
    )
  );

  const world: WorldModel = {
    characters,

    relationships: [],

    locations:
      buildLocations(
        environmentBible
      ),

    objects:
      buildObjects(
        objectBible
      ),

    /*
      WorldModel 内にも時間軸を保持する。
    */
    timeline:
      sceneTimeline.moments,

    themes: [],

    symbols: [],

    emotions: [],

    memories: [],

    recognitions: [],
  };

  return {
    world,

    characters:
      characterBible || {},

    environment:
      environmentBible || {},

    composition:
      compositionBible || {},

    objects:
      objectBible || {},

    scenes:
      sceneBible || {},

    sceneTimeline,
  };
}