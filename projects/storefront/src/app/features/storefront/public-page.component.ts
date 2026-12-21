import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, ElementRef, EventEmitter, HostBinding, HostListener, Input, OnInit, Output, forwardRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { PageBlock, PublicPage } from '../../../../../admin/src/app/core/pages/pages.models';

@Component({
  selector: 'app-public-page',
  imports: [forwardRef(() => PublicPageBlockComponent), RouterLink],
  template: `
    <section class="mx-auto w-full min-w-0" dir="rtl">
      @if (loading()) { <div class="py-24 text-center text-sm text-slate-500">در حال دریافت صفحه...</div> }
      @else if (error()) { <div class="py-24 text-center"><h1 class="text-2xl font-bold text-slate-800">صفحه پیدا نشد</h1><p class="mt-3 text-sm text-slate-500">{{ error() }}</p><a routerLink="/" class="mt-6 inline-flex rounded-lg bg-indigo-600 px-5 py-3 text-sm font-bold text-white">بازگشت به خانه</a></div> }
      @else if (page(); as current) {
        <header class="mb-8"><h1 class="text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{{ current.title }}</h1></header>
        <div class="public-page-content space-y-8" style="container-type:inline-size;margin-inline:auto" [style.max-width]="pageContentWidth(current.content.settings?.contentWidth)" [style.background-color]="pageBackground(current.content.settings?.background)">
          @for (block of current.content.blocks; track block.id) { <app-public-page-block [block]="block" /> }
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; max-width: 100%; }
  `],
})
export class PublicPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PagesApiService);
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  readonly page = signal<PublicPage | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  pageContentWidth(token: string | null | undefined): string { const widths: Record<string,string> = { narrow:'42rem', normal:'64rem', wide:'80rem', full:'100%' }; return widths[token ?? 'normal'] ?? '64rem'; }
  pageBackground(token: string | null | undefined): string { const colors: Record<string,string> = { none:'transparent', primary:'var(--color-primary)', secondary:'var(--color-secondary)', accent:'var(--color-accent)', surface:'var(--color-surface)', muted:'var(--color-surface-alt)', dark:'var(--color-footer-background)' }; return colors[token ?? 'none'] ?? 'transparent'; }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (!slug) return;
      this.loading.set(true); this.error.set('');
      this.api.getPublic(slug).subscribe({
        next: result => {
          this.page.set(result); this.loading.set(false);
          this.titleService.setTitle(result.seoTitle || result.title);
          if (result.seoDescription) this.meta.updateTag({ name: 'description', content: result.seoDescription });
          else this.meta.removeTag("name='description'");
          this.meta.updateTag({ property: 'og:title', content: result.seoTitle || result.title });
          if (result.seoDescription) this.meta.updateTag({ property: 'og:description', content: result.seoDescription });
          if (result.ogImageUrl) this.meta.updateTag({ property: 'og:image', content: result.ogImageUrl });
          let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');
          if (!canonical) { canonical = this.document.createElement('link'); canonical.rel = 'canonical'; this.document.head.appendChild(canonical); }
          canonical.href = new URL('/' + encodeURIComponent(result.slug), this.document.location?.origin ?? 'http://localhost').toString();
        },
        error: error => { this.loading.set(false); this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'این صفحه وجود ندارد یا منتشر نشده است.' : 'دریافت محتوای صفحه با مشکل روبه‌رو شد.'); },
      });
    });
  }
}

@Component({
  selector: 'app-public-page-block',
  template: `
    <div (dragover)="editMode && !lockedMode && allowBlockDrop($event)" (dragleave)="editMode && !lockedMode && clearBlockDrop($event)" (drop)="editMode && !lockedMode && dropBeforeSelf($event)"  [class]="blockStyleClasses()" [class.page-builder-block--selected-inner]="editMode && selectedBlockId === block.id" [style]="blockStyleInline()" (click)="editMode && onBlockClick($event)">
      @if (editMode && !lockedMode && selectedBlockId === block.id) {
        @if (parentBlockId) { <div class="page-builder-floating-tools" (click)="$event.stopPropagation()">
          <button type="button" draggable="true" (dragstart)="startBlockDrag($event)" class="cursor-grab rounded px-2 text-base text-slate-500 hover:bg-indigo-50" title="برای جابه‌جایی داخل بوم بکشید" aria-label="دسته جابه‌جایی المان">⠿</button><span class="page-builder-floating-tools__label">{{ block.type }}</span>
          <button type="button" (click)="blockAction.emit({id:block.id,action:'duplicate'})" aria-label="تکثیر المان" title="تکثیر">⧉</button>
          <button type="button" (click)="blockAction.emit({id:block.id,action:'delete'})" aria-label="حذف المان" title="حذف" class="page-builder-floating-tools__delete">×</button>
        </div> }
        <button type="button" class="page-builder-resize-handle page-builder-resize-handle--width" (pointerdown)="startResize($event)" aria-label="تغییر عرض المان" title="برای تغییر عرض بکشید"></button>
        <button type="button" class="page-builder-resize-handle page-builder-resize-handle--height" (pointerdown)="startHeightResize($event)" aria-label="تغییر ارتفاع المان" title="برای تغییر ارتفاع بکشید"></button>
      }
    @switch (block.type) {
      @case ('hero') {
        <section class="relative overflow-hidden rounded-2xl bg-slate-900 px-6 py-14 text-white sm:px-12 sm:py-20" [class.text-right]="string('align') === 'start'" [class.text-left]="string('align') === 'end'" [class.text-center]="string('align') === 'center'">
          @if (image('image')?.['url']; as url) { <img [src]="url" [alt]="image('image')?.['alt'] || ''" class="absolute inset-0 size-full object-cover opacity-35"> }@if (editMode) { <button type="button" (click)="requestImageChange($event)" class="absolute left-4 top-4 z-10 rounded-lg bg-white/90 px-3 py-2 text-xs font-bold text-slate-800 shadow">تعویض تصویر پس‌زمینه</button> }
          <div class="relative mx-auto max-w-3xl"><h2 class="text-3xl font-extrabold leading-tight sm:text-5xl" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('title',$event)">{{ string('title') }}</h2>@if (string('subtitle')) { <p class="mt-5 text-base leading-8 text-white/85 sm:text-lg" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('subtitle',$event)">{{ string('subtitle') }}</p> }@if (object('button'); as button) { @if (button['label'] && button['url']) { <a [href]="safeHref(button['url'])" class="mt-7 inline-flex rounded-lg bg-white px-6 py-3 text-sm font-bold text-slate-900">{{ button['label'] }}</a> } }</div>
        </section>
      }
      @case ('richText') { @if (editMode) { <section class="prose prose-slate max-w-none text-slate-700 page-builder-editable-html" contenteditable="true" [innerHTML]="string('html')" (blur)="commitHtml($event)"></section> } @else { <section class="prose prose-slate max-w-none text-slate-700" [innerHTML]="string('html')"></section> } }
      @case ('image') { @if (image('image'); as img) { <figure class="relative mx-auto max-w-5xl"><a [href]="safeHref(string('linkUrl'))" [class.pointer-events-none]="editMode || !string('linkUrl')"><img [src]="img['url']" [alt]="img['alt'] || ''" loading="lazy" (click)="editMode && requestImageChange($event)" [class.cursor-pointer]="editMode" class="max-h-[42rem] w-full rounded-xl object-contain"></a>@if (editMode) { <button type="button" (click)="requestImageChange($event)" class="absolute bottom-3 right-3 rounded-lg bg-slate-900/85 px-3 py-2 text-xs font-bold text-white shadow">تعویض تصویر</button> }@if (string('caption')) { <figcaption class="mt-3 text-center text-sm text-slate-500">{{ string('caption') }}</figcaption> }</figure> } @else if (editMode) { <button type="button" (click)="requestImageChange($event)" class="flex min-h-40 w-full items-center justify-center rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 text-sm font-bold text-indigo-700">＋ انتخاب تصویر</button> } }
      @case ('imageText') { <section class="grid items-center gap-6 md:grid-cols-2" [class.md:direction-rtl]="string('imageSide') === 'start'">@if (image('image'); as img) { <div class="relative" [style.order]="string('imageSide') === 'end' ? 2 : 1"><img [src]="img['url']" [alt]="img['alt'] || ''" loading="lazy" (click)="editMode && requestImageChange($event)" [class.cursor-pointer]="editMode" class="max-h-[30rem] w-full rounded-xl object-cover">@if (editMode) { <button type="button" (click)="requestImageChange($event)" class="absolute bottom-3 right-3 rounded-lg bg-slate-900/85 px-3 py-2 text-xs font-bold text-white shadow">تعویض تصویر</button> }</div> } @else if (editMode) { <button type="button" (click)="requestImageChange($event)" class="flex min-h-40 items-center justify-center rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 text-xs font-bold text-indigo-700">＋ انتخاب تصویر</button> }<div [style.order]="string('imageSide') === 'end' ? 1 : 2" class="prose prose-slate max-w-none" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-html]="editMode" [innerHTML]="string('html')" (blur)="editMode && commitHtml($event)"></div></section> }
      @case ('cta') { <section class="rounded-xl px-6 py-10 text-center sm:px-10" [class]="paletteClass(string('background'))"><h2 class="text-2xl font-bold" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('title',$event)">{{ string('title') }}</h2>@if (string('text')) { <p class="mx-auto mt-3 max-w-2xl text-sm leading-7" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('text',$event)">{{ string('text') }}</p> }@if (object('button'); as button) { <a [href]="safeHref(button['url'])" class="mt-6 inline-flex rounded-lg bg-white px-5 py-3 text-sm font-bold text-slate-900">{{ button['label'] }}</a> }</section> }
      @case ('contactInfo') { <section class="rounded-xl border border-slate-200 bg-white p-6"><h2 class="text-xl font-bold text-slate-900" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('title',$event)">{{ string('title') }}</h2><div class="mt-4 grid gap-3 text-sm leading-7 text-slate-600">@if (string('address')) { <p>{{ string('address') }}</p> }@if (string('email')) { <a [href]="'mailto:' + string('email')" dir="ltr" class="w-fit">{{ string('email') }}</a> }@for (phone of stringArray('phones'); track phone) { <a [href]="'tel:' + phone" dir="ltr" class="w-fit">{{ phone }}</a> }@if (string('workingHours')) { <p>{{ string('workingHours') }}</p> }</div></section> }
      @case ('contactForm') {@if (preview) { <section class="mx-auto max-w-2xl rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6"><h2 class="font-bold text-slate-800">{{ string('title') || 'فرم تماس' }}</h2><p class="mt-2 text-sm text-slate-500">فرم در پیش‌نمایش غیرفعال است و پیام واقعی ارسال نمی‌شود.</p></section> } @else { <section class="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8"><h2 class="text-xl font-bold text-slate-900">{{ string('title') || 'ارسال پیام' }}</h2>@if (string('description')) { <p class="mt-2 text-sm leading-7 text-slate-500">{{ string('description') }}</p> }<form (submit)="submitContact($event)" class="mt-5 grid gap-4"><label class="text-xs font-semibold text-slate-600">نام و نام خانوادگی<input [value]="name" (input)="name=inputValue($event)" required minlength="2" maxlength="100" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label><label class="text-xs font-semibold text-slate-600">ایمیل<input type="email" [value]="email" (input)="email=inputValue($event)" maxlength="150" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label>@if (bool('showPhone',true)) { <label class="text-xs font-semibold text-slate-600">شماره تماس<input [value]="phone" (input)="phone=inputValue($event)" maxlength="20" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label> }@if (bool('showSubject',true)) { <label class="text-xs font-semibold text-slate-600">موضوع<input [value]="subject" (input)="subject=inputValue($event)" maxlength="150" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label> }<label class="text-xs font-semibold text-slate-600">متن پیام<textarea [value]="message" (input)="message=inputValue($event)" required minlength="10" maxlength="2000" rows="5" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm"></textarea></label><input [value]="website" (input)="website=inputValue($event)" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[10000px] h-px w-px"><button type="submit" [disabled]="sending" class="h-11 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">{{ sending ? 'در حال ارسال...' : string('submitLabel') || 'ارسال پیام' }}</button>@if (formMessage) { <p role="status" class="text-sm text-emerald-700">{{ formMessage }}</p> }@if (formError) { <p role="alert" class="text-sm text-rose-700">{{ formError }}</p> }</form></section> } }
      @case ('faq') { <section><h2 class="mb-4 text-xl font-bold text-slate-900" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('title',$event)">{{ string('title') }}</h2><div class="divide-y divide-slate-200 border-y border-slate-200">@for (item of objectArray('items'); track $index) { <details class="py-4"><summary class="cursor-pointer font-semibold text-slate-800">{{ item['question'] }}</summary><p class="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{{ item['answer'] }}</p></details> }</div></section> }
      @case ('columns') {
        <section class="page-columns-grid" [style.--page-columns]="columnsCount()" [style.--column-gap]="tokenValue('spacing', string('gap'))" [style.--column-max-width]="safeSize(string('maxWidth'))" [style.--column-stack]="stackBreakpoint(string('stackOn'))" [class.page-columns-grid--center]="string('verticalAlign') === 'center'" [class.page-columns-grid--end]="string('verticalAlign') === 'end'" [class.page-columns-grid--stretch]="string('verticalAlign') === 'stretch'">
          @for (column of objectArray('columns'); track $index) {
            <div class="page-column min-w-0 space-y-6" [class.page-column--selected]="editMode && selectedColumnKey === block.id + ':' + $index" (click)="editMode && selectColumnAt($event,$index)" (dragover)="editMode && !lockedMode && allowBlockDrop($event)" (drop)="editMode && !lockedMode && dropIntoColumn($event,$index)" [style.grid-column]="'span ' + columnSpan(column,'desktop')" [style.--tablet-span]="columnSpan(column,'tablet')" [style.--mobile-span]="columnSpan(column,'mobile')" [style.background-color]="columnStyleColor(column['style'],'background')" [style.color]="columnStyleColor(column['style'],'textColor')" [style.border-radius]="columnStyleRadius(column['style'])">
              @if (editMode && !blocksFrom(column).length) { <div class="page-column__empty">{{ lockedMode ? 'ستون خالی · ساختار این صفحه ثابت است' : 'ستون خالی · المان را انتخاب کنید یا اینجا رها کنید' }}</div> }
              @for (child of blocksFrom(column); track child.id) { <app-public-page-block [block]="child" [preview]="preview" [editMode]="editMode" [lockedMode]="lockedMode"  [selectedBlockId]="selectedBlockId" [selectedColumnKey]="selectedColumnKey" [parentBlockId]="block.id" [parentColumnIndex]="$index" [siblingIndex]="$index" (blockChange)="blockChange.emit($event)" (blockSelect)="blockSelect.emit($event)" (blockMove)="blockMove.emit($event)" (columnSelect)="columnSelect.emit($event)" (imageRequest)="imageRequest.emit($event)" (blockAction)="blockAction.emit($event)" (resizeChange)="resizeChange.emit($event)" /> }
            </div>
          }
        </section>
      }
      @case ('container') {
        <section class="page-container" [class.page-container--editing]="editMode" (dragover)="editMode && !lockedMode && allowBlockDrop($event)" (drop)="editMode && !lockedMode && dropIntoContainer($event)" [style.max-width]="safeSize(string('maxWidth'))" [style.min-height]="safeSize(string('minHeight'))" [style.flex-direction]="flexDirection(string('direction') || 'column')" [style.flex-wrap]="flexWrap(string('wrap') || 'wrap')" [style.justify-content]="flexAlignment(string('justifyContent') || 'start')" [style.align-items]="flexAlignment(string('alignItems') || 'stretch')" [style.align-content]="flexAlignment(string('alignContent') || 'stretch')" [style.gap]="safeSize(string('gap'))" [style.row-gap]="safeSize(string('rowGap'))" [style.column-gap]="safeSize(string('columnGap'))" [style]="containerResponsiveStyle()">
          @for (child of objectArray('blocks'); track child['id']) { <app-public-page-block [block]="asBlock(child)" [preview]="preview" [editMode]="editMode" [lockedMode]="lockedMode" [parentFlexDirection]="flexDirection(string('direction') || 'column')" [parentResponsiveDirections]="responsiveDirectionsForChildren()" [selectedBlockId]="selectedBlockId" [selectedColumnKey]="selectedColumnKey" [parentBlockId]="block.id" [parentColumnIndex]="null" [siblingIndex]="$index" (blockChange)="blockChange.emit($event)" (blockSelect)="blockSelect.emit($event)" (blockMove)="blockMove.emit($event)" (columnSelect)="columnSelect.emit($event)" (imageRequest)="imageRequest.emit($event)" (blockAction)="blockAction.emit($event)" (resizeChange)="resizeChange.emit($event)" /> }
          @if (editMode && !objectArray('blocks').length) {
            <div class="page-container__empty" (click)="$event.stopPropagation(); onBlockClick($event)">
              <span class="text-2xl">＋</span><strong>کانتینر خالی است</strong><span>کانتینر را انتخاب کن، سپس از پنل المان‌ها یک بلوک اضافه کن تا همین‌جا قرار بگیرد.</span>
            </div>
          }
        </section>
      }
      @case ('gallery') { <section class="page-gallery-grid" [style.--page-columns]="number('columns',3)">@for (img of objectArray('images'); track $index) { <div class="group relative"><img [src]="img['url']" [alt]="img['alt'] || ''" loading="lazy" (click)="editMode && requestImageChange($event)" [class.cursor-pointer]="editMode" class="aspect-square size-full rounded-lg object-cover"></div> }@if (editMode) { <button type="button" (click)="requestImageChange($event)" class="flex aspect-square items-center justify-center rounded-lg border-2 border-dashed border-indigo-300 bg-indigo-50/50 text-xs font-bold text-indigo-700">＋ مدیریت تصاویر</button> }</section> }
      @case ('features') { <section><h2 class="mb-5 text-xl font-bold text-slate-900" [attr.contenteditable]="editMode ? 'true' : null" [class.page-builder-editable-text]="editMode" (blur)="editMode && commitEditable('title',$event)">{{ string('title') }}</h2><div class="page-feature-grid" [style.--page-columns]="number('columns',3)">@for (item of objectArray('items'); track $index) { <article class="rounded-lg border border-slate-200 p-5"><div class="flex items-center gap-3"><span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-lg text-indigo-700" aria-hidden="true">{{ featureIcon(item['icon']) }}</span><h3 class="font-bold text-slate-800">{{ item['title'] }}</h3></div><p class="mt-2 text-sm leading-7 text-slate-600">{{ item['text'] }}</p></article> }</div></section> }
      @case ('map') { <section class="overflow-hidden rounded-xl border border-slate-200"><h2 class="px-5 py-4 font-bold text-slate-900">{{ string('title') || 'موقعیت ما' }}</h2>@if (mapEmbedUrl(); as mapUrl) { <div class="aspect-video bg-slate-100"><iframe [src]="mapUrl" title="نقشه موقعیت فروشگاه" loading="lazy" referrerpolicy="no-referrer" class="size-full border-0"></iframe></div> } @else { <p class="p-5 text-sm text-slate-500">نمایش نقشه پس از پردازش صفحه توسط سرور در دسترس خواهد بود.</p> }</section> }
      @case ('videoEmbed') { <section><h2 class="mb-3 font-bold text-slate-900">{{ string('title') }}</h2>@if (videoEmbedUrl(); as videoUrl) { <div class="aspect-video overflow-hidden rounded-xl bg-slate-950"><iframe [src]="videoUrl" [title]="string('title') || 'ویدیوی معرفی'" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" class="size-full border-0"></iframe></div> } @else { <p class="rounded-lg border border-dashed border-slate-200 p-5 text-sm text-slate-500">ویدیو پس از پردازش صفحه توسط سرور نمایش داده می‌شود.</p> }</section> }
      @case ('productList') {
        <section class="min-w-0">
          <div class="mb-5 flex items-end justify-between gap-3"><h2 class="text-xl font-bold text-slate-900">{{ string('title') || 'محصولات' }}</h2><span class="text-xs text-slate-500">{{ objectArray('products').length.toLocaleString('fa-IR') }} محصول</span></div>
          @if (objectArray('products').length) {
            <div class="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              @for (product of objectArray('products'); track product['id']) {
                <a [href]="productCardHref(product)" class="group min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
                  <div class="aspect-square overflow-hidden bg-slate-50">
                    @if (productCardImage(product); as productImage) { <img [src]="productImage" [alt]="productCardAlt(product)" loading="lazy" decoding="async" class="size-full object-contain transition duration-300 group-hover:scale-105"> }
                    @else { <div class="flex size-full items-center justify-center text-3xl text-slate-300" aria-hidden="true">▧</div> }
                  </div>
                  <div class="p-3">
                    @if (product['brandName']) { <span class="text-[10px] font-semibold text-indigo-600">{{ product['brandName'] }}</span> }
                    <h3 class="mt-1 line-clamp-2 min-h-10 text-xs leading-5 font-bold text-slate-800 group-hover:text-indigo-700">{{ product['name'] }}</h3>
                    <p class="mt-3 text-sm font-extrabold text-[var(--color-price)]">{{ formatProductPrice(product['minPrice']) }} تومان</p>
                    @if (productHasPriceRange(product)) { <p class="mt-1 text-[10px] text-slate-400">تا {{ formatProductPrice(product['maxPrice']) }} تومان</p> }
                    <span class="mt-2 block text-[10px]" [class.text-emerald-700]="productCardInStock(product)" [class.text-rose-600]="!productCardInStock(product)">{{ productCardInStock(product) ? 'موجود' : 'ناموجود' }}</span>
                  </div>
                </a>
              }
            </div>
          } @else {
            <p class="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">در حال حاضر محصولی برای نمایش در این بخش وجود ندارد.</p>
          }
        </section>
      }
      @case ('divider') { <hr class="border-t border-slate-200" [class.border-dashed]="string('style') === 'dotted'"> }
      @case ('spacer') { <div [class.h-6]="string('size') === 'small'" [class.h-12]="string('size') === 'medium'" [class.h-20]="string('size') === 'large'"></div> }
    }
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
    :host(.page-block-inline-host) { display: contents; }
    .public-page-content { container-type: inline-size; }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    .prose { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
    .prose :where(img, video, iframe, svg) { max-width: 100%; height: auto; }
    .prose table { display: block; width: 100%; max-width: 100%; overflow-x: auto; }
    .prose pre { max-width: 100%; overflow-x: auto; }
    .page-columns-grid, .page-feature-grid, .page-gallery-grid { min-width: 0; max-width: 100%; }
    .page-columns-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--column-gap, 1.5rem); max-width: var(--column-max-width, 100%); margin-inline: auto; }
    .page-feature-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .page-column { grid-column: span var(--desktop-span, 12); }
    .page-columns-grid--center { align-items: center; }
    .page-columns-grid--end { align-items: end; }
    .page-columns-grid--stretch { align-items: stretch; }
    .page-container { display: flex; min-width: 0; width: 100%; margin-inline: auto; }
    .page-container > app-public-page-block { min-width: 0; max-width: 100%; }
    @container (max-width: 767px) { .page-container { flex-direction: var(--mobile-direction, inherit) !important; flex-wrap: var(--mobile-wrap, inherit) !important; justify-content: var(--mobile-justify, inherit) !important; align-items: var(--mobile-align, inherit) !important; align-content: var(--mobile-content, inherit) !important; gap: var(--mobile-gap, inherit) !important; row-gap: var(--mobile-row-gap, inherit) !important; column-gap: var(--mobile-column-gap, inherit) !important; } }
    @container (min-width: 768px) and (max-width: 1023px) { .page-container { flex-direction: var(--tablet-direction, inherit) !important; flex-wrap: var(--tablet-wrap, inherit) !important; justify-content: var(--tablet-justify, inherit) !important; align-items: var(--tablet-align, inherit) !important; align-content: var(--tablet-content, inherit) !important; gap: var(--tablet-gap, inherit) !important; row-gap: var(--tablet-row-gap, inherit) !important; column-gap: var(--tablet-column-gap, inherit) !important; } }
    @container (min-width: 1024px) { .page-container { flex-direction: var(--desktop-direction, inherit) !important; flex-wrap: var(--desktop-wrap, inherit) !important; justify-content: var(--desktop-justify, inherit) !important; align-items: var(--desktop-align, inherit) !important; align-content: var(--desktop-content, inherit) !important; gap: var(--desktop-gap, inherit) !important; row-gap: var(--desktop-row-gap, inherit) !important; column-gap: var(--desktop-column-gap, inherit) !important; } }
    
    
    
    .page-container > :first-child { margin-top: 0; }
    .page-container > :last-child { margin-bottom: 0; }
    .page-gallery-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
    @container (min-width: 768px) {
      .page-feature-grid, .page-gallery-grid { grid-template-columns: repeat(var(--page-columns, 3), minmax(0, 1fr)); }
      .page-column { grid-column: span var(--tablet-span, 12); }
    }
    @container (min-width: 1024px) { .page-column { grid-column: span var(--desktop-span, 12); } }
    @container (max-width: 767px) { .page-column { grid-column: span var(--mobile-span, 12); } }
    @container (max-width: 767px) { .page-block-hidden-mobile { display: none !important; } }
    @container (min-width: 768px) and (max-width: 1023px) { .page-block-hidden-tablet { display: none !important; } }
    @container (min-width: 1024px) { .page-block-hidden-desktop { display: none !important; } }
    @container (max-width: 767px) { :host(.page-block-responsive) { width: var(--mobile-width, auto) !important; height: var(--mobile-height, auto) !important; min-width: var(--mobile-minWidth, 0) !important; max-width: var(--mobile-maxWidth, none) !important; min-height: var(--mobile-minHeight, 0) !important; max-height: var(--mobile-maxHeight, none) !important; flex-basis: var(--mobile-flexBasis, 0%) !important; flex-grow: var(--mobile-flexGrow, 1) !important; flex-shrink: var(--mobile-flexShrink, 1) !important; align-self: var(--mobile-alignSelf, auto) !important; order: var(--mobile-order, 0) !important; } .page-block-responsive { text-align: var(--mobile-align, inherit) !important; background-color: var(--mobile-background, inherit) !important; } }
    @container (min-width: 768px) and (max-width: 1023px) { :host(.page-block-responsive) { width: var(--tablet-width, auto) !important; height: var(--tablet-height, auto) !important; min-width: var(--tablet-minWidth, 0) !important; max-width: var(--tablet-maxWidth, none) !important; min-height: var(--tablet-minHeight, 0) !important; max-height: var(--tablet-maxHeight, none) !important; flex-basis: var(--tablet-flexBasis, 0%) !important; flex-grow: var(--tablet-flexGrow, 1) !important; flex-shrink: var(--tablet-flexShrink, 1) !important; align-self: var(--tablet-alignSelf, auto) !important; order: var(--tablet-order, 0) !important; } .page-block-responsive { text-align: var(--tablet-align, inherit) !important; background-color: var(--tablet-background, inherit) !important; } }
    @container (min-width: 1024px) { :host(.page-block-responsive) { width: var(--desktop-width, auto) !important; height: var(--desktop-height, auto) !important; min-width: var(--desktop-minWidth, 0) !important; max-width: var(--desktop-maxWidth, none) !important; min-height: var(--desktop-minHeight, 0) !important; max-height: var(--desktop-maxHeight, none) !important; flex-basis: var(--desktop-flexBasis, 0%) !important; flex-grow: var(--desktop-flexGrow, 1) !important; flex-shrink: var(--desktop-flexShrink, 1) !important; align-self: var(--desktop-alignSelf, auto) !important; order: var(--desktop-order, 0) !important; } .page-block-responsive { text-align: var(--desktop-align, inherit) !important; background-color: var(--desktop-background, inherit) !important; } }
  `],
})
export class PublicPageBlockComponent {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  @Input({ required: true }) block!: PageBlock;
  @Input() preview = false;
  @Input() editMode = false;
  @Input() lockedMode = false;
  @Input() selectedBlockId: string | null = null;
  @Input() selectedColumnKey: string | null = null;
  @Input() parentBlockId: string | null = null;
  @Input() parentColumnIndex: number | null = null;
  @Input() siblingIndex: number | null = null;
  @Input() parentFlexDirection: string | null = null;
  @Input() parentResponsiveDirections: Record<string,string> = {};
  @HostBinding('class.page-block-responsive') get responsiveHostClass(): boolean { return true; }
  @HostBinding('style.flex') get hostFlex(): string | null { const direction = this.parentFlexDirection; if (!direction) return null; const isRow = direction === 'row' || direction === 'row-reverse'; const style = this.block?.style; const resizeBasis = isRow && this.resizePreviewWidth !== null; const basisValue = resizeBasis ? this.resizePreviewWidth + '%' : this.safeSize(style?.flexBasis ?? (isRow ? style?.width : style?.height) ?? (isRow ? '0%' : 'auto')); const hasBasis = resizeBasis || !!(style?.flexBasis || (isRow ? style?.width : style?.height)); const grow = typeof style?.flexGrow === 'number' ? style.flexGrow : isRow && !hasBasis ? 1 : 0; const shrink = typeof style?.flexShrink === 'number' ? style.flexShrink : 1; return grow + ' ' + shrink + ' ' + (basisValue || (isRow ? '0%' : 'auto')); }
  @HostBinding('style.width') get hostWidth(): string | null { return this.resizePreviewWidth !== null ? this.resizePreviewWidth + '%' : this.safeSize(this.block?.style?.width) || null; }
  @HostBinding('style.minWidth') get hostMinWidth(): string | null { return this.safeSize(this.block?.style?.minWidth) || null; }
  @HostBinding('style.maxWidth') get hostMaxWidth(): string | null { return this.safeSize(this.block?.style?.maxWidth) || null; }
  @HostBinding('style.height') get hostHeight(): string | null { return this.resizePreviewHeight !== null ? this.resizePreviewHeight + 'px' : this.safeSize(this.block?.style?.height) || null; }
  @HostBinding('style.minHeight') get hostMinHeight(): string | null { return this.safeSize(this.block?.style?.minHeight) || null; }
  @HostBinding('style.maxHeight') get hostMaxHeight(): string | null { return this.safeSize(this.block?.style?.maxHeight) || null; }
  @HostBinding('style.alignSelf') get hostAlignSelf(): string | null { return this.block?.style?.alignSelf || null; }
  @HostBinding('style.order') get hostOrder(): string | null { return this.block?.style?.order == null ? null : String(this.block.style.order); }
  @HostBinding('style') get hostResponsiveStyle(): string { const css: string[] = []; const base = this.block?.style ?? {}; const responsive = this.block?.responsive as Record<string,{style?:Record<string,unknown>}|null|undefined> | undefined; for (const device of ['mobile','tablet','desktop']) { const override = responsive?.[device]?.style ?? {}; const parentDirection = this.parentResponsiveDirections[device] ?? this.parentFlexDirection ?? 'column'; const isRow = parentDirection === 'row' || parentDirection === 'row-reverse'; const responsiveWidth = override['width'] ?? base.width; const responsiveHeight = override['height'] ?? base.height; const basisDefault = isRow ? (override['flexBasis'] ?? responsiveWidth ?? base.flexBasis ?? '0%') : (override['flexBasis'] ?? responsiveHeight ?? base.flexBasis ?? 'auto'); const growDefault = override['flexGrow'] ?? base.flexGrow ?? (isRow && !(responsiveWidth || base.flexBasis) ? 1 : 0); const values: Record<string,unknown> = { width: responsiveWidth ?? 'auto', height: responsiveHeight ?? 'auto', minWidth: override['minWidth'] ?? base.minWidth ?? '0', maxWidth: override['maxWidth'] ?? base.maxWidth ?? 'none', minHeight: override['minHeight'] ?? base.minHeight ?? '0', maxHeight: override['maxHeight'] ?? base.maxHeight ?? 'none', flexBasis: basisDefault, flexGrow: growDefault, flexShrink: override['flexShrink'] ?? base.flexShrink ?? 1, alignSelf: override['alignSelf'] ?? base.alignSelf ?? 'auto', order: override['order'] ?? base.order ?? 0 }; for (const [key,value] of Object.entries(values)) css.push(`--${device}-${key}:${['width','height','minWidth','maxWidth','minHeight','maxHeight','flexBasis'].includes(key) ? (value === 'none' ? 'none' : this.safeSize(value)) : String(value)}`); } return css.join(';'); }
  @Output() blockMove = new EventEmitter<{ sourceId: string; targetBlockId: string | null; targetColumnIndex: number | null; targetIndex?: number }>();
  @Output() columnSelect = new EventEmitter<{ blockId: string; index: number }>();
  @Output() imageRequest = new EventEmitter<string>();
  @Output() blockAction = new EventEmitter<{ id: string; action: 'duplicate' | 'delete' }>();
  @Output() resizeChange = new EventEmitter<{ id: string; width?: number; height?: number }>();
  @Output() blockChange = new EventEmitter<PageBlock>();
  @Output() blockSelect = new EventEmitter<string>();
  onBlockClick(event: Event): void { event.stopPropagation(); this.blockSelect.emit(this.block.id); }
  startBlockDrag(event: DragEvent): void { event.stopPropagation(); event.dataTransfer?.setData('text/plain', this.block.id); if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'; }
  allowBlockDrop(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); (event.currentTarget as HTMLElement | null)?.classList.add('page-builder-drop-active'); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'; }
  clearBlockDrop(event: DragEvent): void { event.stopPropagation(); (event.currentTarget as HTMLElement | null)?.classList.remove('page-builder-drop-active'); }
  dropBeforeSelf(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); this.clearBlockDrop(event); const sourceId=event.dataTransfer?.getData('text/plain'); if(sourceId && this.parentBlockId) this.blockMove.emit({sourceId,targetBlockId:this.parentBlockId,targetColumnIndex:this.parentColumnIndex,targetIndex:this.siblingIndex ?? 0}); else if(sourceId) this.blockMove.emit({sourceId,targetBlockId:null,targetColumnIndex:null,targetIndex:this.siblingIndex ?? 0}); }
  dropIntoContainer(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); this.clearBlockDrop(event); const sourceId = event.dataTransfer?.getData('text/plain'); if (sourceId) this.blockMove.emit({ sourceId, targetBlockId: this.block.id, targetColumnIndex: null }); }
  dropIntoColumn(event: DragEvent,index: number): void { event.preventDefault(); event.stopPropagation(); this.clearBlockDrop(event); const sourceId = event.dataTransfer?.getData('text/plain'); if (sourceId) this.blockMove.emit({ sourceId, targetBlockId: this.block.id, targetColumnIndex: index }); }
  selectColumnAt(event: Event,index: number): void { event.stopPropagation(); this.columnSelect.emit({ blockId: this.block.id, index }); }
  requestImageChange(event: Event): void { event.preventDefault(); event.stopPropagation(); this.imageRequest.emit(this.block.id); }
  resizePreviewWidth: number | null = null;
  resizePreviewHeight: number | null = null;
  private resizeStartX = 0; private resizeStartY = 0; private resizeStartWidth = 100; private resizeStartHeight = 0; private resizing = false; private resizingHeight = false;
  startResize(event: PointerEvent): void { event.preventDefault(); event.stopPropagation(); this.resizeStartX = event.clientX; const raw = this.block?.style?.width ?? this.block?.style?.flexBasis; const parsed = typeof raw === 'string' && raw.endsWith('%') ? Number.parseFloat(raw) : 100; this.resizeStartWidth = Number.isFinite(parsed) ? parsed : 100; this.resizing = true; this.resizingHeight = false; }
  startHeightResize(event: PointerEvent): void { event.preventDefault(); event.stopPropagation(); this.resizeStartY = event.clientY; this.resizeStartHeight = this.host.nativeElement.getBoundingClientRect().height; this.resizing = true; this.resizingHeight = true; }
  @HostListener('document:pointermove',['$event']) onResizeMove(event: PointerEvent): void {
    if (!this.resizing) return;
    if (this.resizingHeight) this.resizePreviewHeight = Math.max(40,Math.min(1200,this.resizeStartHeight + event.clientY - this.resizeStartY));
    else { const host = this.host.nativeElement.getBoundingClientRect(); const delta = this.resizeStartX - event.clientX; this.resizePreviewWidth = Math.max(25,Math.min(100,this.resizeStartWidth + delta / Math.max(this.host.nativeElement.parentElement?.getBoundingClientRect().width ?? host.width,1) * 100)); }
  }
  @HostListener('document:pointerup') onResizeEnd(): void {
    if (!this.resizing) return;
    this.resizing = false;
    if (this.resizingHeight && this.resizePreviewHeight !== null) this.resizeChange.emit({ id:this.block.id,height:Math.round(this.resizePreviewHeight) });
    else if (this.resizePreviewWidth !== null) this.resizeChange.emit({ id:this.block.id,width:Math.round(this.resizePreviewWidth) });
    this.resizePreviewWidth = null; this.resizePreviewHeight = null;
  }
  private readonly host = inject(ElementRef<HTMLElement>);
  commitEditable(key: string, event: Event): void {
    const element = event.target as HTMLElement;
    const props = { ...this.block.props, [key]: element.innerText };
    this.blockChange.emit({ ...this.block, props });
  }
  commitHtml(event: Event): void {
    const element = event.target as HTMLElement;
    const props = { ...this.block.props, html: element.innerHTML };
    this.blockChange.emit({ ...this.block, props });
  }
  name=''; email=''; phone=''; subject=''; message=''; website=''; sending=false; formMessage=''; formError='';
  string(key:string):string { const value=this.block.props[key]; return typeof value==='string'?value:''; }
  formatProductPrice(value:unknown):string { const amount=Number(value); return Number.isFinite(amount)?amount.toLocaleString('fa-IR'):'—'; }
  productCardHref(product:Record<string,unknown>):string { return '/products/' + encodeURIComponent(String(product['slug'] ?? '')); }
  productCardImage(product:Record<string,unknown>):string|null { const value=product['imageUrl']; return typeof value === 'string' && value ? value : null; }
  productCardAlt(product:Record<string,unknown>):string { return String(product['imageAlt'] || product['name'] || 'تصویر محصول'); }
  productCardInStock(product:Record<string,unknown>):boolean { return product['inStock'] === true; }
  productHasPriceRange(product:Record<string,unknown>):boolean { const min=Number(product['minPrice']); const max=Number(product['maxPrice']); return Number.isFinite(min) && Number.isFinite(max) && max > min; }
  number(key:string,fallback:number):number { const value=Number(this.block.props[key]); return Number.isFinite(value)?value:fallback; }
  bool(key:string,fallback:boolean):boolean { const value=this.block.props[key]; return typeof value==='boolean'?value:fallback; }
  object(key:string):Record<string,unknown>|null { const value=this.block.props[key]; return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null; }
  image(key:string):Record<string,unknown>|null { return this.object(key); }
  objectArray(key:string):Array<Record<string,unknown>> { const value=this.block.props[key]; return Array.isArray(value)?value.filter(item=>item&&typeof item==='object') as Array<Record<string,unknown>>:[]; }
  stringArray(key:string):string[] { const value=this.block.props[key]; return Array.isArray(value)?value.filter(item=>typeof item==='string') as string[]:[]; }
  blocksFrom(column:Record<string,unknown>):PageBlock[] { return Array.isArray(column['blocks'])?column['blocks'] as PageBlock[]:[]; }
  safeHref(value:unknown):string { const url=String(value??''); return url.startsWith('https://')||url.startsWith('/')?url:'#'; }
  paletteClass(value:string):string { const map:Record<string,string>={primary:'bg-indigo-600 text-white',secondary:'bg-slate-100 text-slate-900',accent:'bg-amber-100 text-amber-950',surface:'bg-white text-slate-900 border border-slate-200',muted:'bg-slate-100 text-slate-700',dark:'bg-slate-900 text-white',none:'bg-slate-50 text-slate-900'}; return map[value]??map['none']; }
  columnsCount(): number { return this.objectArray('columns').length || 2; }
  asBlock(value: Record<string, unknown>): PageBlock { return value as unknown as PageBlock; }
  columnSpan(column: Record<string, unknown>, device: 'desktop'|'tablet'|'mobile'): number {
    const stackOn = this.string('stackOn') || 'mobile';
    if ((device === 'mobile' && stackOn !== 'none') || (device === 'tablet' && stackOn === 'tablet')) return 12;
    const key = device === 'desktop' ? 'span' : device === 'tablet' ? 'tabletSpan' : 'mobileSpan';
    const value = Number(column[key]);
    return Number.isInteger(value) && value >= 1 && value <= 12 ? value : Math.max(1, Math.floor(12 / this.columnsCount()));
  }
  stackBreakpoint(value: string): string { return value === 'none' ? 'never' : value === 'tablet' ? 'tablet' : 'mobile'; }
  tokenValue(group: string, token: string): string {
    const values: Record<string, Record<string,string>> = {
      spacing: { none:'0', xs:'.25rem', sm:'.5rem', md:'1rem', lg:'1.5rem', xl:'2rem' },
      contentWidth: { narrow:'42rem', normal:'64rem', wide:'80rem', full:'100%' },
      radius: { none:'0', sm:'.25rem', md:'.5rem', lg:'.75rem', full:'9999px' },
      shadow: { none:'none', sm:'0 1px 2px var(--color-shadow)', md:'0 4px 12px var(--color-shadow)', lg:'0 12px 28px var(--color-shadow)' },
    };
    return values[group]?.[token] ?? '';
  }
  columnStyleColor(value: unknown, key: 'background'|'textColor'): string {
    if (!value || typeof value !== 'object') return '';
    const token = (value as Record<string,unknown>)[key];
    return typeof token === 'string' ? this.paletteColor(token) : '';
  }
  columnStyleRadius(value: unknown): string {
    if (!value || typeof value !== 'object') return '';
    const token = (value as Record<string,unknown>)['radius'];
    return typeof token === 'string' ? this.tokenValue('radius',token) : '';
  }
  private paletteColor(token: string): string {
    const colors: Record<string,string> = { primary:'var(--color-primary)', secondary:'var(--color-secondary)', accent:'var(--color-accent)', surface:'var(--color-surface)', muted:'var(--color-surface-alt)', dark:'var(--color-footer-background)', none:'transparent' };
    return colors[token] ?? 'transparent';
  }
  safeSize(value: unknown): string { if (typeof value !== 'string' && typeof value !== 'number') return ''; const raw = String(value).trim(); if (/^(auto|0|\d+(?:px|rem|%|vh))$/.test(raw)) return raw; return this.tokenValue('spacing', raw) || this.tokenValue('contentWidth', raw); }
  flexDirection(value: string): string { const map: Record<string,string> = { row:'row', column:'column', rowReverse:'row-reverse', columnReverse:'column-reverse', 'row-reverse':'row-reverse', 'column-reverse':'column-reverse' }; return map[value] ?? 'column'; }
  responsiveDirectionsForChildren(): Record<string,string> { const props = this.block?.props ?? {}; const responsive = this.block?.responsive as Record<string,{layout?:Record<string,unknown>}|null|undefined> | undefined; const base = String(props['direction'] ?? 'column'); return { mobile: this.flexDirection(String(responsive?.['mobile']?.layout?.['direction'] ?? base)), tablet: this.flexDirection(String(responsive?.['tablet']?.layout?.['direction'] ?? base)), desktop: this.flexDirection(String(responsive?.['desktop']?.layout?.['direction'] ?? base)) }; }
  flexWrap(value: string): string { return value === 'wrapReverse' ? 'wrap-reverse' : value === 'nowrap' ? 'nowrap' : 'wrap'; }
  flexAlignment(value: string): string { const map: Record<string,string> = { start:'flex-start', end:'flex-end', spaceBetween:'space-between', spaceAround:'space-around', spaceEvenly:'space-evenly', center:'center', stretch:'stretch', baseline:'baseline', auto:'auto' }; return map[value] ?? value; }
  containerResponsiveStyle(): string { const css: string[] = []; const props = this.block?.props ?? {}; const base: Record<string,string> = { direction: this.flexDirection(String(props['direction'] ?? 'column')), wrap: String(props['wrap'] ?? 'wrap'), justify: String(props['justifyContent'] ?? 'flex-start'), align: String(props['alignItems'] ?? 'stretch'), content: String(props['alignContent'] ?? 'stretch'), gap: this.safeSize(props['gap']) || '1rem', 'row-gap': this.safeSize(props['rowGap']) || this.safeSize(props['gap']) || '1rem', 'column-gap': this.safeSize(props['columnGap']) || this.safeSize(props['gap']) || '1rem' }; const responsive = this.block?.responsive as Record<string,{layout?:Record<string,unknown>}|null|undefined> | undefined; for (const device of ['mobile','tablet','desktop']) { const layout = responsive?.[device]?.layout ?? {}; const values: Record<string,string> = { direction: this.flexDirection(String(layout['direction'] ?? base['direction'])), wrap: this.flexWrap(String(layout['wrap'] ?? base['wrap'])), justify: this.flexAlignment(String(layout['justifyContent'] ?? base['justify'])), align: this.flexAlignment(String(layout['alignItems'] ?? base['align'])), content: this.flexAlignment(String(layout['alignContent'] ?? base['content'])), gap: this.safeSize(layout['gap']) || base['gap'], 'row-gap': this.safeSize(layout['rowGap']) || base['row-gap'], 'column-gap': this.safeSize(layout['columnGap']) || base['column-gap'] }; for (const [key,value] of Object.entries(values)) css.push(`--${device}-${key}:${value}`); } return css.join(';'); }
  blockStyleClasses(): string {
    const responsive = this.block?.responsive;
    const hidden = ['mobile','tablet','desktop'].filter(device => (responsive as Record<string, { hidden?: boolean } | null | undefined>)?.[device]?.hidden).map(device => 'page-block-hidden-' + device);
    return ['page-block-responsive', ...hidden].join(' ');
  }
  blockStyleInline(): string {
    const style = this.block?.style;
    if (!style) return '';
    const css: string[] = [];
    const spacing = (box: unknown, prefix: string) => {
      if (!box || typeof box !== 'object') return;
      const value = box as Record<string,unknown>;
      const map: Record<string,string> = { top:'block-start', bottom:'block-end', start:'inline-start', end:'inline-end' };
      for (const [key, prop] of Object.entries(map)) if (typeof value[key] === 'string') css.push(`${prefix}-${prop}:${this.tokenValue('spacing',String(value[key]))}`);
    };
    if (style.background) css.push(`background-color:${this.paletteColor(style.background)}`);
    if (style.textColor) css.push(`color:${this.paletteColor(style.textColor)}`);
    if (style.textAlign) css.push(`text-align:${style.textAlign === 'start' ? 'start' : style.textAlign === 'end' ? 'end' : 'center'}`);
    if (style.radius) css.push(`border-radius:${this.tokenValue('radius',style.radius)}`);
    if (style.shadow) css.push(`box-shadow:${this.tokenValue('shadow',style.shadow)}`);
    if (style.borderWidth && style.borderWidth !== 'none') {
      const widths: Record<string,string> = { thin:'1px', medium:'2px', thick:'4px' };
      css.push(`border:${widths[style.borderWidth] ?? '1px'} ${style.borderStyle ?? 'solid'} ${this.paletteColor(style.borderColor ?? 'secondary')}`);
    }
    if (style.maxWidth) css.push(`max-width:${this.safeSize(style.maxWidth)}`);
    if (style.backgroundImage && typeof style.backgroundImage.url === 'string') {
      const overlay = style.backgroundOverlay === 'dark' ? 'var(--color-overlay)' : style.backgroundOverlay === 'light' ? 'color-mix(in srgb, var(--color-background) 45%, transparent)' : 'transparent';
      css.push(`background-image:linear-gradient(${overlay},${overlay}),url("${style.backgroundImage.url}")`, 'background-size:cover', 'background-position:center');
    }
    spacing(style.padding,'padding'); spacing(style.margin,'margin');
    const responsive = this.block?.responsive as Record<string, {style?:Record<string,unknown>}|null|undefined> | undefined;
    for (const device of ['mobile','tablet','desktop']) {
      const override = responsive?.[device]?.style;
      if (!override) continue;
      if (typeof override['textAlign'] === 'string') css.push(`--${device}-align:${override['textAlign']}`);
      if (typeof override['background'] === 'string') css.push(`--${device}-background:${this.paletteColor(String(override['background']))}`);
    }
    return css.join(';');
  }
  videoEmbedUrl(): SafeResourceUrl | null {
    const url = this.string('embedUrl');
    const allowed = this.string('provider') === 'youtube'
      ? /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/.test(url)
      : this.string('provider') === 'aparat'
        ? /^https:\/\/www\.aparat\.com\/video\/video\/embed\/videohash\/[A-Za-z0-9]{3,20}\/vt\/frame$/.test(url)
        : false;
    return allowed ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  }
  mapEmbedUrl(): SafeResourceUrl | null {
    const url = this.string('embedUrl');
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'www.openstreetmap.org' || parsed.pathname !== '/export/embed.html') return null;
      return this.sanitizer.bypassSecurityTrustResourceUrl(url);
    } catch {
      return null;
    }
  }
  featureIcon(value: unknown): string {
    const icons: Record<string, string> = { truck: '🚚', shield: '🛡', star: '★', heart: '♥', clock: '◷', phone: '☎', mail: '✉', 'map-pin': '⌖', gift: '🎁', 'credit-card': '▤', headset: '🎧', check: '✓', award: '🏅', users: '👥', percent: '%', refresh: '↻', lock: '🔒', 'thumbs-up': '👍', globe: '◎', tag: '◇', zap: '⚡', leaf: '🍃', wallet: '▣' };
    return typeof value === 'string' ? icons[value] ?? '✦' : '✦';
  }
  inputValue(event:Event):string { return (event.target as HTMLInputElement|HTMLTextAreaElement).value; }
  submitContact(event:Event):void {
    event.preventDefault(); if(this.sending)return;
    this.sending=true;this.formError='';this.formMessage='';
    this.http.post('/api/contact-messages',{name:this.name,phoneNumber:this.phone||null,email:this.email||null,subject:this.subject||null,message:this.message,website:this.website||null}).subscribe({
      next:()=>{this.sending=false;this.formMessage=this.string('successMessage')||'پیام شما ثبت شد.';this.name='';this.email='';this.phone='';this.subject='';this.message='';this.website='';},
      error:error=>{this.sending=false;this.formError=error instanceof HttpErrorResponse?(error.error?.detail??'ارسال پیام انجام نشد. لطفاً دوباره تلاش کنید.'):'ارسال پیام انجام نشد.';},
    });
  }
}
