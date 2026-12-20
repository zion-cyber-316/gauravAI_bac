
import cloudinary from "../config/cloudinary.js";

export const getFromCloudinary = async (
  publicId,
  resourceType = "image"
) => {
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type: resourceType,
      type: "upload",
    });

    return {
      url: result.secure_url,
      public_id: result.public_id,
      format: result.format,
      bytes: result.bytes,
      resource_type: result.resource_type,
    };

  } catch (error) {
    console.error("Cloudinary Fetch Error:", error.message);
    throw error;
  }
};
