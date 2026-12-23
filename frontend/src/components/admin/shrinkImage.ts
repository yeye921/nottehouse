/** 긴 변을 이 길이까지 줄입니다. 상품 사진으로는 충분한 크기입니다. */
const MAX_SIDE = 2400;

/**
 * 한도보다 큰 사진을 브라우저에서 JPEG로 줄입니다. (A-03)
 * 한도 안에 못 넣거나 브라우저가 사진을 읽지 못하면 null을 돌려줍니다.
 */
export async function shrinkImage(file: File, maxBytes: number): Promise<File | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  try {
    let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    for (const quality of [0.88, 0.8, 0.7]) {
      const blob = await draw(bitmap, scale, quality);
      if (blob && blob.size <= maxBytes) {
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      }
      scale *= 0.85;
    }
    return null;
  } finally {
    bitmap.close();
  }
}

function draw(bitmap: ImageBitmap, scale: number, quality: number): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);
  // 투명한 PNG는 JPEG로 바꾸면 검게 나오므로 흰 바탕을 먼저 깝니다.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}
