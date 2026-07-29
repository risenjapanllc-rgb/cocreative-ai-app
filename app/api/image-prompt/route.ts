import { buildWitnessWorld } from "@/lib/world";
import { createJournalEntry } from "@/lib/world/history";
import { updateWorld } from "@/lib/world/world-updater";

import {
  buildRenderContractFromWorld,
} from "@/lib/world/renderers/build-render-contract";

import {
  translateForOpenAI,
} from "@/lib/world/renderers/prompt-translator";

import { NextResponse } from "next/server";

type ImagePromptScene = {
  scene: number;
  title: string;
  prompt: string;
};

export async function POST(req: Request) {
  try {
    const {
  whatHappened,
  whatRemained,
  namedEmotions,
  visualExtraction,
  characterBible,
  environmentBible,
  compositionBible,
  objectBible,
  sceneBible,
  scene = 1,
} = await req.json();

    console.log(
      "CHARACTER BIBLE LENGTH =",
      JSON.stringify(characterBible || {}).length
    );

    console.log(
      "ENVIRONMENT BIBLE LENGTH =",
      JSON.stringify(environmentBible || {}).length
    );

    console.log(
      "COMPOSITION BIBLE LENGTH =",
      JSON.stringify(compositionBible || {}).length
    );

    console.log(
      "OBJECT BIBLE LENGTH =",
      JSON.stringify(objectBible || {}).length
    );

    console.log(
      "SCENE BIBLE LENGTH =",
      JSON.stringify(sceneBible || {}).length
    );

    const witnessWorld = buildWitnessWorld({
  characterBible,
  environmentBible,
  compositionBible,
  objectBible,
  sceneBible,
  scene,
});

    const updatedWorld = updateWorld({
      world: witnessWorld.world.world,
      whatHappened,
      whatRemained,
      namedEmotions,
    });

    witnessWorld.world.world = updatedWorld;

    console.log(
  "SCENE BIBLE =",
  JSON.stringify(sceneBible, null, 2)
);

    console.log(
      "WITNESS WORLD =",
      JSON.stringify(witnessWorld, null, 2)
    );

    /*
      World と DirectorDecision から
      Render Contract を構築する。
    */
    const renderContract =
      buildRenderContractFromWorld({
        world: witnessWorld.world,
        decision: witnessWorld.director,
      });

    console.log(
      "RENDER CONTRACT =",
      JSON.stringify(renderContract, null, 2)
);

    /*
      GPTにプロンプトを書かせず、
      Translatorで決定的に描画命令を作る。
    */
    const imagePrompt = translateForOpenAI({
      contract: renderContract,
      decision: witnessWorld.director,
    });

    const imagePrompts: ImagePromptScene[] = [
      {
        scene:
          witnessWorld.director.currentShot ?? 1,

        title:
          witnessWorld.director.currentEvent ||
          "Scene 1",

        prompt: imagePrompt,
      },
    ];

    const journalEntry = createJournalEntry({
      world: witnessWorld.world.world,
      director: witnessWorld.director,
      imagePrompt,
      whatHappened,
      whatRemained,
      namedEmotions,
    });

    console.log(
      "DETERMINISTIC IMAGE PROMPT =",
      imagePrompt
    );

    return NextResponse.json({
      characterBible,
      environmentBible,
      compositionBible,
      objectBible,
      sceneBible,
      witnessWorld,
      renderContract,
      journalEntry,
      imagePrompts,
      imagePrompt,
    });
  } catch (error) {
    console.error(
      "IMAGE PROMPT API ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unknown image prompt error",
      },
      { status: 500 }
    );
  }
}