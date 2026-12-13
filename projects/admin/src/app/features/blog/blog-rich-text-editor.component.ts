import { Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, AfterViewInit, Output, SimpleChanges, ViewChild, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { MediaApiService } from '../../core/media/media-api.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-blog-rich-text-editor',
  imports: [MediaCenterComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BlogRichTextEditorComponent), multi: true }],
  template: `
    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
        @if (!compact) { <button type="button" (click)="toggleSource()" [class]="sourceMode ? activeButtonClass : buttonClass">{{ sourceMode ? 'نمایش ویرایشگر' : 'کد HTML' }}</button><span class="mx-1 h-6 w-px bg-slate-200"></span> }
        @if (!sourceMode) {
          <button type="button" (click)="run('bold')" [class]="editor?.isActive('bold') ? activeButtonClass : buttonClass" aria-label="ضخیم"><strong>B</strong></button>
          <button type="button" (click)="run('italic')" [class]="editor?.isActive('italic') ? activeButtonClass : buttonClass" aria-label="ایتالیک"><em>I</em></button>
          <button type="button" (click)="run('underline')" [class]="editor?.isActive('underline') ? activeButtonClass : buttonClass" aria-label="زیرخط"><span class="underline">U</span></button>
          <span class="mx-1 h-6 w-px bg-slate-200"></span>
          <button type="button" (click)="heading(2)" [class]="editor?.isActive('heading', { level: 2 }) ? activeButtonClass : buttonClass">تیتر ۲</button>
          <button type="button" (click)="heading(3)" [class]="editor?.isActive('heading', { level: 3 }) ? activeButtonClass : buttonClass">تیتر ۳</button>
          <button type="button" (click)="run('paragraph')" [class]="editor?.isActive('paragraph') ? activeButtonClass : buttonClass">متن</button>
          <span class="mx-1 h-6 w-px bg-slate-200"></span>
          <button type="button" (click)="run('bulletList')" [class]="editor?.isActive('bulletList') ? activeButtonClass : buttonClass">فهرست</button>
          <button type="button" (click)="run('orderedList')" [class]="editor?.isActive('orderedList') ? activeButtonClass : buttonClass">شماره‌ای</button>
          <button type="button" (click)="run('blockquote')" [class]="editor?.isActive('blockquote') ? activeButtonClass : buttonClass">نقل‌قول</button>
          <button type="button" (click)="addLink()" class="{{ buttonClass }}">لینک</button>
          <button type="button" (click)="removeLink()" [disabled]="!editor?.isActive('link')" class="{{ buttonClass }}">حذف لینک</button>
          <button type="button" (click)="run('horizontalRule')" class="{{ buttonClass }}">خط جداکننده</button>
          <span class="mx-1 h-6 w-px bg-slate-200"></span>
          <button type="button" (click)="undo()" [disabled]="!editor?.can().undo()" class="{{ buttonClass }}">واگرد</button>
          <button type="button" (click)="redo()" [disabled]="!editor?.can().redo()" class="{{ buttonClass }}">ازنو</button>
        }
      </div>

      @if (sourceMode) {
        <textarea [value]="sourceHtml" (input)="updateSource($event)" dir="ltr" spellcheck="false" rows="16" class="block min-h-80 w-full resize-y border-0 bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100 outline-none focus:ring-0"></textarea>
      }
      <div #editorHost [class.hidden]="sourceMode" class="blog-rich-editor min-h-80 px-4 py-3 text-sm leading-8 text-slate-700 [&_.ProseMirror]:min-h-72 [&_.ProseMirror]:outline-none [&_.ProseMirror_p]:my-3 [&_.ProseMirror_h2]:my-5 [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_h3]:my-4 [&_.ProseMirror_h3]:text-lg [&_.ProseMirror_h3]:font-bold [&_.ProseMirror_ul]:my-3 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pr-6 [&_.ProseMirror_ol]:my-3 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pr-6 [&_.ProseMirror_blockquote]:my-4 [&_.ProseMirror_blockquote]:border-r-4 [&_.ProseMirror_blockquote]:border-indigo-300 [&_.ProseMirror_blockquote]:pr-4 [&_.ProseMirror_blockquote]:text-slate-500 [&_.ProseMirror_img]:my-4 [&_.ProseMirror_img]:max-h-[28rem] [&_.ProseMirror_img]:max-w-full [&_.ProseMirror_img]:rounded-lg"></div>

      @if (!sourceMode && !compact) {
        <div class="border-t border-slate-100 p-3">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="min-w-0 flex-1">
              <app-media-center label="افزودن تصویر به متن مقاله" [selectedIds]="[]" (selectedIdsChange)="selectImage($event)" />
            </div>
            @if (pendingImageId) {
              <div class="flex w-full flex-col gap-2 sm:max-w-xs">
                <label class="text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)
                  <input [value]="imageAlt" (input)="imageAlt = inputValue($event)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-indigo-500">
                </label>
                <button type="button" (click)="insertImage()" [disabled]="!imageAlt.trim()" class="h-10 rounded-lg bg-indigo-600 px-4 text-xs font-bold text-white disabled:opacity-40">درج تصویر در متن</button>
              </div>
            }
          </div>
          <p class="mt-2 text-[11px] leading-5 text-slate-400">تصاویر متن باید از مدیا سنتر انتخاب شوند و متن جایگزین داشته باشند. پاک‌سازی و اعتبارسنجی HTML هنگام ذخیره در بک‌اند انجام می‌شود.</p>
        </div>
      }
    </div>
  `,
})
export class BlogRichTextEditorComponent implements AfterViewInit, OnChanges, OnDestroy, ControlValueAccessor {
  @Input() value = '';
  @Input() compact = false;
  @Output() readonly valueChange = new EventEmitter<string>();
  @ViewChild('editorHost') private editorHost?: ElementRef<HTMLDivElement>;

  private readonly mediaApi = inject(MediaApiService);
  protected editor: Editor | null = null;
  protected sourceMode = false;
  protected sourceHtml = '';
  protected pendingImageId: string | null = null;
  protected imageAlt = '';
  protected readonly buttonClass = 'h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40';
  protected readonly activeButtonClass = 'h-8 rounded-md border border-indigo-300 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700';
  private lastValue = '';
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private disabled = false;

  ngAfterViewInit(): void {
    this.editor = new Editor({
      element: this.editorHost?.nativeElement,
      extensions: [
        StarterKit,
        Image.configure({ inline: false, allowBase64: false }),
      ],
      content: this.toEditorHtml(this.value),
      editorProps: { attributes: { dir: 'rtl', class: 'min-h-72 focus:outline-none' }, handleDOMEvents: { blur: () => { this.onTouched(); return false; } } },
      onUpdate: ({ editor }) => {
        const html = this.toStoredHtml(editor.getHTML());
        this.lastValue = html;
        this.valueChange.emit(html);
        this.onChange(html);
      },
    });
    this.lastValue = this.value;
    this.editor.setEditable(!this.disabled);
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
    if (this.editor && this.value !== this.lastValue && !this.sourceMode) {
      this.editor.commands.setContent(this.toEditorHtml(this.value), { emitUpdate: false });
      this.lastValue = this.value;
    }
  }

  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; this.editor?.setEditable(!disabled); }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['value'] || !this.editor || this.value === this.lastValue || this.sourceMode) return;
    this.editor.commands.setContent(this.toEditorHtml(this.value), { emitUpdate: false });
    this.lastValue = this.value;
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
    this.editor = null;
  }

  protected run(command: string): void {
    if (!this.editor) return;
    const chain = this.editor.chain().focus();
    switch (command) {
      case 'bold': chain.toggleBold().run(); break;
      case 'italic': chain.toggleItalic().run(); break;
      case 'underline': chain.toggleUnderline().run(); break;
      case 'paragraph': chain.setParagraph().run(); break;
      case 'bulletList': chain.toggleBulletList().run(); break;
      case 'orderedList': chain.toggleOrderedList().run(); break;
      case 'blockquote': chain.toggleBlockquote().run(); break;
      case 'horizontalRule': chain.setHorizontalRule().run(); break;
    }
  }

  protected heading(level: 2 | 3): void {
    this.editor?.chain().focus().toggleHeading({ level }).run();
  }

  protected addLink(): void {
    if (!this.editor) return;
    const href = window.prompt('نشانی لینک را وارد کنید:');
    if (!href?.trim()) return;
    this.editor.chain().focus().setLink({ href: href.trim() }).run();
  }

  protected removeLink(): void {
    this.editor?.chain().focus().unsetLink().run();
  }

  protected undo(): void { this.editor?.chain().focus().undo().run(); }
  protected redo(): void { this.editor?.chain().focus().redo().run(); }

  protected toggleSource(): void {
    if (this.compact || this.disabled) return;
    if (!this.sourceMode) {
      this.sourceHtml = this.toStoredHtml(this.editor?.getHTML() ?? this.value);
      this.sourceMode = true;
      return;
    }
    this.editor?.commands.setContent(this.toEditorHtml(this.sourceHtml), { emitUpdate: false });
    this.sourceMode = false;
    this.emitStoredValue(this.sourceHtml);
  }

  protected updateSource(event: Event): void {
    this.sourceHtml = (event.target as HTMLTextAreaElement).value;
    this.emitStoredValue(this.sourceHtml);
  }

  protected selectImage(ids: string[]): void {
    this.pendingImageId = ids[0] ?? null;
    this.imageAlt = '';
  }

  protected insertImage(): void {
    if (!this.editor || !this.pendingImageId || !this.imageAlt.trim()) return;
    this.editor.chain().focus().setImage({
      src: this.mediaApi.fileUrl(this.pendingImageId),
      alt: this.imageAlt.trim(),
      title: this.imageAlt.trim(),
    }).run();
    this.pendingImageId = null;
    this.imageAlt = '';
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private emitStoredValue(html: string): void {
    this.lastValue = html;
    this.valueChange.emit(html);
    this.onChange(html);
  }

  private toEditorHtml(html: string): string {
    return html.replace(/src=(["'])media:([0-9a-f-]{36})\1/gi, (_match, quote: string, id: string) => `src=${quote}${this.mediaApi.fileUrl(id)}${quote}`);
  }

  private toStoredHtml(html: string): string {
    const base = location.origin;
    const escaped = this.escapeRegExp(base);
    const pattern = new RegExp(`src=(["'])(?:${escaped})?\\/api\\/media\\/([0-9a-f-]{36})\\/file(?:\\?[^"']*)?\\1`, 'gi');
    return html.replace(pattern, (_match, quote: string, id: string) => `src=${quote}media:${id}${quote}`);
  }

  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
