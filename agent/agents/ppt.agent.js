
import { getModel } from "../config/llmModels.js";
import { generatePpt } from "../utils/generatePpt.js";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentLimit.js";

export const pptAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "ppt");

    const llm = await getModel("ppt");

    const prompt = `
You are a professional presentation designer.

Return ONLY valid JSON.

Format:

{
  "title": "",
  "subtitle": "",
  "slides": [
    {
      "title": "",
      "points": ["", "", "", ""]
    }
  ]
}

Rules:
- Generate exactly 6 content slides.
- Each slide should have 4-6 concise bullet points.
- No markdown.
- No explanation.
- Return ONLY JSON.

Topic:
${state.prompt}
`;

    const res = await llm.invoke(prompt);

    const data = JSON.parse(res.content);

    // Generate PPT
    const ppt = await generatePpt(data);

    const buffer = await ppt.write({
      outputType: "nodebuffer"
    });

    if (!buffer || buffer.length === 0) {
      throw new Error("PPT buffer is empty");
    }

    // Validate PPTX
    if (buffer.subarray(0, 2).toString() !== "PK") {
      throw new Error("Invalid PPTX format");
    }

    // Upload to Cloudinary
    const filename = `ppt-${Date.now()}.pptx`;

    const uploaded = await uploadToCloudinary(
      buffer,
      filename,
      "presentations",
      "raw"
    );

    if (!uploaded?.url) {
      throw new Error("Cloudinary upload failed");
    }

    console.log("PPT Uploaded:", uploaded);

    // Use original Cloudinary URL
    const downloadUrl = uploaded.url;

    await deductCredits(state.userId, "ppt");

    return {
      ...state,

      aiResponse: `# Presentation Generated

**${data.title}**

📥 [Download PPT](${downloadUrl})

_Your presentation is hosted on Cloudinary._`,

      artifacts: [
        {
          type: "pptx",
          title: data.title,
          url: downloadUrl,
          public_id: uploaded.public_id,
          format: "pptx"
        }
      ]
    };

  } catch (error) {
    console.error("PPT Agent Error:", error);

    return {
      ...state,
      aiResponse: error.message || "Failed to generate PPT",
      artifacts: []
    };
  }
};
