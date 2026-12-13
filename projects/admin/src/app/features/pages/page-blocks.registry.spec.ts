import { describe, expect, it } from 'vitest';
import { PAGE_BLOCK_REGISTRY } from './page-blocks.registry';

describe('page block registry', () => {
  it('registers every supported phase one and phase two block', () => {
    const required = [
      'hero', 'richText', 'image', 'imageText', 'cta', 'contactInfo', 'contactForm', 'faq',
      'columns', 'gallery', 'features', 'map', 'videoEmbed', 'productList', 'divider', 'spacer',
    ];
    for (const type of required) expect(PAGE_BLOCK_REGISTRY[type]?.renderer).toBeDefined();
  });

  it('keeps columns within the supported two-to-four column structure', () => {
    const columns = PAGE_BLOCK_REGISTRY['columns'].defaultProps['columns'];
    expect(Array.isArray(columns)).toBe(true);
    expect((columns as unknown[]).length).toBe(2);
    for (const column of columns as Array<Record<string, unknown>>) {
      const blocks = column['blocks'] as Array<Record<string, unknown>>;
      expect(['richText', 'image', 'cta']).toContain(blocks[0]?.['type']);
    }
  });

  it('uses backend enum values and numeric defaults for phase two blocks', () => {
    expect(PAGE_BLOCK_REGISTRY['features'].defaultProps['columns']).toBe(3);
    expect(PAGE_BLOCK_REGISTRY['divider'].defaultProps['style']).toBe('line');
    expect(PAGE_BLOCK_REGISTRY['spacer'].defaultProps['size']).toBe('medium');
  });

  it('uses supported product list modes and a bounded default count', () => {
    const productList = PAGE_BLOCK_REGISTRY['productList'];
    expect(productList.defaultProps['count']).toBe(8);
    expect(productList.fields.find(field => field.key === 'mode')?.options).toEqual(['latest', 'featured', 'category']);
  });
});