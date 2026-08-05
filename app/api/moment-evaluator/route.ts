import fs from "fs";
import path from "path";
import OpenAI from "openai";
import { NextResponse } from "next/server";

import {
  buildDecisiveMomentPlan,
} from "@/lib/world/decisive-moment-planner";

type UnknownRecord =
  Record<string, unknown>;

function isRecord(
  value: unknown
): value is UnknownRecord {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value)
  );
}

function clampScore(
  value: unknown,
  fallback: number
): number {
  const number =
    typeof value === "number"
      ? value
      : Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(
    100,
    Math.max(
      0,
      Math.round(number)
    )
  );
}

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

const openai = new OpenAI({
  apiKey:
    process.env.OPENAI_API_KEY,
});

const momentEvaluatorPrompt =
  fs.readFileSync(
    path.join(
      process.cwd(),
      "docs",
      "moment-evaluator.md"
    ),
    "utf8"
  );

export async function POST(
  req: Request
) {
  try {
    const body: unknown =
      await req.json();

    if (!isRecord(body)) {
      return NextResponse.json(
        {
          error:
            "Request body is invalid.",
        },
        {
          status: 400,
        }
      );
    }

    const timeline =
      body.timeline;

    if (
      !isRecord(timeline) ||
      !Array.isArray(
        timeline.moments
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Timeline is missing.",
        },
        {
          status: 400,
        }
      );
    }

    /*
      Timelineから、評価前のMoment候補を作る。

      titleとdescriptionの正本は
      このplanが保持する。
    */
    const plan =
      buildDecisiveMomentPlan({
        timeline: timeline as Parameters<
          typeof buildDecisiveMomentPlan
        >[0]["timeline"],
      });

    const response =
      await openai.responses.create({
        model: "gpt-5",

        input: [
          {
            role: "system",

            content:
              momentEvaluatorPrompt,
          },

          {
            role: "user",

            content:
              `Evaluate the following witnessed moments.\n\n` +
              JSON.stringify(
                {
                  moments:
                    plan.moments.map(
                      (moment) => ({
                        id:
                          moment.id,

                        title:
                          moment.title,

                        description:
                          moment.description,
                      })
                    ),
                },
                null,
                2
              ),
          },
        ],
      });

    const outputText =
      cleanJsonText(
        response.output_text
      );

    let parsed: unknown;

    try {
      parsed =
        JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Failed to parse moment evaluation JSON.",

          raw:
            response.output_text,
        },
        {
          status: 500,
        }
      );
    }

    if (
      !isRecord(parsed) ||
      !Array.isArray(
        parsed.moments
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Moment evaluation has an invalid structure.",

          raw: parsed,
        },
        {
          status: 500,
        }
      );
    }

    /*
      GPTの評価をIDで検索できるようにする。

      GPTがtitleやdescriptionを返しても使用しない。
    */
    const evaluations =
      new Map<
        string,
        UnknownRecord
      >();

    for (
      const item of
      parsed.moments
    ) {
      if (!isRecord(item)) {
        continue;
      }

      const id =
        typeof item.id === "string"
          ? item.id.trim()
          : "";

      if (!id) {
        continue;
      }

      evaluations.set(
        id,
        item
      );
    }

    /*
      元のMomentを基準にして評価値だけを結合する。

      titleとdescriptionは
      GPTの返答ではなくplanの値を維持する。
    */
    const evaluatedMoments =
      plan.moments.map(
        (originalMoment) => {
          const evaluation =
            evaluations.get(
              originalMoment.id
            );

          if (!evaluation) {
            /*
              GPTが評価を返さなかったMomentも
              消さず、初期値のまま保持する。
            */
            return originalMoment;
          }

          const reason =
            typeof evaluation.reason ===
            "string"
              ? evaluation.reason.trim()
              : "";

          return {
            ...originalMoment,

            emotionalWeight:
              clampScore(
                evaluation.emotionalWeight,
                originalMoment
                  .emotionalWeight
              ),

            visualWeight:
              clampScore(
                evaluation.visualWeight,
                originalMoment
                  .visualWeight
              ),

            narrativeWeight:
              clampScore(
                evaluation.narrativeWeight,
                originalMoment
                  .narrativeWeight
              ),

            score:
              clampScore(
                evaluation.score,
                originalMoment.score
              ),

            ...(reason
              ? {
                  reason,
                }
              : {}),
          };
        }
      );

    console.log(
      "EVALUATED MOMENTS =",
      JSON.stringify(
        evaluatedMoments,
        null,
        2
      )
    );

    return NextResponse.json({
      moments:
        evaluatedMoments,
    });
  } catch (error) {
    console.error(
      "MOMENT EVALUATOR ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Moment evaluation failed.",
      },
      {
        status: 500,
      }
    );
  }
}