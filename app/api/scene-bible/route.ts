import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { NextResponse } from "next/server";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const sceneBiblePrompt = fs.readFileSync(
  path.join(
    process.cwd(),
    "docs",
    "scene-bible.md"
  ),
  "utf8"
);

type SceneBibleItem = {
  scene: number;
  characters: string[];
  environment: string;
  objects: string[];
  spatialRelationships: string[];
  actions: string[];
  dialogue: string[];
  mustPreserve: string[];
  unknowns: string[];
};

export async function POST(req: Request) {
  try {
    const {
      blueprint,
      visualExtraction,
      characterBible,
      environmentBible,
      objectBible,
    } = await req.json();

    const response = await openai.responses.create({
      model: "gpt-5",
      input: [
        {
          role: "system",
          content:
            sceneBiblePrompt +
            `

Return JSON only.
Do not include markdown.
Do not include explanations.

Use exactly this JSON shape:

{
  "scenes":[
    {
      "characters":[],
      "environment":"",
      "objects":[],
      "spatialRelationships":[],
      "actions":[],
      "dialogue":[],
      "mustPreserve":[],
      "unknowns":[]
    }
  ]
}
`,
        },
        {
          role: "user",
          content:
  `TASK:\n` +
  `First identify every chronological scene boundary from the Blueprint.\n` +
  `Only after all scene boundaries have been determined may you assemble each Scene.\n` +
  `Blueprint is the only authoritative source for chronological order.\n` +
  `Never move a later action into an earlier Scene.\n\n` +
  `Blueprint:\n${blueprint || ""}\n\n` +
            `Visual Extraction:\n${visualExtraction || ""}\n\n` +
            `Character Bible:\n${JSON.stringify(
              characterBible || {},
              null,
              2
            )}\n\n` +
            `Environment Bible:\n${JSON.stringify(
              environmentBible || {},
              null,
              2
            )}\n\n` +
            `Object Bible:\n${JSON.stringify(
              objectBible || {},
              null,
              2
            )}`,
        },
      ],
    });

    const outputText = response.output_text.trim();

    console.log("SCENE BIBLE RAW");
    console.log(outputText);

    let parsed: unknown;

    try {
      const cleaned = outputText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        {
          error:
            "Failed to parse scene bible JSON",
          raw: outputText,
        },
        { status: 500 }
      );
    }

    const result =
      parsed &&
      typeof parsed === "object" &&
      Array.isArray(
        (parsed as { scenes?: unknown }).scenes
      )
        ? (
            parsed as {
              scenes: Partial<SceneBibleItem>[];
            }
          ).scenes
        : [];

        const scenes: SceneBibleItem[] = result.map(
      (item, index) => ({
        scene:
  typeof item.scene === "number"
    ? item.scene
    : index + 1,


characters: Array.isArray(item.characters)
          ? item.characters.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        environment:
          typeof item.environment === "string"
            ? item.environment
            : "",

        objects: Array.isArray(item.objects)
          ? item.objects.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        spatialRelationships: Array.isArray(
          item.spatialRelationships
        )
          ? item.spatialRelationships.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        actions: Array.isArray(item.actions)
          ? item.actions.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        dialogue: Array.isArray(item.dialogue)
          ? item.dialogue.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        mustPreserve: Array.isArray(item.mustPreserve)
          ? item.mustPreserve.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],

        unknowns: Array.isArray(item.unknowns)
          ? item.unknowns.filter(
              (value): value is string =>
                typeof value === "string"
            )
          : [],
      })
    );

    return NextResponse.json({
      scenes,
    });
  } catch (error) {
    console.error(
      "SCENE BIBLE ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "scene bible failed",
      },
      { status: 500 }
    );
  }
}