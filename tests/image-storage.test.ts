import { describe, expect, it } from "vitest";
import { identifyImage } from "../src/lib/image-validation";

describe("uploaded image content validation", () => {
  it("recognizes supported raster signatures instead of trusting file extensions", () => {
    expect(identifyImage(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))?.contentType).toBe("image/jpeg");
    expect(identifyImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.contentType).toBe("image/png");
    expect(identifyImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]))?.contentType).toBe("image/webp");
    expect(identifyImage(new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x3e]))).toBeNull();
  });
});
