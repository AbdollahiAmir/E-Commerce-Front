import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { StorefrontCopyState } from './storefront-copy-state';
import { PublicBlogCategory, PublicBlogPostList, PublicBlogTag } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-blog-index-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <section class="blog-page" dir="rtl">
      @if (isStaticEditMode()) {
        <div class="blog-edit-bar"><span>حالت ویرایش درجا · متن‌ها را در محل خود تغییر دهید</span><button type="button" (click)="saveStaticPage()" [disabled]="savingStaticPage()">{{ savingStaticPage() ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</button></div>
      }
      <header class="blog-page-heading">
        <div>
          <p class="blog-page-heading__eyebrow"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.eyebrow', 'مجله فروشگاه') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.title', 'مقالات') }}</span></h1>
          <p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.description', 'راهنماها، نکته‌های کاربردی و تازه‌های دنیای محصولات') }}</span></p>
        </div>
        <span class="blog-page-heading__count">{{ totalCount().toLocaleString('fa-IR') }} مطلب</span>
      </header>
      <section id="blog-articles" class="blog-catalog-layout">
        <aside class="blog-sidebar">
          <div class="blog-filter-panel">
            <input id="blog-filter-toggle" class="blog-filter-panel__toggle" type="checkbox" aria-label="باز و بسته کردن فیلترها">
            <label for="blog-filter-toggle" class="blog-filter-panel__backdrop" aria-label="بستن فیلترها"></label>
            <label for="blog-filter-toggle" class="blog-filter-panel__summary"><app-icon name="sliders-horizontal" size="17" /><span>فیلترها</span><app-icon name="chevron-down" size="15" class="blog-filter-panel__chevron" /></label>
            <div class="blog-filter-panel__content">
              <div class="blog-filter-panel__drawer-heading"><strong>فیلتر مقالات</strong><label for="blog-filter-toggle" class="blog-filter-panel__close"><app-icon name="x" size="19" /> بستن</label></div>
              <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="blog-filters">
                <div class="blog-filters__heading"><div><span class="blog-eyebrow">جست‌وجوی دقیق‌تر</span><h2>فیلتر مقالات</h2></div><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="blog-filters__reset"><app-icon name="rotate-ccw" size="15" /> پاک‌کردن فیلترها</button></div>
                <div class="blog-filters__form">
                  <label class="blog-field blog-field--search"><span>جست‌وجو در مقالات</span><span class="blog-field__search"><app-icon name="search" size="17" /><input formControlName="search" placeholder="عنوان یا متن مطلب..." class="blog-field__control"></span></label>
                  <label class="blog-field"><span>دسته‌بندی</span><select formControlName="category" class="blog-field__control"><option value="">همه دسته‌ها</option>@for (category of categories(); track category.slug) { <option [value]="category.slug">{{ category.name }} ({{ category.postCount }})</option> }</select></label>
                  <label class="blog-field"><span>تگ</span><select formControlName="tag" class="blog-field__control"><option value="">همه تگ‌ها</option>@for (tag of tags(); track tag.slug) { <option [value]="tag.slug">{{ tag.name }}</option> }</select></label>
                  <label class="blog-field"><span>مرتب‌سازی</span><select formControlName="sort" class="blog-field__control"><option value="newest">جدیدترین</option><option value="popular">محبوب‌ترین</option></select></label>
                </div>
                <div class="blog-filters__footer"><span>پس از انتخاب فیلترها، نتایج را به‌روزرسانی کنید.</span><button type="submit" [disabled]="isLoading()"><app-icon name="sliders-horizontal" size="16" /> اعمال فیلترها</button></div>
              </form>
            </div>
          </div>
        </aside>
        <div class="blog-main">
          @if (pageError()) { <div role="alert" class="blog-message blog-message--error">{{ pageError() }}</div> }
      @if (isLoading()) {
        <div class="blog-post-grid" aria-label="در حال بارگذاری مطالب">
          @for (n of skeletons; track n) { <div class="blog-post-skeleton"><div class="blog-post-skeleton__media"></div><div class="blog-post-skeleton__body"><div></div><div></div><div></div></div></div> }
        </div>
      } @else if (posts().length) {
        <div class="blog-post-grid">
          @for (post of posts(); track post.slug) {
            <article class="blog-post-card">
              <a [routerLink]="['/blog', post.slug]" class="blog-post-card__link">
                @if (post.coverMediaId) { <div class="blog-post-card__media"><img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async"></div> }
                @else { <div class="blog-post-card__media blog-post-card__media--empty"><app-icon name="newspaper" size="30" /></div> }
                <div class="blog-post-card__body">
                  @if (post.categoryName) { <span class="blog-post-card__category">{{ post.categoryName }}</span> }
                  <h2>{{ post.title }}</h2><p class="blog-post-card__summary">{{ post.summary || 'برای خواندن این مطلب وارد شوید.' }}</p>
                  <div class="blog-post-card__meta"><span>{{ post.authorName || 'تحریریه' }} · {{ formatDate(post.publishedAt) }}</span><span>{{ post.viewCount.toLocaleString('fa-IR') }} بازدید</span></div>
                  @if (post.tags.length) { <div class="blog-post-card__tags">@for (tag of post.tags; track tag.slug) { <span>{{ tag.name }}</span> }</div> }
                </div>
              </a>
            </article>
          }
        </div>
        <div class="blog-pagination"><span>{{ totalCount().toLocaleString('fa-IR') }} مطلب · صفحه {{ currentPage() }} از {{ totalPages() }}</span><div><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" aria-label="صفحه بعد">←</button></div></div>
      } @else {
        <div class="blog-empty"><app-icon name="newspaper" size="30" /><h2>مطلبی پیدا نشد</h2><p>فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div>
      }
        </div>
      </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .blog-page { width:100%; min-width:0; color:var(--color-text); }
    .blog-edit-bar { position:sticky; top:0; z-index:40; display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1rem; border:1px solid var(--color-primary); background:var(--color-card-background); padding:.8rem 1rem; box-shadow:0 8px 24px color-mix(in srgb,var(--color-shadow) 22%,transparent); font-size:.78rem; }
    .blog-edit-bar button { min-height:2.5rem; background:var(--color-primary); padding:.55rem 1rem; color:var(--color-on-primary); font-size:.75rem; font-weight:750; }
    .blog-edit-bar button:disabled { opacity:.5; }
    .blog-page-heading { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:1.25rem; min-width:0; margin:0 0 1.25rem; padding:1.1rem .25rem 1.25rem; border-bottom:1px solid var(--color-border); }
    .blog-page-heading > div { min-width:0; }
    .blog-page-heading__eyebrow { margin:0 0 .4rem; color:var(--color-primary); font-size:.7rem; font-weight:750; line-height:1.7; }
    .blog-page-heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.4rem,2.5vw,1.8rem); font-weight:850; line-height:1.5; }
    .blog-page-heading > div > p:last-child { max-width:46rem; margin:.5rem 0 0; color:var(--color-text-muted); font-size:.8rem; line-height:1.9; }
    .blog-page-heading__count { padding:.45rem .75rem; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text-muted); font-size:.7rem; white-space:nowrap; }
    .blog-catalog-layout { display:grid; grid-template-columns:minmax(15rem,18rem) minmax(0,1fr); align-items:start; gap:1.25rem; }
    .blog-sidebar,.blog-main { min-width:0; }
    .blog-filter-panel { display:block; min-width:0; }
    .blog-filter-panel__toggle { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .blog-filter-panel__backdrop,.blog-filter-panel__drawer-heading,.blog-filter-panel__summary { display:none; }
    .blog-filter-panel__content { display:grid; grid-template-columns:minmax(0,1fr); gap:1rem; }
    .blog-filters { margin:0; border:1px solid var(--color-border); background:var(--color-card-background); padding:1rem; }
    .blog-filters__heading { display:flex; align-items:flex-start; justify-content:space-between; gap:.6rem; margin-bottom:1rem; }
    .blog-filters__heading h2 { margin:0; color:var(--color-heading); font-size:.95rem; font-weight:850; }
    .blog-eyebrow { color:var(--color-primary); font-size:.62rem; font-weight:800; }
    .blog-filters__reset { display:inline-flex; min-height:2.4rem; align-items:center; gap:.35rem; color:var(--color-text-muted); font-size:.65rem; font-weight:700; }
    .blog-filters__reset:hover { color:var(--color-primary); }
    .blog-filters__reset:disabled { opacity:.45; }
    .blog-filters__form { display:grid; grid-template-columns:minmax(0,1fr); gap:.8rem; align-items:end; }
    .blog-field { display:grid; min-width:0; gap:.45rem; color:var(--color-text-muted); font-size:.68rem; font-weight:750; }
    .blog-field__control { box-sizing:border-box; width:100%; min-width:0; height:2.75rem; border:1px solid var(--color-border); border-radius:2px; background:var(--color-surface); padding:0 .75rem; color:var(--color-text); font:inherit; font-size:.76rem; font-weight:450; outline:none; transition:border-color .2s,box-shadow .2s; }
    .blog-field__control:focus { border-color:var(--color-primary); box-shadow:0 0 0 3px color-mix(in srgb,var(--color-primary) 12%,transparent); }
    .blog-field__search { position:relative; display:block; }
    .blog-field__search app-icon { position:absolute; top:50%; right:.75rem; color:var(--color-text-muted); transform:translateY(-50%); pointer-events:none; }
    .blog-field__search input { padding-right:2.35rem; }
    .blog-filters__footer { display:flex; align-items:stretch; flex-direction:column; gap:.65rem; margin-top:1rem; padding-top:.9rem; border-top:1px solid var(--color-border); }
    .blog-filters__footer>span { color:var(--color-text-muted); font-size:.64rem; line-height:1.8; }
    .blog-filters__footer button { display:inline-flex; min-height:2.75rem; align-items:center; justify-content:center; gap:.45rem; background:var(--color-primary); padding:0 1rem; color:var(--color-on-primary); font-size:.72rem; font-weight:800; transition:opacity .2s,transform .2s; }
    .blog-filters__footer button:hover:not(:disabled) { opacity:.9; transform:translateY(-1px); }
    .blog-filters__footer button:disabled { opacity:.5; }
    .blog-filter-panel__summary:focus-visible,.blog-filter-panel__close:focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
    .blog-button { min-height:2.55rem; padding:.55rem 1rem; font-size:.72rem; font-weight:800; transition:background-color .2s,border-color .2s,color .2s,transform .2s; }
    .blog-button:disabled { cursor:not-allowed; opacity:.5; }
    .blog-button--primary { border:1px solid var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
    .blog-button--primary:hover:not(:disabled) { filter:brightness(.96); transform:translateY(-1px); }
    .blog-button--secondary { border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); }
    .blog-button--secondary:hover:not(:disabled) { border-color:var(--color-primary); color:var(--color-primary); }
    .blog-message { margin-bottom:1rem; border:1px solid var(--color-border); padding:.9rem 1rem; font-size:.78rem; }
    .blog-message--error { border-color:color-mix(in srgb,var(--color-danger) 35%,var(--color-border)); background:color-mix(in srgb,var(--color-danger) 7%,var(--color-card-background)); color:var(--color-danger); }
    .blog-post-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
    .blog-post-card { min-width:0; overflow:hidden; border:1px solid var(--color-card-border); background:var(--color-card-background); transition:border-color .2s,box-shadow .2s,transform .2s; }
    .blog-post-card:hover { border-color:var(--color-primary); box-shadow:0 10px 26px color-mix(in srgb,var(--color-shadow) 25%,transparent); transform:translateY(-3px); }
    .blog-post-card__link { display:flex; height:100%; flex-direction:column; color:inherit; text-decoration:none; outline:none; }
    .blog-post-card__media { display:grid; aspect-ratio:16/9; place-items:center; overflow:hidden; margin:.45rem .45rem 0; background:var(--color-surface); color:var(--color-text-muted); }
    .blog-post-card__media img { width:100%; height:100%; object-fit:cover; transition:transform .35s cubic-bezier(.2,.7,.2,1); }
    .blog-post-card:hover .blog-post-card__media img { transform:scale(1.045); }
    .blog-post-card__body { display:flex; flex:1; flex-direction:column; padding:.9rem; }
    .blog-post-card__category { align-self:flex-start; margin-bottom:.35rem; color:var(--color-primary); font-size:.65rem; font-weight:800; }
    .blog-post-card__body h2 { display:-webkit-box; min-height:3.1rem; overflow:hidden; margin:0; color:var(--color-heading); font-size:.82rem; font-weight:850; line-height:1.9; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
    .blog-post-card:hover .blog-post-card__body h2 { color:var(--color-primary); }
    .blog-post-card__summary { display:-webkit-box; min-height:4.5rem; overflow:hidden; margin:.45rem 0 0; color:var(--color-text-muted); font-size:.72rem; line-height:1.95; -webkit-box-orient:vertical; -webkit-line-clamp:3; }
    .blog-post-card__meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:.35rem; margin-top:auto; padding-top:.7rem; border-top:1px solid var(--color-border); color:var(--color-text-muted); font-size:.6rem; line-height:1.8; }
    .blog-post-card__tags { display:flex; flex-wrap:wrap; gap:.35rem; margin-top:.65rem; }
    .blog-post-card__tags span { border:1px solid var(--color-border); background:var(--color-surface); padding:.2rem .45rem; color:var(--color-text-muted); font-size:.58rem; }
    .blog-post-skeleton { min-width:0; overflow:hidden; border:1px solid var(--color-card-border); background:var(--color-card-background); }
    .blog-post-skeleton__media { aspect-ratio:16/9; background:linear-gradient(110deg,var(--color-surface) 8%,var(--color-surface-alt) 18%,var(--color-surface) 33%); background-size:220% 100%; animation:blog-shimmer 1.35s linear infinite; }
    .blog-post-skeleton__body { display:grid; gap:.75rem; padding:1rem; }
    .blog-post-skeleton__body div { height:.65rem; background:var(--color-surface-alt); }
    .blog-post-skeleton__body div:first-child { width:65%; height:.8rem; }
    .blog-post-skeleton__body div:last-child { width:78%; }
    @keyframes blog-shimmer { to { background-position-x:-220%; } }
    .blog-pagination { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.2rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.7rem .85rem; color:var(--color-text-muted); font-size:.68rem; }
    .blog-pagination > div { display:flex; gap:.4rem; }
    .blog-pagination button { display:grid; width:2.75rem; height:2.75rem; place-items:center; border:1px solid var(--color-border); color:var(--color-text); transition:border-color .2s,background-color .2s,color .2s; }
    .blog-pagination button:hover:not(:disabled) { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
    .blog-pagination button:disabled { cursor:not-allowed; opacity:.35; }
    .blog-empty { display:grid; justify-items:center; gap:.6rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:4rem 1.25rem; text-align:center; color:var(--color-text-muted); }
    .blog-empty h2 { margin:0; color:var(--color-heading); font-size:.95rem; font-weight:850; }
    .blog-empty p { margin:0; font-size:.75rem; line-height:1.9; }
    @media(max-width:1050px) { .blog-post-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    @media(max-width:900px) {
      .blog-catalog-layout { grid-template-columns:minmax(0,1fr); gap:1rem; }
      .blog-sidebar { display:block; }
      .blog-filter-panel { overflow:visible; border:0; background:transparent; box-shadow:none; }
      .blog-filter-panel__summary { display:inline-flex; min-height:2.75rem; align-items:center; justify-content:center; gap:.55rem; padding:.55rem .85rem; border:1px solid var(--color-border); border-radius:.5rem; background:var(--color-card-background); color:var(--color-text); cursor:pointer; font-size:.78rem; font-weight:750; transition:border-color .2s ease,background-color .2s ease,color .2s ease; }
      .blog-filter-panel__summary:hover { border-color:var(--color-primary); color:var(--color-primary); }
      .blog-filter-panel__chevron { display:grid; flex:0 0 auto; color:var(--color-text-muted); transition:transform .2s ease; }
      .blog-filter-panel__content { display:none; padding:.75rem; }
      .blog-filter-panel__backdrop { display:none; }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__backdrop { display:block; position:fixed; inset:0; z-index:1000; background:color-mix(in srgb,var(--color-shadow) 58%,transparent); }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__content { position:fixed; top:0; right:0; bottom:0; z-index:1001; display:flex; width:min(88vw,26rem); max-width:100%; flex-direction:column; gap:.75rem; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; padding:1rem; border-left:1px solid var(--color-border); background:var(--color-card-background); box-shadow:-12px 0 36px color-mix(in srgb,var(--color-shadow) 28%,transparent); }
      .blog-filter-panel__drawer-heading { display:flex; flex:0 0 auto; align-items:center; justify-content:space-between; gap:1rem; padding-bottom:.8rem; border-bottom:1px solid var(--color-border); color:var(--color-heading); }
      .blog-filter-panel__close { display:inline-flex; align-items:center; gap:.3rem; padding:.4rem .55rem; border:1px solid var(--color-border); color:var(--color-text-muted); cursor:pointer; font-size:.72rem; }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__summary .blog-filter-panel__chevron { transform:rotate(180deg); }
      .blog-filters { min-width:0; padding:.9rem; }
      .blog-filters__form { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
      .blog-field--search { grid-column:1/-1; }
      .blog-field__control { height:2.75rem; padding-inline:.6rem; font-size:.72rem; }
      .blog-filters__footer button { width:100%; }
    }
    @media(max-width:640px) {
      .blog-page-heading { grid-template-columns:minmax(0,1fr); gap:.65rem; padding:1rem .1rem 1.1rem; }
      .blog-page-heading__count { justify-self:start; }
      .blog-catalog-layout { grid-template-columns:minmax(0,1fr); gap:1rem; }
      .blog-sidebar { display:block; }
      .blog-filter-panel { overflow:visible; border:0; background:transparent; box-shadow:none; }
      .blog-filter-panel__summary { display:inline-flex; min-height:2.75rem; align-items:center; justify-content:center; gap:.55rem; padding:.55rem .85rem; border:1px solid var(--color-border); border-radius:.5rem; background:var(--color-card-background); color:var(--color-text); cursor:pointer; font-size:.78rem; font-weight:750; transition:border-color .2s ease,background-color .2s ease,color .2s ease; }
      .blog-filter-panel__summary:hover { border-color:var(--color-primary); color:var(--color-primary); }
      .blog-filter-panel__chevron { display:grid; flex:0 0 auto; color:var(--color-text-muted); transition:transform .2s ease; }
      .blog-filter-panel__content { display:none; padding:.75rem; }
      .blog-filter-panel__backdrop { display:none; }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__backdrop { display:block; position:fixed; inset:0; z-index:1000; background:color-mix(in srgb,var(--color-shadow) 58%,transparent); }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__content { position:fixed; top:0; right:0; bottom:0; z-index:1001; display:flex; width:min(88vw,26rem); max-width:100%; flex-direction:column; gap:.75rem; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; padding:1rem; border-left:1px solid var(--color-border); background:var(--color-card-background); box-shadow:-12px 0 36px color-mix(in srgb,var(--color-shadow) 28%,transparent); }
      .blog-filter-panel__drawer-heading { display:flex; flex:0 0 auto; align-items:center; justify-content:space-between; gap:1rem; padding-bottom:.8rem; border-bottom:1px solid var(--color-border); color:var(--color-heading); }
      .blog-filter-panel__close { display:inline-flex; align-items:center; gap:.3rem; padding:.4rem .55rem; border:1px solid var(--color-border); color:var(--color-text-muted); cursor:pointer; font-size:.72rem; }
      .blog-filter-panel__toggle:checked ~ .blog-filter-panel__summary .blog-filter-panel__chevron { transform:rotate(180deg); }
      .blog-filters { min-width:0; padding:.9rem; }
      .blog-filters__form { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
      .blog-field--search { grid-column:1/-1; }
      .blog-field__control { height:2.75rem; padding-inline:.6rem; font-size:.72rem; }
      .blog-filters__footer button { width:100%; }
      .blog-post-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
      .blog-post-card__media { margin:.3rem .3rem 0; }
      .blog-post-card__body { padding:.65rem; }
      .blog-post-card__body h2 { min-height:2.8rem; font-size:.72rem; line-height:1.8; }
      .blog-post-card__summary { min-height:4rem; font-size:.65rem; }
      .blog-post-card__meta { flex-direction:column; gap:.15rem; font-size:.56rem; }
      .blog-post-card__tags { gap:.25rem; }
      .blog-post-card__tags span { font-size:.53rem; }
      .blog-pagination { gap:.5rem; padding:.6rem; }
      .blog-pagination > span { font-size:.62rem; }
    }
    @media(max-width:380px) { .blog-post-grid { gap:.45rem; } .blog-post-card__body { padding:.55rem; } .blog-post-card__body h2 { font-size:.68rem; } .blog-post-card__summary { font-size:.61rem; } }
    @media(prefers-reduced-motion:reduce) {
      .blog-button,.blog-post-card,.blog-post-card__media img,.blog-pagination button { transition:none!important; }
      .blog-post-card:hover { transform:none; }
      .blog-post-skeleton__media { animation:none; }
    }
  `],

})
export class BlogIndexPage {
  private readonly editMode = signal(false);
  protected readonly savingStaticPage = signal(false);
  private readonly api = inject(BlogApiService);
  protected readonly staticPage = signal<StorefrontCopyState | null>(null);
  private readonly route = inject(ActivatedRoute);
  private readonly mediaApi = inject(MediaApiService);
  private requestNumber = 0;
  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    sort: new FormControl('newest', { nonNullable: true }),
  });
  protected readonly posts = signal<PublicBlogPostList[]>([]);
  protected readonly categories = signal<PublicBlogCategory[]>([]);
  protected readonly tags = signal<PublicBlogTag[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6];

  constructor() {
    this.editMode.set(false);
    this.api.getPublicCategories().subscribe({ next: (items) => this.categories.set(items), error: () => this.categories.set([]) });
    this.api.getPublicTags().subscribe({ next: (items) => this.tags.set(items), error: () => this.tags.set([]) });
    this.route.queryParamMap.subscribe((params) => {
      this.filterForm.controls.tag.setValue(params.get('tag') ?? '');
      this.currentPage.set(1);
      this.loadPosts();
    });
  }

  protected isStaticEditMode(): boolean { return this.editMode(); }

  protected stopStaticEditClick(event: Event): void {
    if (!this.isStaticEditMode()) return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected updateStaticText(key: string, event: Event): void {
    if (!this.editMode()) return;
    const text = (event.target as HTMLElement).innerText;
    const current = this.staticPage();
    if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, text } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'text', text, url: null, mediaId: null, imageUrl: null, alt: null });
    this.staticPage.set({ ...current, slots });
  }

  protected saveStaticPage(): void {}

  protected staticText(key: string, fallback: string): string {
    const value = this.staticPage()?.slots.find(slot => slot.key === key)?.text;
    return value?.trim() ? value : fallback;
  }

  protected applyFilters(): void { this.currentPage.set(1); this.loadPosts(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', category: '', tag: '', sort: 'newest' }); this.currentPage.set(1); this.loadPosts(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadPosts(); }

  private loadPosts(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPublished(this.currentPage(), 12, { search: value.search, category: value.category, tag: value.tag, sort: value.sort }).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.posts.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: () => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set('دریافت مطالب مقالات انجام نشد. لطفاً دوباره تلاش کنید.'); },
    });
  }

  protected coverUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date); }
}
