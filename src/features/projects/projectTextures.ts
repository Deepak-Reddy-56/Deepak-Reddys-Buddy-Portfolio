import type { Project } from '../../content/projects';

/** Artwork lives in public/projects. Keep the approved squares intact. */
export function projectTileUrl(project: Project): string {
  return import.meta.env.BASE_URL + 'projects/' + project.slug + (project.slug === 'lotlens' ? '.svg' : '.webp');
}

/** A synchronous canvas placeholder keeps the row functional while the
 * image decodes (and on load failure). The loaded square is never stretched. */
export function makeProjectTexture(project: Project, onReady: () => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 960;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f3efea';
  ctx.fillRect(0, 0, 960, 960);
  ctx.fillStyle = '#34322f';
  ctx.textAlign = 'center';
  ctx.font = '500 48px Arial, sans-serif';
  ctx.fillText(project.name, 480, 500, 860);

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    ctx.clearRect(0, 0, 960, 960);
    ctx.fillStyle = '#f3efea';
    ctx.fillRect(0, 0, 960, 960);
    const size = Math.min(960 / img.naturalWidth, 960 / img.naturalHeight);
    const w = img.naturalWidth * size;
    const h = img.naturalHeight * size;
    ctx.drawImage(img, (960 - w) / 2, (960 - h) / 2, w, h);
    onReady();
  };
  img.src = projectTileUrl(project);
  return canvas;
}
