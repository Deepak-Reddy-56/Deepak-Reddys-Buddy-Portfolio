import type { Project } from '../../content/projects';

/** Crop the actual inner card out of the approved image without changing
 * the original artwork. Coordinates are fractions of the source image. */
export function projectTileCrop(project: Project) {
  return project.slug === 'lotlens'
    ? { x: 117/960, y: 110/960, w: 726/960, h: 745/960, radius: .110 }
    : { x: .121, y: .112, w: .758, h: .780, radius: .108 };
}

export function projectTileUrl(project: Project): string {
  return import.meta.env.BASE_URL + 'projects/' + project.slug + (['lotlens', 'tomato-dispatch'].includes(project.slug) ? '.svg' : '.webp');
}

const SIZE = 960;
const FACE_WIDTH = 790;

/** The outer photograph's background is discarded, not painted over.
 * Render the real rounded card with a clean transparent margin and shadow. */
export function makeProjectTexture(project: Project, onReady: () => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const crop = projectTileCrop(project);
  const w = FACE_WIDTH, h = w * crop.h / crop.w;
  const x = (SIZE - w) / 2, y = (SIZE - h) / 2 - 8;
  const radius = w * crop.radius;

  const draw = (img?: HTMLImageElement) => {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.shadowColor = 'rgba(37, 31, 24, .21)';
    ctx.shadowBlur = 33;
    ctx.shadowOffsetY = 19;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = '#f5f1ed';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    try {
    if(img) {
      // Rasterize the entire source into a known square before cropping.
      // SVG intrinsic dimensions can otherwise disagree with their viewBox.
      const raster = document.createElement('canvas');
      raster.width = raster.height = SIZE;
      const source = raster.getContext('2d');
      if (!source) throw new Error('Artwork rasterization unavailable');
      source.drawImage(img, 0, 0, SIZE, SIZE);
      ctx.drawImage(raster, crop.x*SIZE, crop.y*SIZE,
        crop.w*SIZE, crop.h*SIZE, x, y, w, h);
    } else {
      ctx.fillStyle = '#34322f';
      ctx.textAlign = 'center';
      ctx.font = '500 44px Arial, sans-serif';
      ctx.fillText(project.name, SIZE/2, SIZE/2, w-48);
    }
    } finally { ctx.restore(); }
  };
  draw();
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    try {
      draw(img);
    } catch {
      // Restore the named placeholder if a source cannot be rasterized.
      draw();
    }
    onReady();
  };
  img.onerror = () => { draw(); onReady(); };
  img.src = projectTileUrl(project);
  return canvas;
}
