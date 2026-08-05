import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { NextResponse } from "next/server";

import {
  buildCacheKey,
  readCache,
  writeCache,
} from "@/lib/cache/witness-cache";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const visualClarificationPrompt =
  fs.readFileSync(
    path.join(
      process.cwd(),
      "docs",
      "visual-clarification.md"
    ),
    "utf8"
  );

type VisualClarificationResult = {
  summary: string;
  knownVisualFacts: string[];
  temporalTimeline: string[];
  missingInformation: string[];
  questions: string[];
  mustPreserve: string[];
  unknowns: string[];
  readyForVisualExtraction: boolean;
};

function toStringArray(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string"
    )
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function POST(
  req: Request
) {
  try {
    const {
      testimony,
      previousClarification,
      answer,
    } = await req.json();

    /*
      Prompt・入力・モデル・バージョンを
      全て含めてキャッシュキーを作る。
    */
    const key =
      buildCacheKey({
        version:
          "visual-clarification-v1",

        model:
          "gpt-5",

        systemPrompt:
          visualClarificationPrompt,

        testimony,

        previousClarification,

        answer,
      });

    /*
      ---------- CACHE ----------
    */

    const cached =
      await readCache<VisualClarificationResult>(
        "visual-clarification",
        key
      );

    if (cached) {
      console.log(
        "CACHE HIT (visual-clarification)"
      );

      return NextResponse.json(
        cached
      );
    }

    console.log(
      "CACHE MISS (visual-clarification)"
    );

    /*
      ---------- GPT ----------
    */

    console.log(
      "=== OPENAI REQUEST START ==="
    );

    console.log({
      testimony,
      answer,
      previousClarification,
    });

    const response =
      await openai.responses.create({
        model: "gpt-5",

        input: [
          {
            role: "system",

            content:
              visualClarificationPrompt,
          },

          {
            role: "user",

            content:
              `Testimony:\n${
                typeof testimony === "string"
                  ? testimony
                  : ""
              }\n\n` +
              `Previous Clarification:\n${JSON.stringify(
                previousClarification ??
                  null,
                null,
                2
              )}\n\n` +
              `Witness Answer / Correction:\n${
                typeof answer === "string"
                  ? answer
                  : ""
              }\n\n` +
              `Instruction:\n` +
              `Update the Previous Clarification using the Witness Answer / Correction.\n` +
              `If the witness correction contradicts the previous clarification, the correction wins.\n` +
              `Remove corrected items from unknowns.\n` +
              `Do not keep old incorrect descriptions.\n` +
              `Return the updated Blueprint only.`,
          },
        ],
      });

    console.log(
      "=== OPENAI RESPONSE RECEIVED ==="
    );

    const outputText =
      response.output_text.trim();

    console.log(outputText);

    let parsed:
      Record<string, unknown>;

    try {
      parsed =
        JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Failed to parse visual clarification JSON",
          raw: outputText,
        },
        {
          status: 500,
        }
      );
    }

    const knownVisualFacts =
      toStringArray(
        parsed.knownVisualFacts
      );

    const missingInformation =
      toStringArray(
        parsed.missingInformation
      );

    const questions =
      toStringArray(
        parsed.questions
      );

    const mustPreserve =
      toStringArray(
        parsed.mustPreserve
      );

    const unknowns =
      toStringArray(
        parsed.unknowns
      );

    /*
      GPTのtrue/falseだけに依存しない。
    */

    const hasCoreVisualFacts =
      knownVisualFacts.length > 0;

    const hasPreservationRules =
      mustPreserve.length > 0;

    const hasBlockingQuestions =
      questions.length > 0;

    const readyForVisualExtraction =
      Boolean(
        parsed.readyForVisualExtraction
      ) ||
      (
        hasCoreVisualFacts &&
        hasPreservationRules &&
        !hasBlockingQuestions
      );

    const result: VisualClarificationResult =
      {
        summary:
          typeof parsed.summary ===
          "string"
            ? parsed.summary
            : "",

        knownVisualFacts,

        temporalTimeline:
          toStringArray(
            parsed.temporalTimeline
          ),

        missingInformation,

        questions,

        mustPreserve,

        unknowns,

        readyForVisualExtraction,
      };

    /*
      ---------- SAVE ----------
    */

    await writeCache(
      "visual-clarification",
      key,
      result
    );

    return NextResponse.json(
      result
    );

  } catch (error) {
    console.error(
      "VISUAL CLARIFICATION ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "visual clarification failed",
      },
      {
        status: 500,
      }
    );
  }
}