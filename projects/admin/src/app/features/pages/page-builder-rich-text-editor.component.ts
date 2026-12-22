import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';

@Component({
  selector: 'app-page-builder-rich-text-editor',
  template: `
    <section class="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-card-background)]" dir="rtl">
      <div class="flex flex-wrap items-center gap-1 border-b border-[var(--color-border)] bg-[var(--color-surface)] p-2">
        <button type="button" (click)="run('bold')" [class]="buttonClass">ضخیم</button>
        <button type="button" (click)="run('italic')" [class]="buttonClass">مورب</button>
        <button type="button" (click)="run('bulletList')" [class]="buttonClass">فهرست</button>
        <button type="button" (click)="run('orderedList')" [class]="buttonClass">شماره‌ای</button>
        <button type="button" (click)="run('paragraph')" [class]="buttonClass">متن عادی</button>
        <span class="ms-auto text-[10px] text-[var(--color-text-muted)]">ویرایش متن صفحه</span>
      </div>
      <div #host class="min-h-28 px-3 py-2 text-xs leading-7 text-[var(--color-text)] [&_.ProseMirror]:min-h-24 [&_.ProseMirror]:outline-none [&_.ProseMirror_p]:my-2 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pr-5 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pr-5"></div>
    </section>
  `,
})
export class PageBuilderRichTextEditorComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() value = '';
  @Output() readonly valueChange = new EventEmitter<string>();
  @ViewChild('host') private host?: ElementRef<HTMLDivElement>;
  protected readonly buttonClass = 'rounded border border-[var(--color-border)] bg-[var(--color-card-background)] px-2 py-1 text-[10px] font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]';
  private editor: Editor | null = null;
  private lastValue = '';

  ngAfterViewInit(): void {
    this.editor = new Editor({
      element: this.host?.nativeElement,
      extensions: [StarterKit],
      content: this.value || '<p></p>',
      editorProps: { attributes: { dir: 'rtl', class: 'focus:outline-none' } },
      onUpdate: ({ editor }) => {
        const html = editor.getHTML();
        this.lastValue = html;
        this.valueChange.emit(html);
      },
    });
    this.lastValue = this.value;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['value'] || !this.editor || this.value === this.lastValue) return;
    this.editor.commands.setContent(this.value || '<p></p>', { emitUpdate: false });
    this.lastValue = this.value;
  }

  protected run(command: 'bold' | 'italic' | 'bulletList' | 'orderedList' | 'paragraph'): void {
    if (!this.editor) return;
    const chain = this.editor.chain().focus();
    if (command === 'bold') chain.toggleBold().run();
    else if (command === 'italic') chain.toggleItalic().run();
    else if (command === 'bulletList') chain.toggleBulletList().run();
    else if (command === 'orderedList') chain.toggleOrderedList().run();
    else chain.setParagraph().run();
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
    this.editor = null;
  }
}
