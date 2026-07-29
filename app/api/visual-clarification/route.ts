import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { NextResponse } from "next/server";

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
                previousClarification ||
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
      GPT の true / false だけに依存しない。

      質問が残っておらず、
      視覚的事実と保持条件が存在するなら、
      unknowns に細部が残っていても
      Visual Extraction へ進める。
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

    return NextResponse.json({
      summary:
        typeof parsed.summary ===
        "string"
          ? parsed.summary
          : "",

      knownVisualFacts,

      missingInformation,

      questions,

      mustPreserve,

      unknowns,

      readyForVisualExtraction,
    });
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