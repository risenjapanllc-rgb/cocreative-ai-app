import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

const CACHE_ROOT = path.join(
  process.cwd(),
  ".cache",
  "witness"
);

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

/*
  オブジェクトのキー順に影響されない
  安定したJSON文字列を作る。
*/
function stableStringify(
  value: unknown
): string {
  if (
    value === null ||
    typeof value !== "object"
  ) {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value
      .map((item) =>
        stableStringify(item)
      )
      .join(",")}]`;
  }

  if (!isRecord(value)) {
    return JSON.stringify(value);
  }

  const keys =
    Object.keys(value).sort();

  return `{${keys
    .map(
      (key) =>
        `${JSON.stringify(key)}:${stableStringify(
          value[key]
        )}`
    )
    .join(",")}}`;
}

/*
  入力内容からSHA-256キーを作る。

  同じ入力なら同じキーになる。
*/
export function buildCacheKey(
  input: unknown
): string {
  return createHash("sha256")
    .update(
      stableStringify(input),
      "utf8"
    )
    .digest("hex");
}

function sanitizeNamespace(
  namespace: string
): string {
  const normalized =
    namespace
      .trim()
      .replace(
        /[^a-zA-Z0-9_-]/g,
        "-"
      );

  return normalized || "default";
}

function getCacheFilePath(
  namespace: string,
  key: string
): string {
  const safeNamespace =
    sanitizeNamespace(namespace);

  return path.join(
    CACHE_ROOT,
    safeNamespace,
    `${key}.json`
  );
}

async function ensureCacheDirectory(
  namespace: string
): Promise<void> {
  const safeNamespace =
    sanitizeNamespace(namespace);

  await fs.mkdir(
    path.join(
      CACHE_ROOT,
      safeNamespace
    ),
    {
      recursive: true,
    }
  );
}

/*
  キャッシュを読む。

  見つからない場合や、
  JSONが壊れている場合はnullを返す。
*/
export async function readCache<T>(
  namespace: string,
  key: string
): Promise<T | null> {
  const filePath =
    getCacheFilePath(
      namespace,
      key
    );

  try {
    const content =
      await fs.readFile(
        filePath,
        "utf8"
      );

    const parsed: unknown =
      JSON.parse(content);

    console.log(
      `CACHE HIT (${namespace})`
    );

    return parsed as T;
  } catch (error) {
    const code =
      isRecord(error) &&
      typeof error.code === "string"
        ? error.code
        : "";

    if (code !== "ENOENT") {
      console.warn(
        `CACHE READ FAILED (${namespace}) =`,
        error
      );
    }

    return null;
  }
}

/*
  正常な結果をJSONとして保存する。
*/
export async function writeCache(
  namespace: string,
  key: string,
  value: unknown
): Promise<void> {
  await ensureCacheDirectory(
    namespace
  );

  const filePath =
    getCacheFilePath(
      namespace,
      key
    );

  const temporaryPath =
    `${filePath}.tmp`;

  const content =
    JSON.stringify(
      value,
      null,
      2
    );

  /*
    一度tmpへ書き、
    完了後に置き換えることで
    書き込み途中の壊れたJSONを防ぐ。
  */
  await fs.writeFile(
    temporaryPath,
    content,
    "utf8"
  );

  await fs.rename(
    temporaryPath,
    filePath
  );

  console.log(
    `CACHE SAVE (${namespace})`
  );
}

/*
  特定工程のキャッシュを削除する。
  開発時の手動リセット用。
*/
export async function clearCache(
  namespace: string,
  key: string
): Promise<void> {
  const filePath =
    getCacheFilePath(
      namespace,
      key
    );

  try {
    await fs.unlink(filePath);

    console.log(
      `CACHE DELETE (${namespace})`
    );
  } catch (error) {
    const code =
      isRecord(error) &&
      typeof error.code === "string"
        ? error.code
        : "";

    if (code !== "ENOENT") {
      throw error;
    }
  }
}