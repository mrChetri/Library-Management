import { createHash } from "node:crypto";

export interface CloudinarySignaturePayload {
  configured: true;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

export interface CloudinaryUnconfiguredPayload {
  configured: false;
}

export type CloudinarySignResult =
  | CloudinarySignaturePayload
  | CloudinaryUnconfiguredPayload;

/**
 * Generates a signed upload payload for Cloudinary when CLOUDINARY_* env vars
 * are configured, or returns `{ configured: false }` gracefully when unset.
 */
export function createCloudinaryUploadSignature(
  folder = "library-covers",
  nowSeconds = Math.floor(Date.now() / 1000)
): CloudinarySignResult {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return { configured: false };
  }

  const paramsToSign = `folder=${folder}&timestamp=${nowSeconds}${apiSecret}`;
  const signature = createHash("sha1").update(paramsToSign).digest("hex");

  return {
    configured: true,
    cloudName,
    apiKey,
    timestamp: nowSeconds,
    folder,
    signature,
  };
}
