
import {
  AIMessage,
  HumanMessage,
  SystemMessage
} from "@langchain/core/messages";

import { getModel } from "../config/llmModels.js";
import { getMemory } from "../config/memory.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentLimit.js";

export const chatAgent = async (state) => {

  try {

    // 1. Validate input
    if (!state.prompt?.trim()) {
      throw new Error("Please enter a message");
    }

    // 2. Check agent limit
    await checkAgentLimit(state.userId, "chat");

    // 3. Get LLM model
    const llm = await getModel("chat");

    // 4. Get conversation history
    const history = await getMemory(state.conversationId);

    // 5. Prepare search context
    const searchContext = state.searchResults?.length
      ? `
Web Search Results:

${JSON.stringify(state.searchResults, null, 2)}

Instructions:
- Use search results to answer the user.
- Prioritize information from search results.
- Do not mention internal tools.
- If information is unavailable in search results, clearly say so.
`
      : "";

    // 6. System prompt
    const systemPrompt = `
You are CortexAI, an intelligent AI assistant.

${searchContext}

General Rules:

- Answer naturally and accurately.
- For simple questions and greetings, use plain text.
- For technical, educational, coding, or detailed topics, use clean Markdown.
- Explain technical concepts clearly.
- Never invent facts.
- Do not mention internal tools.

Formatting:

- Use # for titles and ## for sections.
- Leave a blank line after headings.
- Use bullet points for lists.
- Use numbered lists for steps.
- Use fenced code blocks with language tags for code.
- Keep paragraphs short and readable.
- Never write headings and content on the same line.
- Avoid large walls of text.
`;

    // 7. Prepare messages
    const messages = [
      new SystemMessage(systemPrompt)
    ];

    // 8. Add conversation history
    if (Array.isArray(history)) {

      history.forEach((msg) => {

        if (!msg?.content) return;

        if (msg.role === "user") {
          messages.push(
            new HumanMessage(msg.content)
          );
        }

        else if (msg.role === "assistant") {
          messages.push(
            new AIMessage(msg.content)
          );
        }

      });

    }

    // 9. Add current user message
    messages.push(
      new HumanMessage(state.prompt)
    );

    // 10. Invoke LLM
    const response = await llm.invoke(messages);

    const aiResponse =
      typeof response.content === "string"
        ? response.content
        : JSON.stringify(response.content);

    if (!aiResponse) {
      throw new Error("AI returned an empty response");
    }

    // 11. Deduct credits after successful response
    await deductCredits(state.userId, "chat");

    // 12. Return result
    return {
      ...state,

      aiResponse,

      images: state.images ?? [],

      artifacts: state.artifacts ?? [],

    };

  } catch (error) {

    console.error("Chat Agent Error:", error);

    return {
      ...state,

      aiResponse:
        error?.response?.data?.message ||
        error?.data?.message ||
        error?.message ||
        "Failed to generate chat",

      images: state.images ?? [],

      artifacts: state.artifacts ?? [],

    };

  }

};
