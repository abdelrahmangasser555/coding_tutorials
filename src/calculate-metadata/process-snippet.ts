import { highlight } from "codehike/code";
import { createTwoslashFromCDN } from "twoslash-cdn";
import { CompilerOptions, JsxEmit, ModuleKind, ScriptTarget } from "typescript";
import { PublicFolderFile } from "./get-files";
import { Theme } from "./theme";

const compilerOptions: CompilerOptions = {
  lib: ["dom", "es2023"],
  jsx: JsxEmit.ReactJSX,
  target: ScriptTarget.ES2023,
  module: ModuleKind.ESNext,
};

// Twoslash is created lazily to avoid blocking metadata calculation on CDN load.
let twoslashInstance: ReturnType<typeof createTwoslashFromCDN> | null = null;
function getTwoslash() {
  if (!twoslashInstance) {
    twoslashInstance = createTwoslashFromCDN({ compilerOptions });
  }
  return twoslashInstance;
}

/**
 * Run twoslash with a timeout. If the CDN hasn't loaded within `timeoutMs`
 * milliseconds, resolve to `null` so we fall back to plain syntax highlighting.
 * This prevents the Remotion Studio from hanging for 10+ minutes on first load.
 */
async function runTwoslashWithTimeout(
  code: string,
  extension: string,
  timeoutMs = 8000,
) {
  const twoslash = getTwoslash();
  const twoslashPromise = twoslash.run(code, extension, { compilerOptions });
  const timeoutPromise = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), timeoutMs),
  );
  return Promise.race([twoslashPromise, timeoutPromise]);
}

export const processSnippet = async (step: PublicFolderFile, theme: Theme) => {
  const splitted = step.filename.split(".");
  const extension = splitted[splitted.length - 1];

  const twoslashResult =
    extension === "ts" || extension === "tsx"
      ? await runTwoslashWithTimeout(step.value, extension)
      : null;

  const highlighted = await highlight(
    {
      lang: extension,
      meta: "",
      value: twoslashResult ? twoslashResult.code : step.value,
    },
    theme,
  );

  if (!twoslashResult) {
    return highlighted;
  }

  // If it is TypeScript code, let's also generate callouts (^?) and errors
  for (const { text, line, character, length } of twoslashResult.queries) {
    const codeblock = await highlight(
      { value: text, lang: "ts", meta: "callout" },
      theme,
    );
    highlighted.annotations.push({
      name: "callout",
      query: text,
      lineNumber: line + 1,
      data: {
        character,
        codeblock,
      },
      fromColumn: character,
      toColumn: character + length,
    });
  }

  for (const { text, line, character, length } of twoslashResult.errors) {
    highlighted.annotations.push({
      name: "error",
      query: text,
      lineNumber: line + 1,
      data: { character },
      fromColumn: character,
      toColumn: character + length,
    });
  }

  return highlighted;
};
