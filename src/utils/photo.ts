const LONGEST_SIDE = 1920;

/** The picture as a JPEG that is not larger than needed. The copy also no longer says where a photo was taken. */
export async function toJpeg(file: File, longestSide = LONGEST_SIDE, quality = 0.85): Promise<{ blob: Blob; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, longestSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas');
    context.fillStyle = '#fff'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (!blob) throw new Error('No picture');
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * A photo from a phone, made small enough to send and open quickly. A picture the browser cannot read,
 * and a moving one, is sent as it is.
 */
export async function smallerPhoto(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  try {
    const { blob } = await toJpeg(file);
    return new File([blob], `${file.name.replace(/\.[^.]*$/, '')}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
