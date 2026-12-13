import { describe, expect, it } from 'vitest';
import { PageBuilderHistory } from '../../../../../admin/src/app/features/pages/page-builder-history';
import { PAGE_BLOCK_REGISTRY } from '../../../../../admin/src/app/features/pages/page-blocks.registry';

describe('page builder support', () => {
  it('undoes and redoes bounded immutable snapshots', () => {
    const history = new PageBuilderHistory<string>(2);
    history.record(['hero']);
    expect(history.undo(['hero', 'text'])).toEqual(['hero']);
    expect(history.redo(['hero'])).toEqual(['hero', 'text']);
    history.record(['hero', 'text', 'image']);
    history.record(['hero', 'text', 'image', 'cta']);
    history.record(['hero', 'text', 'image', 'cta', 'faq']);
    expect(history.undo(['current'])).toEqual(['hero', 'text', 'image', 'cta', 'faq']);
  });

  it('registers all page block renderers and backend enum defaults', () => {
    const supported = ['hero', 'richText', 'image', 'imageText', 'cta', 'contactInfo', 'contactForm', 'faq', 'columns', 'gallery', 'features', 'map', 'videoEmbed', 'productList', 'divider', 'spacer'];
    for (const type of supported) expect(PAGE_BLOCK_REGISTRY[type]?.renderer).toBeDefined();
    expect(PAGE_BLOCK_REGISTRY['features'].defaultProps['columns']).toBe(3);
    expect(PAGE_BLOCK_REGISTRY['divider'].defaultProps['style']).toBe('line');
  });
});