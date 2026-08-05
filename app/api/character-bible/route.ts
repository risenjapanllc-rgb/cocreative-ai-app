import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { NextResponse } from "next/server";

import {
  buildCacheKey,
  readCache,
  writeCache,
} from "@/lib/cache/witness-cache";

const MODEL = "gpt-5";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const characterBiblePrompt = fs.readFileSync(
  path.join(
    process.cwd(),
    "docs",
    "character-bible.md"
  ),
  "utf8"
);

type UnknownRecord = Record<string, unknown>;

function cleanJsonText(
  value: string
): string {
  return value
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function POST(req: Request) {
  try {
    const {
      blueprint,
      visualExtraction,
    } = await req.json();

    const normalizedBlueprint =
      typeof blueprint === "string"
        ? blueprint
        : "";

    const normalizedVisualExtraction =
      typeof visualExtraction === "string"
        ? visualExtraction
        : "";

    const cacheKey = buildCacheKey({
      version: "character-bible-v1",
      model: MODEL,
      systemPrompt:
        characterBiblePrompt,
      blueprint:
        normalizedBlueprint,
      visualExtraction:
        normalizedVisualExtraction,
    });

    const cached =
      await readCache<UnknownRecord>(
        "character-bible",
        cacheKey
      );

    if (cached) {
      return NextResponse.json(
        cached
      );
    }

    console.log(
      "CACHE MISS (character-bible)"
    );

    const response =
      await openai.responses.create({
        model: MODEL,
        input: [
          {
            role: "system",
            content:
              characterBiblePrompt +
              `

Return JSON only.
Do not include markdown.
Do not include explanations.
`,
          },
          {
            role: "user",
            content:
              `Blueprint:\n${normalizedBlueprint}\n\n` +
              `Visual Extraction:\n${normalizedVisualExtraction}`,
          },
        ],
      });

    const outputText =
      response.output_text.trim();

    let parsed: UnknownRecord;

    try {
      const cleaned =
        cleanJsonText(
          outputText
        );

      const value =
        JSON.parse(cleaned);

      if (
        !value ||
        typeof value !==
          "object" ||
        Array.isArray(value)
      ) {
        throw new Error(
          "Character Bible JSON must be an object."
        );
      }

      parsed =
        value as UnknownRecord;
    } catch (error) {
      console.error(
        "RAW OUTPUT =",
        outputText
      );

      console.error(
        "CHARACTER BIBLE PARSE ERROR =",
        error
      );

      return NextResponse.json(
        {
          error:
            "Failed to parse character bible JSON",
          raw: outputText,
        },
        {
          status: 500,
        }
      );
    }

    console.log(
      "CHARACTER BIBLE ="
    );
    console.log(
      JSON.stringify(
        parsed,
        null,
        2
      )
    );

    await writeCache(
      "character-bible",
      cacheKey,
      parsed
    );

    return NextResponse.json(
      parsed
    );
  } catch (error) {
    console.error(
      "CHARACTER BIBLE ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "character bible failed",
      },
      {
        status: 500,
      }
    );
  }
}