import { ColumnDef, SchemaModel } from '../../core/playground/schema-model';
import { CARD_W, buildEdges } from './er-canvas';

const HEADER = 42;
const ROW = 26;
const PAD = 40;
const FONT = "'JetBrains Mono', Consolas, Menlo, monospace";

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The ER diagram as a standalone SVG file, drawn like the on-screen canvas: table cards with
 * PK and FK marks, and crow's-foot lines. Uses only system fonts, so it looks the same anywhere.
 */
export function diagramSvg(
  model: SchemaModel,
  typeLabel: (c: ColumnDef) => string = (c) => c.type,
): { svg: string; width: number; height: number } {
  const minX = Math.min(...model.tables.map((t) => t.x)) - PAD;
  const minY = Math.min(...model.tables.map((t) => t.y)) - PAD;
  const maxX = Math.max(...model.tables.map((t) => t.x + CARD_W + 80));
  const maxY = Math.max(...model.tables.map((t) => t.y + HEADER + t.columns.length * ROW)) + PAD;
  const width = Math.round(maxX - minX);
  const height = Math.round(maxY - minY);
  const fks = new Set(model.relations.map((r) => r.fromColumnId));

  const edges = buildEdges(model, null)
    .map(
      (e) =>
        `<g stroke="#636E90" stroke-width="1.5" fill="none"><title>${escape(e.label)}</title>` +
        `<path d="${e.path}"/><path d="${e.childMark}"/><path d="${e.parentMark}"/></g>`,
    )
    .join('');

  const cards = model.tables
    .map((t, i) => {
      const h = HEADER + t.columns.length * ROW;
      const rows = t.columns
        .map((c, j) => {
          const y = t.y + HEADER + j * ROW;
          const mid = y + ROW / 2 + 4;
          const badge = c.primaryKey
            ? `<rect x="${t.x + 10}" y="${mid - 11}" width="22" height="14" rx="3" fill="#FFE066"/>` +
              `<text x="${t.x + 21}" y="${mid}" font-size="9" font-weight="700" text-anchor="middle" fill="#18213F">PK</text>`
            : fks.has(c.id)
              ? `<rect x="${t.x + 10}" y="${mid - 11}" width="22" height="14" rx="3" fill="#18213F"/>` +
                `<text x="${t.x + 21}" y="${mid}" font-size="9" font-weight="700" text-anchor="middle" fill="#FFFFFF">FK</text>`
              : '';
          return (
            `<line x1="${t.x}" x2="${t.x + CARD_W}" y1="${y}" y2="${y}" stroke="#E1E6F1"/>${badge}` +
            `<text x="${t.x + 40}" y="${mid}" font-size="13" fill="#18213F"${c.primaryKey ? ' font-weight="700"' : ''}>${escape(c.name)}</text>` +
            `<text x="${t.x + CARD_W - 10}" y="${mid}" font-size="12" text-anchor="end" fill="#8A94B2">${escape(typeLabel(c))}</text>`
          );
        })
        .join('');
      return (
        `<g><clipPath id="card${i}"><rect x="${t.x}" y="${t.y}" width="${CARD_W}" height="${h}" rx="10"/></clipPath>` +
        `<g clip-path="url(#card${i})"><rect x="${t.x}" y="${t.y}" width="${CARD_W}" height="${h}" fill="#FFFFFF"/>` +
        `<rect x="${t.x}" y="${t.y}" width="${CARD_W}" height="${HEADER}" fill="#EEF1F8"/>` +
        `<text x="${t.x + 12}" y="${t.y + 26}" font-size="15" font-weight="700" fill="#18213F">${escape(t.name)}</text>` +
        `${rows}</g>` +
        `<rect x="${t.x}" y="${t.y}" width="${CARD_W}" height="${h}" rx="10" fill="none" stroke="#C9D1E3" stroke-width="2"/></g>`
      );
    })
    .join('');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${minX} ${minY} ${width} ${height}" font-family="${escape(FONT)}">` +
    `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#F5F7FB"/>${edges}${cards}</svg>`;
  return { svg, width, height };
}

/** Draws an SVG onto a canvas, at twice its size unless that is too big, and returns a PNG. */
export function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      // Browsers refuse canvases much past 16,000 pixels a side.
      const scale = Math.min(2, 8000 / Math.max(width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.scale(scale, scale);
      ctx.drawImage(image, 0, 0, width, height);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No PNG'))), 'image/png');
    };
    image.onerror = () => reject(new Error('Could not draw the diagram'));
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
