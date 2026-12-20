
import { getModel } from "../config/llmModels.js";
import axios from "axios";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";
import { deductCredits } from "../utils/deductCredits.js";
import { checkAgentLimit } from "../config/agentLimit.js";

export const visionAgent = async (state) => {
  try {

    // 1. Check agent limit
    await checkAgentLimit(state.userId, "image");

    // 2. Get LLM model
    const llm = await getModel("image");

    // 3. Generate detailed image prompt
    const res = await llm.invoke(`
You are an elite AI image prompt engineer.

Convert the user request into a highly detailed image generation prompt.

Requirements:
- Cinematic lighting
- Professional composition
- Ultra realistic
- High detail
- Beautiful color palette
- Sharp focus
- 8K quality
- Photorealistic
- Depth of field
- Professional photography
- Stunning visuals

Return only the image prompt.

User Request:
${state.prompt}
`);

    const prompt = res.content.trim();

    // 4. Generate image
    const imageUrl =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;

    const imageRes = await axios.get(imageUrl, {
      responseType: "arraybuffer",
      timeout: 120000,
    });

    const buffer = Buffer.from(imageRes.data);

    if (!buffer || buffer.length === 0) {
      throw new Error("Generated image is empty");
    }

    // 5. Upload image to Cloudinary
    const filename = `image-${Date.now()}`;

    const uploaded = await uploadToCloudinary(
      buffer,
      filename,
      "generated-images",
      "image"
    );

    if (!uploaded?.url) {
      throw new Error("Image upload failed");
    }

    console.log("Image Uploaded:", uploaded);

    // 6. Get Cloudinary URL
    const downloadUrl = uploaded.url;

    // 7. Deduct credits
    await deductCredits(state.userId, "vision");

    // 8. Return result
    return {
      ...state,

      aiResponse: `
# Image Generated Successfully

![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

_Your image is hosted on Cloudinary._
`,

      images: [
        {
          url: downloadUrl,
          public_id: uploaded.public_id,
          format: uploaded.format,
          resource_type: "image",
        },
      ],

      artifacts: [],

    };

  } catch (error) {

    console.error("Vision Agent Error:", error);

    return {
      ...state,

      aiResponse:
        error?.response?.data?.message ||
        error?.message ||
        "Failed to generate image",

      images: [],
      artifacts: [],

    };
  }
};
