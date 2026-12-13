export class PageBuilderHistory<T> {
  private undoStack: T[][] = [];
  private redoStack: T[][] = [];

  constructor(
    private readonly limit = 50,
    private readonly clone: (value: T[]) => T[] = value => JSON.parse(JSON.stringify(value)) as T[],
  ) {}

  get canUndo(): boolean { return this.undoStack.length > 0; }
  get canRedo(): boolean { return this.redoStack.length > 0; }

  record(previous: T[]): void {
    this.undoStack.push(this.clone(previous));
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  undo(current: T[]): T[] | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(this.clone(current));
    if (this.redoStack.length > this.limit) this.redoStack.shift();
    return this.clone(previous);
  }

  redo(current: T[]): T[] | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(this.clone(current));
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    return this.clone(next);
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }
}
