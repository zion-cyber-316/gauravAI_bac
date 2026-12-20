
import { checkAgentLimit } from "../config/agentLimit.js";
import { getModel } from "../config/llmModels.js";
import { deductCredits } from "../utils/deductCredits.js";

export const codingAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "coding");

    const intentLlm = await getModel("intent");
    const llm = await getModel("coding");

    // 1. Detect user intent
    const intentRes = await intentLlm.invoke(`
You are an intent classifier.

Return ONLY one of these values:

CODE_GENERATION
CODE_REVIEW
CODE_EXPLANATION
DEBUGGING
OPTIMIZATION
CONVERSION
DOCUMENTATION

User Request:
${state.prompt}
`);

    const intent = String(intentRes.content)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z_]/g, "");

    const validIntents = [
      "CODE_GENERATION",
      "CODE_REVIEW",
      "CODE_EXPLANATION",
      "DEBUGGING",
      "OPTIMIZATION",
      "CONVERSION",
      "DOCUMENTATION"
    ];

    const selectedIntent = validIntents.includes(intent)
      ? intent
      : "CODE_EXPLANATION";

    // 2. Code generation
    if (selectedIntent === "CODE_GENERATION") {

      const prompt = `
You are CortexAI Coding Agent.

Generate a complete working project.

Default stack:
- HTML
- CSS
- JavaScript

Use React / Next.js / Vue ONLY if explicitly requested.

Rules:
- Responsive design.
- Modern UI.
- CSS Variables.
- Flexbox/Grid.
- Smooth scrolling.
- Hover effects.
- Beautiful spacing.
- Functional JavaScript.
- Single page unless user requests otherwise.
- Use real Unsplash images when images are needed.

Return ONLY valid JSON.

Schema:

{
  "files": [
    {
      "name": "index.html",
      "content": "..."
    },
    {
      "name": "style.css",
      "content": "..."
    },
    {
      "name": "script.js",
      "content": "..."
    }
  ]
}

Important:
- Output must be valid JSON.
- No markdown.
- No code fences.
- No explanation.
- Include complete source code.
- Escape JSON strings correctly.

User Request:
${state.prompt}
`;

      const res = await llm.invoke(prompt);

      // 3. Parse LLM response
      let content = String(res.content).trim();

      content = content
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const data = JSON.parse(content);

      // 4. Validate generated files
      if (
        !Array.isArray(data.files) ||
        data.files.length === 0
      ) {
        throw new Error("No project files generated");
      }

      const files = data.files.filter(
        file =>
          typeof file.name === "string" &&
          typeof file.content === "string"
      );

      if (!files.length) {
        throw new Error("Invalid generated project files");
      }

      // 5. Deduct credits
      await deductCredits(state.userId, "coding");

      // 6. Return artifact
      return {
        ...state,

        aiResponse: "Code Generated Successfully.",

        artifacts: [
          {
            id: Date.now(),
            type: "code",
            title: state.prompt,
            files
          }
        ]
      };
    }

    // 7. Other coding operations
    const res = await llm.invoke(`
You are CortexAI Coding Agent.

User intent: ${selectedIntent}

User request:
${state.prompt}

Provide a detailed and helpful response in Markdown.

For debugging:
- Identify the root cause.
- Explain the error.
- Provide corrected code.

For code review:
- Identify issues.
- Explain improvements.
- Provide best practices.

For optimization:
- Explain performance issues.
- Provide optimized code.

Do not generate project files.
`);

    await deductCredits(state.userId, "coding");

    return {
      ...state,
      aiResponse: res.content,
      artifacts: []
    };

  } catch (error) {

    console.error("Coding Agent Error:", error);

    return {
      ...state,

      aiResponse:
        error?.response?.data?.message ||
        error?.message ||
        "Failed to generate code",

      artifacts: []
    };
  }
};
