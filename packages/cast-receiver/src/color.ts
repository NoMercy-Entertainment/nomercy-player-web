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

function channels(color: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())?.[1];

  if (hex) {
    const full = hex.length === 3
      ? [...hex].map((c) => c + c).join('')
      : hex;
    const n = Number.parseInt(full, 16);

    return [(n >> 16) & 0xFF, (n >> 8) & 0xFF, n & 0xFF];
  }

  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(color.trim());

  return rgb
    ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
    : null;
}

/** The ground as `'r, g, b'`: lightness capped at 0.3, hue kept (CastGroundColor.kt); `''` when unreadable. */
export function groundColor(color: string, maxLightness = 0.3): string {
  const rgb = channels(color);

  if (!rgb)
    return '';

  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;

  if (lightness <= maxLightness)
    return rgb.join(', ');

  const delta = max - min;
  const saturation = delta === 0
    ? 0
    : delta / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;

  if (delta !== 0) {
    if (max === r) {
      hue = 60 * (((g - b) / delta + 6) % 6);
    } else if (max === g) {
      hue = 60 * ((b - r) / delta + 2);
    } else {
      hue = 60 * ((r - g) / delta + 4);
    }
  }

  const chroma = (1 - Math.abs(2 * maxLightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
  const m = maxLightness - chroma / 2;
  const sectors = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ] as const;
  const sector = sectors[Math.min(5, Math.floor(hue / 60))] ?? sectors[0];

  return sector.map((v) => Math.round((v + m) * 255)).join(', ');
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
