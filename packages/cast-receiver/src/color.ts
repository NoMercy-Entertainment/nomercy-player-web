const SIZE = 16;

/** Returns the pixel bytes (RGBA) of a small copy of the image, or throws when the canvas is tainted. */
function readPixels(url: string): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.crossOrigin = 'anonymous';
    image.onerror = () => reject(new Error('cover not readable'));

    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');

        canvas.width = SIZE;
        canvas.height = SIZE;

        const context = canvas.getContext('2d');

        if (!context)
          throw new Error('no canvas');

        context.drawImage(image, 0, 0, SIZE, SIZE);
        resolve(context.getImageData(0, 0, SIZE, SIZE).data);
      } catch (error) {
        reject(error);
      }
    };

    image.src = url;
  });
}

/** A cheap dominant-color pick: the mean of the opaque pixels that are neither near black, near white nor gray. */
export const dominantColor = {
  fromPixels(data: Uint8ClampedArray): string | null {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;

    for (let i = 0; i + 3 < data.length; i += 4) {
      const red = data[i]!;
      const green = data[i + 1]!;
      const blue = data[i + 2]!;
      const high = Math.max(red, green, blue);
      const low = Math.min(red, green, blue);

      if (data[i + 3]! < 125 || high < 40 || low > 215 || high - low < 24) continue;

      r += red;
      g += green;
      b += blue;
      count++;
    }

    return count === 0
      ? null
      : `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)})`;
  },

  /** `null` when the cover cannot be loaded or its pixels are blocked (CORS). */
  async fromUrl(url: string, read: (url: string) => Promise<Uint8ClampedArray> = readPixels): Promise<string | null> {
    try {
      return dominantColor.fromPixels(await read(url));
    } catch {
      return null;
    }
  },
};
