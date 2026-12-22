// The player retains ownership of the packet until composition returns.
export function frameBackdrop(packet?: VideoFrame) {
  if (!packet) return undefined;
  return {
    width: packet.displayWidth,
    height: packet.displayHeight,
    draw(context: CanvasRenderingContext2D, width: number, height: number) {
      context.drawImage(packet, 0, 0, width, height);
    },
    upload(context: WebGL2RenderingContext) {
      context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, packet);
    },
  };
}
