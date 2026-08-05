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

const promptPath = path.join(
  process.cwd(),
  "prompts",
  "visual-extraction-generator.md"
);

const systemPrompt = fs.readFileSync(
  promptPath,
  "utf8"
);

type VisualExtractionResponse = {
  visualForm: string;
};

function normalizeText(
  value: unknown
): string {
  return typeof value === "string"
    ? value
    : "";
}

export async function POST(
  req: Request
) {
  try {
    const body: unknown =
      await req.json();

    const requestBody =
      body &&
      typeof body === "object" &&
      !Array.isArray(body)
        ? body as Record<
            string,
            unknown
          >
        : {};

    const whatHappened =
      normalizeText(
        requestBody.whatHappened
      );

    const whatRemained =
      normalizeText(
        requestBody.whatRemained
      );

    const namedEmotions =
      normalizeText(
        requestBody.namedEmotions
      );

    /*
      入力・モデル・プロンプトが同じなら、
      前回のVisual Extractionを再利用する。

      プロンプトまたはモデルを変更すると、
      自動的に新しいキャッシュキーになる。
    */
    const cacheKey =
      buildCacheKey({
        version:
          "visual-extraction-v1",

        model:
          MODEL,

        systemPrompt,

        whatHappened,

        whatRemained,

        namedEmotions,
      });

    const cached =
      await readCache<
        VisualExtractionResponse
      >(
        "visual-extraction",
        cacheKey
      );

    if (
      cached &&
      typeof cached.visualForm ===
        "string"
    ) {
      return NextResponse.json(
        cached
      );
    }

    console.log(
      "CACHE MISS (visual-extraction)"
    );

    const response =
      await openai.responses.create({
        model:
          MODEL,

        input: [
          {
            role:
              "system",

            content:
              systemPrompt,
          },
          {
            role:
              "user",

            content:
              `What Happened:\n${whatHappened}\n\n` +
              `What Remained:\n${whatRemained}\n\n` +
              `Named Emotions:\n${namedEmotions}`,
          },
        ],
      });

    const outputText =
      response.output_text;

    const visualForm =
      outputText
        .replace(
          /^Visual Extraction:\s*/i,
          ""
        )
        .replace(
          /^Visual Form:\s*/i,
          ""
        )
        .trim();

    const result:
      VisualExtractionResponse = {
        visualForm,
      };

    /*
      正常に生成された結果だけを保存する。

      setWitnessCache()は使用しない。
      writeCache()へ統一する。
    */
    await writeCache(
      "visual-extraction",
      cacheKey,
      result
    );

    console.log(
      "VISUAL_EXTRACTION =",
      JSON.stringify(
        visualForm
      )
    );

    return NextResponse.json(
      result
    );
  } catch (error) {
    console.error(
      "VISUAL EXTRACTION ERROR =",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "visual extraction failed",
      },
      {
        status: 500,
      }
    );
  }
}