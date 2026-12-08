import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { ProductApiService, ProductFileItem } from '../../core/products/product-api.service';
import { ProductDetails, ProductImage } from '../../core/products/product.models';
import { SeoApiService } from '../../core/seo/seo-api.service';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, MediaCenterComponent],
  template: `
    <section class="mx-auto max-w-5xl">
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <a routerLink="/admin/products" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700">← بازگشت به محصولات</a>
          <p class="mt-5 text-sm font-semibold text-indigo-600">جزئیات محصول</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ product()?.name ?? 'محصول' }}</h1>
          <p class="mt-2 text-sm text-slate-500">اطلاعات ثبت‌شده و وضعیت فعلی محصول</p>
        </div>
        @if (product(); as item) {
          <a [routerLink]="['/admin/products', item.id, 'edit']" class="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">ویرایش محصول</a>
        }
      </div>
      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت اطلاعات محصول...</div>
      } @else if (errorMessage()) {
        <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
      } @else if (product(); as item) {
        <div class="grid gap-5 lg:grid-cols-3">
          <section class="space-y-5 lg:col-span-2">
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">{{ item.name }}</h2>
                  <p class="mt-2 text-xs text-slate-400" dir="ltr">{{ item.slug }}</p>
                </div>
                <span [class]="item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</span>
              </div>
              <div class="mt-6 border-t border-slate-100 pt-5">
                <h3 class="text-sm font-bold text-slate-700">توضیحات</h3>
                <p class="mt-2 whitespace-pre-wrap text-sm leading-8 text-slate-600">{{ item.description || 'برای این محصول توضیحی ثبت نشده است.' }}</p>
              </div>
            </article>
            @if (item.type === 'Downloadable') { <article class="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">فایل‌های قابل دانلود</h2><p class="mt-1 text-xs text-slate-500">حداکثر ۲۰ فایل؛ فایل را بارگذاری یا لینک خارجی ثبت کنید.</p></div><span class="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">{{ productFiles().length }} / ۲۰</span></div>@if (fileError()) { <p role="alert" class="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{{ fileError() }}</p> }@if (fileMessage()) { <p class="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{{ fileMessage() }}</p> }@if (filesLoading()) { <p class="mt-4 text-sm text-slate-500">در حال دریافت فایل‌ها...</p> }<div class="mt-4 space-y-2">@for (file of productFiles(); track file.id) { <div class="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-3"><span class="flex size-10 items-center justify-center rounded-lg bg-violet-50 text-violet-700">↓</span><div class="min-w-0 flex-1"><p class="text-sm font-semibold text-slate-800">{{ file.title }}</p><p class="mt-1 break-all text-[11px] text-slate-400">{{ file.fileName || file.externalUrl || 'فایل ذخیره‌شده' }} · {{ file.size ? formatBytes(file.size) : 'لینک خارجی' }}</p></div><button type="button" (click)="deleteProductFile(file)" [disabled]="filesBusy()" class="text-xs font-semibold text-rose-600 disabled:opacity-40">{{ deletingFileId() === file.id ? 'تأیید حذف' : 'حذف' }}</button>@if (deletingFileId() === file.id) { <button type="button" (click)="deletingFileId.set(null)" class="text-xs text-slate-500">لغو</button> }</div> }@if (!productFiles().length && !filesLoading()) { <p class="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">هنوز فایلی ثبت نشده است. برای فعال‌سازی محصول دانلودی باید فایل قابل دانلود اضافه کنید.</p> }</div><div class="mt-5 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2"><div class="space-y-3"><h3 class="text-sm font-bold text-slate-800">بارگذاری فایل</h3><label class="block text-xs font-semibold text-slate-600">عنوان فایل<input [value]="uploadTitle()" (input)="uploadTitle.set($any($event.target).value)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"></label><input #downloadFileInput type="file" (change)="selectedUploadFile.set($any($event.target).files?.[0] ?? null)" class="block w-full text-xs"><button type="button" (click)="uploadProductFile(downloadFileInput)" [disabled]="filesBusy() || !selectedUploadFile() || !uploadTitle().trim() || productFiles().length >= 20" class="rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ filesBusy() ? 'در حال بارگذاری...' : 'بارگذاری فایل' }}</button><p class="text-[10px] leading-5 text-slate-400">حجم و پسوندهای مجاز توسط تنظیمات سرور کنترل می‌شوند.</p></div><div class="space-y-3"><h3 class="text-sm font-bold text-slate-800">ثبت لینک خارجی</h3><label class="block text-xs font-semibold text-slate-600">عنوان لینک<input [value]="linkTitle()" (input)="linkTitle.set($any($event.target).value)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal"></label><label class="block text-xs font-semibold text-slate-600">نشانی HTTP/HTTPS<input [value]="linkUrl()" (input)="linkUrl.set($any($event.target).value)" maxlength="2000" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-left font-normal"></label><button type="button" (click)="addExternalFileLink()" [disabled]="filesBusy() || !linkTitle().trim() || !linkUrl().trim() || productFiles().length >= 20" class="rounded-lg border border-violet-200 px-4 py-2.5 text-xs font-bold text-violet-700 disabled:opacity-40">ثبت لینک</button></div></div></article> }
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 class="font-bold text-slate-900">دسته‌بندی‌ها</h2>
              @if (item.categories.length) {
                <div class="mt-4 flex flex-wrap gap-2">
                  @for (category of item.categories; track category.id) {
                    <span class="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">{{ category.name }}</span>
                  }
                </div>
              } @else {
                <p class="mt-3 text-sm text-slate-500">دسته‌بندی ثبت نشده است.</p>
              }
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">گالری تصاویر محصول</h2><p class="mt-1 text-xs text-slate-500">حداکثر ۱۰ تصویر؛ یک تصویر به‌عنوان تصویر اصلی نمایش داده می‌شود.</p></div>
                <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{{ productImages().length }} از ۱۰</span>
              </div>
              @if (imageError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ imageError() }}</p> }
              @if (imagesLoading()) { <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">@for (n of [1,2,3]; track n) { <div class="aspect-square animate-pulse rounded-xl bg-slate-100"></div> }</div> }
              @else if (productImages().length) {
                <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  @for (image of productImages(); track image.id) {
                    <article class="overflow-hidden rounded-xl border border-slate-200">
                      <img [src]="mediaUrl(image.mediaId)" [alt]="image.altText || item.name" class="aspect-square w-full bg-slate-50 object-contain">
                      <div class="space-y-2 p-3">
                        @if (image.isMain) { <span class="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">تصویر اصلی</span> }
                        @else { <button type="button" (click)="setMainImage(image)" [disabled]="imagesBusy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-50">انتخاب به‌عنوان تصویر اصلی</button> }
                        @if (editingAltImageId() === image.id) {
                          <label class="block text-[11px] font-semibold text-slate-600">متن جایگزین تصویر (Alt)
                            <input [value]="altTextDraft()" (input)="altTextDraft.set($any($event.target).value)" maxlength="200" [disabled]="imagesBusy()" class="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs">
                          </label>
                          <div class="flex gap-2"><button type="button" (click)="saveImageAlt(image)" [disabled]="imagesBusy()" class="rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-bold text-white">ذخیره Alt</button><button type="button" (click)="editingAltImageId.set(null)" [disabled]="imagesBusy()" class="rounded-lg border border-slate-200 px-3 py-2 text-[11px]">انصراف</button></div>
                        } @else {
                          <p class="line-clamp-2 text-[10px] text-slate-500">{{ image.altText || 'متن جایگزین ثبت نشده است.' }}</p>
                          <button type="button" (click)="editImageAlt(image)" [disabled]="imagesBusy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-50">ویرایش متن جایگزین</button>
                        }
                        <div class="flex items-center justify-between gap-2"><span class="text-[10px] text-slate-400">ترتیب {{ image.displayOrder }}</span><button type="button" (click)="deleteImage(image)" [disabled]="imagesBusy()" class="text-xs font-semibold text-rose-600 disabled:opacity-50">{{ deletingImageId() === image.id ? 'تأیید حذف؟' : 'حذف' }}</button></div>
                        @if (deletingImageId() === image.id) { <button type="button" (click)="deletingImageId.set(null)" class="text-[10px] text-slate-500">لغو</button> }
                      </div>
                    </article>
                  }
                </div>
              } @else { <div class="mt-5 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">هنوز تصویری برای این محصول ثبت نشده است.</div> }
              @if (!imagesLoading() && !imagesBusy() && productImages().length < 10) {
                <div class="mt-5 border-t border-slate-100 pt-5">
                  <app-media-center label="افزودن تصویر به گالری محصول" [multiple]="true" (selectedIdsChange)="attachImages($event)" />
                </div>
              } @else { <p class="mt-4 text-xs text-slate-400">ظرفیت ۱۰ تصویر تکمیل شده است.</p> }
            </article>
          </section>
          <aside class="space-y-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 class="font-bold text-slate-900">مشخصات</h2>
              <dl class="mt-4 space-y-4 text-sm">
                <div><dt class="text-xs text-slate-400">شناسه</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.id.toLocaleString('fa-IR') }}</dd></div>
                <div><dt class="text-xs text-slate-400">برند</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.brandName || 'بدون برند' }}</dd></div>
                <div><dt class="text-xs text-slate-400">نوع محصول</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.type === 'Downloadable' ? 'دانلودی' : item.type === 'Simple' ? 'ساده' : 'متغیر' }}</dd></div>
                <div><dt class="text-xs text-slate-400">تعداد نوع محصول</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.variantCount.toLocaleString('fa-IR') }}</dd></div>
                <div><dt class="text-xs text-slate-400">تاریخ ایجاد</dt><dd class="mt-1 font-semibold text-slate-700">{{ formatDate(item.createdAt) }}</dd></div>
                <div><dt class="text-xs text-slate-400">آخرین ویرایش</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.updatedAt ? formatDate(item.updatedAt) : '—' }}</dd></div>
              </dl>
            </article>
            <article class="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <h3 class="text-sm font-bold text-indigo-900">{{ item.type === 'Variable' ? 'تنوع‌های محصول' : 'قیمت و موجودی' }}</h3>
              <p class="mt-2 text-xs leading-7 text-indigo-800">{{ item.type === 'Variable' ? 'SKU، قیمت، موجودی، ویژگی‌ها و تصاویر هر تنوع را مدیریت کنید.' : 'قیمت فروش، قیمت تمام‌شده و اطلاعات نوع اصلی این محصول را مدیریت کنید.' }}</p>
              <a [routerLink]="['/admin/products', item.id, 'variants']" class="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700">{{ item.type === 'Variable' ? 'مدیریت تنوع‌ها' : 'مدیریت قیمت و موجودی' }}</a>
            </article>
          </aside>
        </div>
      }
    </section>
  `,
})
export class ProductDetailPage {
  private readonly api = inject(ProductApiService);
  private readonly seoApi = inject(SeoApiService);
  private readonly route = inject(ActivatedRoute);
  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly productImages = signal<ProductImage[]>([]);
  protected readonly imagesLoading = signal(false);
  protected readonly imagesBusy = signal(false);
  protected readonly imageError = signal('');
  protected readonly deletingImageId = signal<number | null>(null);
  protected readonly editingAltImageId = signal<number | null>(null);
  protected readonly altTextDraft = signal('');
  protected readonly productFiles = signal<ProductFileItem[]>([]);
  protected readonly filesLoading = signal(false);
  protected readonly filesBusy = signal(false);
  protected readonly fileError = signal('');
  protected readonly fileMessage = signal('');
  protected readonly deletingFileId = signal<number | null>(null);
  protected readonly uploadTitle = signal('');
  protected readonly selectedUploadFile = signal<File | null>(null);
  protected readonly linkTitle = signal('');
  protected readonly linkUrl = signal('');

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('شناسه محصول معتبر نیست.');
      return;
    }
    this.api.getById(id).subscribe({
      next: (item) => { this.product.set(item); this.isLoading.set(false); this.loadImages(item.id); if (item.type === 'Downloadable') this.loadProductFiles(item.id); },
      error: (error: unknown) => {
        this.isLoading.set(false);
        if (error instanceof HttpErrorResponse && error.status === 403) {
          this.errorMessage.set('حساب شما مجوز مشاهده جزئیات محصول را ندارد.');
        } else if (error instanceof HttpErrorResponse && error.status === 404) {
          this.errorMessage.set('محصول مورد نظر پیدا نشد.');
        } else {
          this.errorMessage.set('دریافت اطلاعات محصول انجام نشد. دوباره تلاش کنید.');
        }
      },
    });
  }

  private loadProductFiles(productId: number): void { this.filesLoading.set(true); this.api.getFiles(productId).subscribe({ next: files => { this.productFiles.set(files); this.filesLoading.set(false); }, error: error => { this.filesLoading.set(false); this.fileError.set(error instanceof HttpErrorResponse && error.status === 403 ? 'برای مدیریت فایل‌های محصول مجوز Products.Edit لازم است.' : 'دریافت فایل‌های محصول انجام نشد.'); } }); }
  protected uploadProductFile(input: HTMLInputElement): void { const product=this.product(); const file=this.selectedUploadFile(); if(!product || !file || !this.uploadTitle().trim() || this.filesBusy() || this.productFiles().length>=20) return; this.filesBusy.set(true); this.fileError.set(''); this.api.uploadFile(product.id,this.uploadTitle().trim(),file).subscribe({ next: saved=>{this.productFiles.update(items=>[...items,saved]);this.uploadTitle.set('');this.selectedUploadFile.set(null);input.value='';this.filesBusy.set(false);this.fileMessage.set('فایل با موفقیت ثبت شد.');}, error:error=>{this.filesBusy.set(false);this.fileError.set(this.fileErrorMessage(error));} }); }
  protected addExternalFileLink(): void { const product=this.product(); if(!product || this.filesBusy() || this.productFiles().length>=20 || !this.linkTitle().trim() || !this.linkUrl().trim()) return; this.filesBusy.set(true);this.fileError.set('');this.api.addFileLink(product.id,{title:this.linkTitle().trim(),url:this.linkUrl().trim()}).subscribe({next:saved=>{this.productFiles.update(items=>[...items,saved]);this.linkTitle.set('');this.linkUrl.set('');this.filesBusy.set(false);this.fileMessage.set('لینک دانلود ثبت شد.');},error:error=>{this.filesBusy.set(false);this.fileError.set(this.fileErrorMessage(error));}}); }
  protected deleteProductFile(file: ProductFileItem): void { const product=this.product();if(!product || this.filesBusy())return;if(this.deletingFileId()!==file.id){this.deletingFileId.set(file.id);return;}this.filesBusy.set(true);this.api.deleteFile(product.id,file.id).subscribe({next:()=>{this.productFiles.update(items=>items.filter(x=>x.id!==file.id));this.deletingFileId.set(null);this.filesBusy.set(false);this.fileMessage.set('فایل حذف شد؛ وضعیت محصول از سرور تازه‌سازی شد.');this.api.getById(product.id).subscribe({next:p=>this.product.set(p)});},error:error=>{this.filesBusy.set(false);this.deletingFileId.set(null);this.fileError.set(this.fileErrorMessage(error));}}); }
  protected formatBytes(size:number):string { if(size<1024)return `${size} B`;if(size<1024*1024)return `${(size/1024).toFixed(1)} KB`;return `${(size/1024/1024).toFixed(1)} MB`; }
  private fileErrorMessage(error:unknown):string { if(error instanceof HttpErrorResponse){const message=error.error?.detail??error.error?.message;if(typeof message==='string')return message;if(error.status===413)return 'حجم فایل از حد مجاز سرور بیشتر است.';if(error.status===403)return 'مجوز مدیریت فایل‌های محصول را ندارید.';if(error.status===0)return 'ارتباط با سرور برقرار نشد.';}return 'عملیات فایل انجام نشد.'; }

  protected mediaUrl(mediaId: string): string {
    return `/api/Media/${encodeURIComponent(mediaId)}/file?thumbnail=true`;
  }

  private loadImages(productId: number): void {
    this.imagesLoading.set(true);
    this.api.getImages(productId).subscribe({
      next: (images) => { this.productImages.set(images); this.imagesLoading.set(false); },
      error: (error: unknown) => {
        this.imagesLoading.set(false);
        this.imageError.set(error instanceof HttpErrorResponse && error.status === 403
          ? 'مجوز مشاهده تصاویر محصول را ندارید.'
          : 'دریافت تصاویر محصول انجام نشد.');
      },
    });
  }

  protected attachImages(mediaIds: string[]): void {
    const product = this.product();
    if (!product || this.imagesBusy() || !mediaIds.length) return;
    const existing = new Set(this.productImages().map((image) => image.mediaId));
    const available = Math.max(0, 10 - this.productImages().length);
    const ids = mediaIds.filter((id) => !existing.has(id)).slice(0, available);
    if (!ids.length) { this.imageError.set('تصاویر انتخاب‌شده از قبل در گالری هستند یا ظرفیت گالری تکمیل شده است.'); return; }
    if (mediaIds.length > available) this.imageError.set(`فقط ${available} تصویر دیگر قابل افزودن است؛ بقیه انتخاب‌ها نادیده گرفته می‌شوند.`);
    else this.imageError.set('');
    this.imagesBusy.set(true);
    const attachNext = (index: number): void => {
      if (index >= ids.length) { this.loadImages(product.id); this.imagesBusy.set(false); return; }
      this.api.addImage(product.id, { mediaId: ids[index], isMain: this.productImages().length === 0 && index === 0 }).subscribe({
        next: () => attachNext(index + 1),
        error: (error: unknown) => { this.imagesBusy.set(false); this.imageError.set(error instanceof HttpErrorResponse && error.status === 409 ? (error.error?.detail ?? 'این تصویر قبلاً اضافه شده یا ظرفیت گالری تکمیل است.') : 'افزودن تصویر به محصول انجام نشد.'); this.loadImages(product.id); },
      });
    };
    attachNext(0);
  }

  protected editImageAlt(image: ProductImage): void {
    if (this.imagesBusy()) return;
    this.editingAltImageId.set(image.id);
    this.altTextDraft.set(image.altText ?? '');
  }

  protected saveImageAlt(image: ProductImage): void {
    const product = this.product();
    if (!product || this.imagesBusy() || this.editingAltImageId() !== image.id) return;
    this.imagesBusy.set(true);
    this.imageError.set('');
    this.seoApi.updateProductImageAlt(image.id, {
      altText: this.altTextDraft().trim() || null,
      rowVersion: image.rowVersion,
    }).subscribe({
      next: () => {
        this.editingAltImageId.set(null);
        this.imagesBusy.set(false);
        this.loadImages(product.id);
      },
      error: (error: unknown) => {
        this.imagesBusy.set(false);
        this.imageError.set(error instanceof HttpErrorResponse && error.status === 409
          ? (error.error?.detail ?? 'تصویر هم‌زمان تغییر کرده است؛ دوباره اطلاعات را تازه کنید.')
          : 'ذخیره متن جایگزین تصویر انجام نشد.');
      },
    });
  }

  protected setMainImage(image: ProductImage): void {
    const product = this.product();
    if (!product || this.imagesBusy() || image.isMain) return;
    this.imagesBusy.set(true);
    this.api.editImage(product.id, image.id, { isMain: true, rowVersion: image.rowVersion }).subscribe({
      next: () => { this.imagesBusy.set(false); this.loadImages(product.id); },
      error: (error: unknown) => { this.imagesBusy.set(false); this.imageError.set(error instanceof HttpErrorResponse && error.status === 409 ? (error.error?.detail ?? 'تصویر هم‌زمان تغییر کرده است؛ دوباره تلاش کنید.') : 'تغییر تصویر اصلی انجام نشد.'); },
    });
  }

  protected deleteImage(image: ProductImage): void {
    const product = this.product();
    if (!product || this.imagesBusy()) return;
    if (this.deletingImageId() !== image.id) { this.deletingImageId.set(image.id); return; }
    this.imagesBusy.set(true);
    this.api.deleteImage(product.id, image.id).subscribe({
      next: () => { this.deletingImageId.set(null); this.imagesBusy.set(false); this.loadImages(product.id); },
      error: () => { this.deletingImageId.set(null); this.imagesBusy.set(false); this.imageError.set('حذف تصویر انجام نشد.'); },
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }
}
