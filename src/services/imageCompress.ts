import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface CompressedImagePayload {
  data: string;
  mimeType: string;
}

const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.65;

function stripDataPrefix(raw: string, fallbackMime: string): CompressedImagePayload {
  const trimmed = raw.trim();
  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: fallbackMime, data: trimmed };
}

/**
 * Resizes and compresses a captured/selected plant image to a compact JPEG base64
 * string before posting it to the Cloudflare Workers proxy.
 */
export async function compressImageForProxy(
  photoUri?: string,
  fallbackBase64?: string,
  fallbackMime = 'image/jpeg',
): Promise<CompressedImagePayload | null> {
  if (photoUri) {
    let context: ReturnType<typeof ImageManipulator.manipulate> | null = null;
    let rendered: Awaited<ReturnType<ReturnType<typeof ImageManipulator.manipulate>['renderAsync']>> | null = null;
    try {
      context = ImageManipulator.manipulate(photoUri);
      context.resize({ width: MAX_DIMENSION });
      rendered = await context.renderAsync();
      const result = await rendered.saveAsync({
        compress: JPEG_QUALITY,
        format: SaveFormat.JPEG,
        base64: true,
      });
      if (result.base64 && result.base64.trim().length > 0) {
        return { data: result.base64.trim(), mimeType: 'image/jpeg' };
      }
    } catch (_err) {
      // Fall back to caller-supplied base64 if native manipulation is unavailable
    } finally {
      try {
        rendered?.release?.();
      } catch (_err) {
        // Ignore native cleanup failures
      }
      try {
        context?.release?.();
      } catch (_err) {
        // Ignore native cleanup failures
      }
    }
  }

  if (fallbackBase64 && fallbackBase64.trim().length > 0) {
    return stripDataPrefix(fallbackBase64, fallbackMime);
  }
  return null;
}

/**
 * Generates a compact persistent JPEG data URI (~200px wide) so user-captured
 * photos survive temporary cache cleanup on iOS/Android.
 */
export async function createThumbnailDataUri(
  photoUri?: string,
  fallbackBase64?: string,
): Promise<string | undefined> {
  if (photoUri) {
    let context: ReturnType<typeof ImageManipulator.manipulate> | null = null;
    let rendered: Awaited<ReturnType<ReturnType<typeof ImageManipulator.manipulate>['renderAsync']>> | null = null;
    try {
      context = ImageManipulator.manipulate(photoUri);
      context.resize({ width: 220 });
      rendered = await context.renderAsync();
      const result = await rendered.saveAsync({
        compress: 0.55,
        format: SaveFormat.JPEG,
        base64: true,
      });
      if (result.base64 && result.base64.trim().length > 0) {
        return `data:image/jpeg;base64,${result.base64.trim()}`;
      }
    } catch (_err) {
      // Fall back to URI or caller base64
    } finally {
      try {
        rendered?.release?.();
      } catch (_err) {
        // Ignore cleanup error
      }
      try {
        context?.release?.();
      } catch (_err) {
        // Ignore cleanup error
      }
    }
    return photoUri;
  }

  if (fallbackBase64 && fallbackBase64.trim().length > 0) {
    const clean = stripDataPrefix(fallbackBase64, 'image/jpeg');
    return `data:${clean.mimeType};base64,${clean.data}`;
  }
  return undefined;
}
