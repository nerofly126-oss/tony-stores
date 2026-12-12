import { createHash, randomUUID } from "node:crypto";

function cloudinaryConfig() {
  const cloudinaryUrl = process.env["CLOUDINARY_URL"];
  if (cloudinaryUrl) {
    let parsed: URL;
    try {
      parsed = new URL(cloudinaryUrl);
    } catch {
      throw new Error("CLOUDINARY_URL is invalid.");
    }
    const cloudName = parsed.hostname;
    const apiKey = decodeURIComponent(parsed.username);
    const apiSecret = decodeURIComponent(parsed.password);
    if (parsed.protocol !== "cloudinary:" || !cloudName || !apiKey || !apiSecret) {
      throw new Error("CLOUDINARY_URL is invalid.");
    }
    return { cloudName, apiKey, apiSecret };
  }

  const cloudName = process.env["CLOUDINARY_CLOUD_NAME"];
  const apiKey = process.env["CLOUDINARY_API_KEY"];
  const apiSecret = process.env["CLOUDINARY_API_SECRET"];
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Cloudinary is not configured.");
  return { cloudName, apiKey, apiSecret };
}

export function cloudinaryIsConfigured() {
  try {
    cloudinaryConfig();
    return true;
  } catch {
    return false;
  }
}

function signParameters(parameters: Record<string, string>, apiSecret: string) {
  const serialized = Object.entries(parameters).toSorted(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}=${value}`).join("&");
  return createHash("sha1").update(`${serialized}${apiSecret}`).digest("hex");
}

export function createProductUploadSignature(productId: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(productId)) throw new Error("Product ID is invalid.");
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = "tony-stores/products";
  const publicId = `${folder}/${productId}-${timestamp}-${randomUUID().slice(0, 8)}`;
  const parameters = { folder, public_id: publicId, timestamp };
  return { cloudName, apiKey, timestamp, folder, publicId, signature: signParameters(parameters, apiSecret) };
}

export async function deleteProductImage(publicId: string) {
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const parameters = { public_id: publicId, timestamp };
  const form = new FormData();
  form.set("public_id", publicId);
  form.set("timestamp", timestamp);
  form.set("api_key", apiKey);
  form.set("signature", signParameters(parameters, apiSecret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, { method: "POST", body: form });
  if (!response.ok) throw new Error("Cloudinary could not remove this product image.");
}
