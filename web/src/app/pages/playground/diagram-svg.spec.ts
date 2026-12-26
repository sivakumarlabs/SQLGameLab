import { TEMPLATES } from '../../core/playground/templates';
import { diagramSvg } from './diagram-svg';

describe('diagram SVG', () => {
  it('draws every table, column and relationship as a valid SVG file', () => {
    const model = TEMPLATES.find((t) => t.id === 'shop')!.build();
    const { svg, width, height } = diagramSvg(model);
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(width).toBeGreaterThan(0);
    expect(height).toBeGreaterThan(0);
    const text = Array.from(doc.querySelectorAll('text')).map((t) => t.textContent);
    for (const table of model.tables) {
      expect(text).toContain(table.name);
      for (const column of table.columns) expect(text).toContain(column.name);
    }
    expect(doc.querySelectorAll('g > title')).toHaveLength(model.relations.length);
  });

  it('escapes names and uses the type labels it is given', () => {
    const model = TEMPLATES.find((t) => t.id === 'shop')!.build();
    model.tables[0]!.name = 'a<b>&"c"';
    const { svg } = diagramSvg(model, () => 'text[]');
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    expect(svg).toContain('a&lt;b&gt;&amp;&quot;c&quot;');
    expect(svg).toContain('text[]');
  });
});
