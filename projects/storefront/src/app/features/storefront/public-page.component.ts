import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, Input, OnChanges, OnInit, SimpleChanges, forwardRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { PageBlock, PublicPage } from '../../../../../admin/src/app/core/pages/pages.models';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreCategory, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';

@Component({
  selector: 'app-public-page',
  imports: [forwardRef(() => PublicPageBlockComponent), RouterLink],
  template: `
    <section class="mx-auto w-full min-w-0 max-w-6xl overflow-x-clip" dir="rtl">
      @if (loading()) { <div class="py-24 text-center text-sm text-slate-500">در حال دریافت صفحه...</div> }
      @else if (error()) { <div class="py-24 text-center"><h1 class="text-2xl font-bold text-slate-800">صفحه پیدا نشد</h1><p class="mt-3 text-sm text-slate-500">{{ error() }}</p><a routerLink="/" class="mt-6 inline-flex rounded-lg bg-indigo-600 px-5 py-3 text-sm font-bold text-white">بازگشت به خانه</a></div> }
      @else if (page(); as current) {
        <header class="mb-8"><h1 class="text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{{ current.title }}</h1></header>
        <div class="space-y-8">@for (block of current.content.blocks; track block.id) { <app-public-page-block [block]="block" /> }</div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; max-width: 100%; overflow-x: clip; }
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
  imports: [RouterLink],
  template: `
    @switch (block.type) {
      @case ('hero') {
        <section class="relative overflow-hidden rounded-2xl bg-slate-900 px-6 py-14 text-white sm:px-12 sm:py-20" [class.text-right]="string('align') === 'start'" [class.text-left]="string('align') === 'end'" [class.text-center]="string('align') === 'center'">
          @if (image('image')?.['url']; as url) { <img [src]="url" [alt]="image('image')?.['alt'] || ''" class="absolute inset-0 size-full object-cover opacity-35"> }
          <div class="relative mx-auto max-w-3xl"><h2 class="text-3xl font-extrabold leading-tight sm:text-5xl">{{ string('title') }}</h2>@if (string('subtitle')) { <p class="mt-5 text-base leading-8 text-white/85 sm:text-lg">{{ string('subtitle') }}</p> }@if (object('button'); as button) { @if (button['label'] && button['url']) { <a [href]="safeHref(button['url'])" class="mt-7 inline-flex rounded-lg bg-white px-6 py-3 text-sm font-bold text-slate-900">{{ button['label'] }}</a> } }</div>
        </section>
      }
      @case ('richText') { <section class="prose prose-slate max-w-none text-slate-700" [innerHTML]="string('html')"></section> }
      @case ('image') { @if (image('image'); as img) { <figure class="mx-auto max-w-5xl"><a [href]="safeHref(string('linkUrl'))" [class.pointer-events-none]="!string('linkUrl')"><img [src]="img['url']" [alt]="img['alt'] || ''" loading="lazy" class="max-h-[42rem] w-full rounded-xl object-contain"></a>@if (string('caption')) { <figcaption class="mt-3 text-center text-sm text-slate-500">{{ string('caption') }}</figcaption> }</figure> } }
      @case ('imageText') { <section class="grid items-center gap-6 md:grid-cols-2" [class.md:direction-rtl]="string('imageSide') === 'start'">@if (image('image'); as img) { <img [src]="img['url']" [alt]="img['alt'] || ''" [style.order]="string('imageSide') === 'end' ? 2 : 1" loading="lazy" class="max-h-[30rem] w-full rounded-xl object-cover"> }<div [style.order]="string('imageSide') === 'end' ? 1 : 2" class="prose prose-slate max-w-none" [innerHTML]="string('html')"></div></section> }
      @case ('cta') { <section class="rounded-xl px-6 py-10 text-center sm:px-10" [class]="paletteClass(string('background'))"><h2 class="text-2xl font-bold">{{ string('title') }}</h2>@if (string('text')) { <p class="mx-auto mt-3 max-w-2xl text-sm leading-7">{{ string('text') }}</p> }@if (object('button'); as button) { <a [href]="safeHref(button['url'])" class="mt-6 inline-flex rounded-lg bg-white px-5 py-3 text-sm font-bold text-slate-900">{{ button['label'] }}</a> }</section> }
      @case ('contactInfo') { <section class="rounded-xl border border-slate-200 bg-white p-6"><h2 class="text-xl font-bold text-slate-900">{{ string('title') }}</h2><div class="mt-4 grid gap-3 text-sm leading-7 text-slate-600">@if (string('address')) { <p>{{ string('address') }}</p> }@if (string('email')) { <a [href]="'mailto:' + string('email')" dir="ltr" class="w-fit">{{ string('email') }}</a> }@for (phone of stringArray('phones'); track phone) { <a [href]="'tel:' + phone" dir="ltr" class="w-fit">{{ phone }}</a> }@if (string('workingHours')) { <p>{{ string('workingHours') }}</p> }</div></section> }
      @case ('contactForm') {@if (preview) { <section class="mx-auto max-w-2xl rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6"><h2 class="font-bold text-slate-800">{{ string('title') || 'فرم تماس' }}</h2><p class="mt-2 text-sm text-slate-500">فرم در پیش‌نمایش غیرفعال است و پیام واقعی ارسال نمی‌شود.</p></section> } @else { <section class="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8"><h2 class="text-xl font-bold text-slate-900">{{ string('title') || 'ارسال پیام' }}</h2>@if (string('description')) { <p class="mt-2 text-sm leading-7 text-slate-500">{{ string('description') }}</p> }<form (submit)="submitContact($event)" class="mt-5 grid gap-4"><label class="text-xs font-semibold text-slate-600">نام و نام خانوادگی<input [value]="name" (input)="name=inputValue($event)" required minlength="2" maxlength="100" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label><label class="text-xs font-semibold text-slate-600">ایمیل<input type="email" [value]="email" (input)="email=inputValue($event)" maxlength="150" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label>@if (bool('showPhone',true)) { <label class="text-xs font-semibold text-slate-600">شماره تماس<input [value]="phone" (input)="phone=inputValue($event)" maxlength="20" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label> }@if (bool('showSubject',true)) { <label class="text-xs font-semibold text-slate-600">موضوع<input [value]="subject" (input)="subject=inputValue($event)" maxlength="150" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"></label> }<label class="text-xs font-semibold text-slate-600">متن پیام<textarea [value]="message" (input)="message=inputValue($event)" required minlength="10" maxlength="2000" rows="5" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm"></textarea></label><input [value]="website" (input)="website=inputValue($event)" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[10000px] h-px w-px"><button type="submit" [disabled]="sending" class="h-11 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">{{ sending ? 'در حال ارسال...' : string('submitLabel') || 'ارسال پیام' }}</button>@if (formMessage) { <p role="status" class="text-sm text-emerald-700">{{ formMessage }}</p> }@if (formError) { <p role="alert" class="text-sm text-rose-700">{{ formError }}</p> }</form></section> } }
      @case ('faq') { <section><h2 class="mb-4 text-xl font-bold text-slate-900">{{ string('title') }}</h2><div class="divide-y divide-slate-200 border-y border-slate-200">@for (item of objectArray('items'); track $index) { <details class="py-4"><summary class="cursor-pointer font-semibold text-slate-800">{{ item['question'] }}</summary><p class="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{{ item['answer'] }}</p></details> }</div></section> }
      @case ('columns') { <section class="page-columns-grid" [style.--page-columns]="columnsCount()">@for (column of objectArray('columns'); track $index) { <div class="min-w-0 space-y-6">@for (child of blocksFrom(column); track child.id) { <app-public-page-block [block]="child" [preview]="preview" /> }</div> }</section> }
      @case ('gallery') { <section class="page-gallery-grid" [style.--page-columns]="number('columns',3)">@for (img of objectArray('images'); track $index) { <img [src]="img['url']" [alt]="img['alt'] || ''" loading="lazy" class="aspect-square size-full rounded-lg object-cover"> }</section> }
      @case ('features') { <section><h2 class="mb-5 text-xl font-bold text-slate-900">{{ string('title') }}</h2><div class="page-feature-grid" [style.--page-columns]="number('columns',3)">@for (item of objectArray('items'); track $index) { <article class="rounded-lg border border-slate-200 p-5"><div class="flex items-center gap-3"><span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-lg text-indigo-700" aria-hidden="true">{{ featureIcon(item['icon']) }}</span><h3 class="font-bold text-slate-800">{{ item['title'] }}</h3></div><p class="mt-2 text-sm leading-7 text-slate-600">{{ item['text'] }}</p></article> }</div></section> }
      @case ('map') { <section class="overflow-hidden rounded-xl border border-slate-200"><h2 class="px-5 py-4 font-bold text-slate-900">{{ string('title') || 'موقعیت ما' }}</h2><div class="aspect-video bg-slate-100"><iframe [src]="mapEmbedUrl()" title="نقشه موقعیت فروشگاه" loading="lazy" referrerpolicy="no-referrer" class="size-full border-0"></iframe></div></section> }
      @case ('videoEmbed') { <section><h2 class="mb-3 font-bold text-slate-900">{{ string('title') }}</h2>@if (validVideoId()) { <div class="aspect-video overflow-hidden rounded-xl bg-slate-950"><iframe [src]="videoEmbedUrl()" [title]="string('title') || 'ویدیوی معرفی'" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" class="size-full border-0"></iframe></div> } @else { <p class="rounded-lg border border-dashed border-slate-200 p-5 text-sm text-slate-500">شناسه ویدیو ثبت نشده است.</p> }</section> }
      @case ('productList') { <section><div class="mb-5 flex items-center justify-between gap-3"><h2 class="text-xl font-bold text-slate-900">{{ string('title') || 'محصولات' }}</h2><a routerLink="/products" class="text-sm font-semibold text-indigo-700">همه محصولات</a></div>@if (productsLoading()) { <p class="py-8 text-center text-sm text-slate-500">در حال دریافت محصولات...</p> } @else if (products().length) { <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">@for (product of products(); track product.id) { <a [routerLink]="'/products/' + product.slug" class="overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-indigo-300"><div class="aspect-square bg-slate-50">@if (product.imageMediaId) { <img [src]="storeApi.imageUrl(product.imageMediaId,true)" [alt]="product.imageAlt || product.name" loading="lazy" class="size-full object-contain p-3"> } @else { <div class="flex size-full items-center justify-center text-xs text-slate-400">بدون تصویر</div> }</div><div class="p-3"><h3 class="line-clamp-2 text-sm font-semibold text-slate-800">{{ product.name }}</h3><p class="mt-2 text-sm font-bold text-slate-900">{{ priceLabel(product) }}</p></div></a> }</div> } @else { <p class="rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">محصولی برای نمایش در این بخش پیدا نشد.</p> }</section> }
      @case ('divider') { <hr class="border-t border-slate-200" [class.border-dashed]="string('style') === 'dotted'"> }
      @case ('spacer') { <div [class.h-6]="string('size') === 'small'" [class.h-12]="string('size') === 'medium'" [class.h-20]="string('size') === 'large'"></div> }
    }
  `,
  styles: [`
    :host { display: block; min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
    .prose { min-width: 0; max-width: 100%; overflow-wrap: anywhere; }
    .prose :where(img, video, iframe, svg) { max-width: 100%; height: auto; }
    .prose table { display: block; width: 100%; max-width: 100%; overflow-x: auto; }
    .prose pre { max-width: 100%; overflow-x: auto; }
    .page-columns-grid, .page-feature-grid, .page-gallery-grid { min-width: 0; max-width: 100%; }
    .page-columns-grid, .page-feature-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .page-gallery-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
    @media (min-width: 768px) {
      .page-columns-grid, .page-feature-grid, .page-gallery-grid { grid-template-columns: repeat(var(--page-columns, 3), minmax(0, 1fr)); }
    }
  `],
})
export class PublicPageBlockComponent implements OnChanges {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly storeApi = inject(StoreApiService);
  readonly products = signal<StoreProductListItem[]>([]);
  readonly productsLoading = signal(false);
  @Input({ required: true }) block!: PageBlock;
  @Input() preview = false;
  name=''; email=''; phone=''; subject=''; message=''; website=''; sending=false; formMessage=''; formError='';
  ngOnChanges(changes:SimpleChanges):void { if(changes['block'] && this.block?.type==='productList') this.loadProducts(); }
  private loadProducts():void {
    const mode=String(this.block.props['mode']??'latest');
    const count=Math.max(1,Math.min(24,Number(this.block.props['count'])||8));
    const selectedIds=Array.isArray(this.block.props['productIds'])?(this.block.props['productIds'] as unknown[]).map(Number).filter(Number.isFinite):[];
    this.productsLoading.set(true);
    if (mode === 'featured' && !selectedIds.length) { this.products.set([]); this.productsLoading.set(false); return; }
    if(mode==='category' && Number(this.block.props['categoryId'])>0){
      this.storeApi.getCategories().subscribe({next:categories=>{
        const category=this.flattenCategories(categories).find(item=>item.id===Number(this.block.props['categoryId']));
        if(!category){this.products.set([]);this.productsLoading.set(false);return;}
        this.storeApi.getProducts(1,count,{category:category.slug}).subscribe({next:result=>{this.products.set(result.items);this.productsLoading.set(false);},error:()=>{this.products.set([]);this.productsLoading.set(false);}});
      },error:()=>{this.products.set([]);this.productsLoading.set(false);}});
      return;
    }
    this.storeApi.getProducts(1,mode === 'featured' ? 100 : count).subscribe({
      next:result=>{const items=mode==='featured'&&selectedIds.length?result.items.filter(item=>selectedIds.includes(item.id)):result.items;this.products.set(items.slice(0,count));this.productsLoading.set(false);},
      error:()=>{this.products.set([]);this.productsLoading.set(false);},
    });
  }
  private flattenCategories(items: StoreCategory[]): StoreCategory[] { return items.flatMap(item => [item, ...this.flattenCategories(item.children ?? [])]); }
  priceLabel(product:StoreProductListItem):string { const format=(value:number)=>new Intl.NumberFormat('fa-IR').format(value)+' تومان';return product.minPrice===product.maxPrice?format(product.minPrice):format(product.minPrice)+' تا '+format(product.maxPrice); }

  string(key:string):string { const value=this.block.props[key]; return typeof value==='string'?value:''; }
  number(key:string,fallback:number):number { const value=Number(this.block.props[key]); return Number.isFinite(value)?value:fallback; }
  bool(key:string,fallback:boolean):boolean { const value=this.block.props[key]; return typeof value==='boolean'?value:fallback; }
  object(key:string):Record<string,unknown>|null { const value=this.block.props[key]; return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null; }
  image(key:string):Record<string,unknown>|null { return this.object(key); }
  objectArray(key:string):Array<Record<string,unknown>> { const value=this.block.props[key]; return Array.isArray(value)?value.filter(item=>item&&typeof item==='object') as Array<Record<string,unknown>>:[]; }
  stringArray(key:string):string[] { const value=this.block.props[key]; return Array.isArray(value)?value.filter(item=>typeof item==='string') as string[]:[]; }
  blocksFrom(column:Record<string,unknown>):PageBlock[] { return Array.isArray(column['blocks'])?column['blocks'] as PageBlock[]:[]; }
  safeHref(value:unknown):string { const url=String(value??''); return url.startsWith('https://')||url.startsWith('/')?url:'#'; }
  paletteClass(value:string):string { const map:Record<string,string>={primary:'bg-indigo-600 text-white',secondary:'bg-slate-100 text-slate-900',accent:'bg-amber-100 text-amber-950',surface:'bg-white text-slate-900 border border-slate-200',muted:'bg-slate-100 text-slate-700',dark:'bg-slate-900 text-white',none:'bg-slate-50 text-slate-900'}; return map[value]??map['none']; }
  videoUrl():string { const id=this.string('videoId'); return this.string('provider')==='youtube'?'https://www.youtube.com/watch?v='+encodeURIComponent(id):'https://www.aparat.com/v/'+encodeURIComponent(id); }
  validVideoId(): boolean {
    const id = this.string('videoId').trim();
    return this.string('provider') === 'youtube' ? /^[A-Za-z0-9_-]{11}$/.test(id)
      : this.string('provider') === 'aparat' ? /^[A-Za-z0-9]{3,20}$/.test(id) : false;
  }
  columnsCount(): number { return Math.max(2, Math.min(4, this.objectArray('columns').length || 2)); }
  videoEmbedUrl(): SafeResourceUrl {
    const id = this.validVideoId() ? encodeURIComponent(this.string('videoId').trim()) : '';
    const backendUrl = this.string('embedUrl');
    const allowedBackendUrl = this.string('provider') === 'youtube'
      ? /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/.test(backendUrl)
      : /^https:\/\/www\.aparat\.com\/video\/video\/embed\/videohash\/[A-Za-z0-9]{3,20}\/vt\/frame$/.test(backendUrl);
    const url = allowedBackendUrl ? backendUrl : this.string('provider') === 'youtube'
      ? 'https://www.youtube-nocookie.com/embed/' + id
      : 'https://www.aparat.com/video/video/embed/videohash/' + id + '/vt/frame';
    // Trust only the backend's allowlisted embed host or a URL assembled from validated IDs.
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }
  mapEmbedUrl(): SafeResourceUrl {
    const backendUrl = this.string('embedUrl');
    let url = '';
    try {
      const parsed = new URL(backendUrl);
      if (parsed.protocol === 'https:' && parsed.hostname === 'www.openstreetmap.org' && parsed.pathname === '/export/embed.html') url = backendUrl;
    } catch { /* Admin preview has no backend-computed URL yet. */ }
    if (!url) {
      const lat = Math.max(-85, Math.min(85, this.number('lat', 35.6892)));
      const lng = Math.max(-180, Math.min(180, this.number('lng', 51.389)));
      const zoom = Math.max(1, Math.min(19, this.number('zoom', 14)));
      const span = 360 / Math.pow(2, zoom);
      const bbox = [Math.max(-180, lng - span), Math.max(-85, lat - span / 2), Math.min(180, lng + span), Math.min(85, lat + span / 2)].map(value => value.toFixed(6)).join(',');
      url = 'https://www.openstreetmap.org/export/embed.html?bbox=' + encodeURIComponent(bbox) + '&layer=mapnik&marker=' + lat.toFixed(6) + '%2C' + lng.toFixed(6);
    }
    // Trust only the fixed OpenStreetMap embed endpoint after validating the returned origin and path.
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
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
