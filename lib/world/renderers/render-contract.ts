export type RenderContract = {
  identity: string[];
  environment: string[];
  impossible: string[];
  continuity: string[];
  action: string[];
  emotion: string[];

  coreVisualFacts: string[];
};

export type BuildRenderContractInput = {
  mustShow?: string[];
  mustNotShow?: string[];
};

function cleanValues(
  values: string[] | undefined
): string[] {
  if (!values) {
    return [];
  }

  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
    )
  );
}

export function buildRenderContract(
  input: BuildRenderContractInput = {}
): RenderContract {
  return {
  identity: [],

  environment: [],

  impossible: cleanValues(
    input.mustNotShow
  ),

  continuity: [],

  action: cleanValues(
    input.mustShow
  ),

  emotion: [],

  coreVisualFacts: [],
};
}