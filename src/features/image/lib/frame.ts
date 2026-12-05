/** Layout for rounding corners and adding a border around a photo. */

export type FrameOptions = {
  /** Corner radius as a percentage of the shorter side of the photo. */
  radius: number;
  /** Border thickness in pixels, drawn outside the photo. */
  border: number;
  /** Extra transparent (or filled) padding outside the border, in pixels. */
  padding: number;
};

export const DEFAULT_FRAME: FrameOptions = { radius: 8, border: 16, padding: 0 };

export type Box = { x: number; y: number; width: number; height: number };

export type FrameLayout = {
  width: number;
  height: number;
  image: Box;
  radius: number;
  border: number;
  padding: number;
};

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

export function frameLayout(
  imageWidth: number,
  imageHeight: number,
  options: FrameOptions,
): FrameLayout {
  const border = Math.max(0, Math.round(options.border));
  const padding = Math.max(0, Math.round(options.padding));
  const inset = border + padding;
  const width = imageWidth + inset * 2;
  const height = imageHeight + inset * 2;
  const radius = Math.round(
    (clamp(options.radius, 0, 50) / 100) * Math.min(imageWidth, imageHeight),
  );
  return {
    width,
    height,
    image: { x: inset, y: inset, width: imageWidth, height: imageHeight },
    radius: Math.min(radius, Math.floor(imageWidth / 2), Math.floor(imageHeight / 2)),
    border,
    padding,
  };
}

export function paintFrame(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  layout: FrameLayout,
  borderColor: string,
  scale = 1,
  background?: string,
) {
  const width = Math.max(1, Math.round(layout.width * scale));
  const height = Math.max(1, Math.round(layout.height * scale));
  const imageBox = {
    x: layout.image.x * scale,
    y: layout.image.y * scale,
    width: layout.image.width * scale,
    height: layout.image.height * scale,
  };
  const radius = layout.radius * scale;
  const padding = layout.padding * scale;
  const outerRadius = Math.min(radius + layout.border * scale, width / 2, height / 2);

  context.clearRect(0, 0, width, height);
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }

  if (layout.border > 0) {
    context.fillStyle = borderColor;
    roundedRect(
      context,
      { x: padding, y: padding, width: width - padding * 2, height: height - padding * 2 },
      outerRadius,
    );
    context.fill();
  }

  context.save();
  roundedRect(context, imageBox, radius);
  context.clip();
  context.drawImage(image, imageBox.x, imageBox.y, imageBox.width, imageBox.height);
  context.restore();
}

function roundedRect(context: CanvasRenderingContext2D, box: Box, radius: number) {
  const r = Math.min(radius, box.width / 2, box.height / 2);
  context.beginPath();
  context.roundRect(box.x, box.y, box.width, box.height, r);
}
