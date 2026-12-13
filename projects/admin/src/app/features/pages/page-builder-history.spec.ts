import { describe, expect, it } from 'vitest';
import { PageBuilderHistory } from './page-builder-history';

describe('PageBuilderHistory', () => {
  it('undoes and redoes immutable snapshots', () => {
    const history = new PageBuilderHistory<string>();
    history.record(['hero']);
    const afterAdd = ['hero', 'text'];

    expect(history.canUndo).toBe(true);
    expect(history.undo(afterAdd)).toEqual(['hero']);
    expect(history.canRedo).toBe(true);
    expect(history.redo(['hero'])).toEqual(afterAdd);
  });

  it('clears redo history when a new edit is recorded', () => {
    const history = new PageBuilderHistory<string>();
    history.record(['one']);
    history.undo(['one', 'two']);
    history.record(['one', 'three']);

    expect(history.canRedo).toBe(false);
  });

  it('keeps at most the configured number of undo snapshots', () => {
    const history = new PageBuilderHistory<number>(2);
    history.record([1]);
    history.record([1, 2]);
    history.record([1, 2, 3]);

    expect(history.undo([1, 2, 3, 4])).toEqual([1, 2, 3]);
    expect(history.undo([1, 2, 3])).toEqual([1, 2]);
    expect(history.canUndo).toBe(false);
  });
});
