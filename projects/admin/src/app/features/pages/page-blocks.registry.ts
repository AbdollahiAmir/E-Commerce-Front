import { Type } from '@angular/core';
import { PublicPageBlockComponent } from '../../../../../storefront/src/app/features/storefront/public-page.component';

export type BlockFieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'lines' | 'repeater';
export interface BlockFieldSchema {
  key: string;
  label: string;
  kind: BlockFieldKind;
  options?: string[];
  itemFields?: Array<{ key: string; label: string; kind: 'text' | 'textarea' | 'select'; options?: string[] }>;
}
export interface PageBlockDefinition {
  type: string;
  label: string;
  icon: string;
  category: 'content' | 'media' | 'conversion';
  defaultProps: Record<string, unknown>;
  fields: BlockFieldSchema[];
  renderer: Type<unknown>;
}

const renderer = PublicPageBlockComponent;

export const PAGE_BLOCK_REGISTRY: Record<string, PageBlockDefinition> = {
  hero: {
    type: 'hero', label: 'بخش آغازین', icon: 'image', category: 'content', renderer,
    defaultProps: { title: 'عنوان اصلی صفحه', subtitle: '', button: null, image: null, align: 'center' },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'subtitle', label: 'زیرعنوان', kind: 'textarea' },
      { key: 'align', label: 'تراز محتوا', kind: 'select', options: ['start', 'center', 'end'] },
      { key: 'button.label', label: 'متن دکمه', kind: 'text' },
      { key: 'button.url', label: 'نشانی دکمه', kind: 'text' },
    ],
  },
  richText: {
    type: 'richText', label: 'متن غنی', icon: 'file', category: 'content', renderer,
    defaultProps: { html: '<p>متن خود را وارد کنید.</p>' },
    fields: [],
  },
  image: {
    type: 'image', label: 'تصویر', icon: 'image', category: 'media', renderer,
    defaultProps: { image: null, caption: '', linkUrl: '' },
    fields: [
      { key: 'caption', label: 'زیرنویس تصویر', kind: 'text' },
      { key: 'linkUrl', label: 'پیوند تصویر', kind: 'text' },
    ],
  },
  imageText: {
    type: 'imageText', label: 'تصویر و متن', icon: 'image', category: 'content', renderer,
    defaultProps: { image: null, imageSide: 'start', html: '<p>متن توضیحی را وارد کنید.</p>', button: null },
    fields: [
      { key: 'imageSide', label: 'جایگاه تصویر', kind: 'select', options: ['start', 'end'] },
      { key: 'button.label', label: 'متن دکمه', kind: 'text' },
      { key: 'button.url', label: 'نشانی دکمه', kind: 'text' },
    ],
  },
  cta: {
    type: 'cta', label: 'فراخوان اقدام', icon: 'message', category: 'conversion', renderer,
    defaultProps: { title: 'برای شروع آماده‌اید؟', text: '', button: { label: 'بیشتر بدانید', url: '/products', variant: 'primary' }, background: 'none' },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'text', label: 'متن', kind: 'textarea' },
      { key: 'button.label', label: 'متن دکمه', kind: 'text' },
      { key: 'button.url', label: 'نشانی دکمه', kind: 'text' },
      { key: 'background', label: 'رنگ پس‌زمینه', kind: 'select' },
    ],
  },
  contactInfo: {
    type: 'contactInfo', label: 'اطلاعات تماس', icon: 'pin', category: 'conversion', renderer,
    defaultProps: { title: 'راه‌های ارتباطی', address: '', phones: [], email: '', workingHours: '' },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'address', label: 'نشانی', kind: 'textarea' },
      { key: 'phones', label: 'شماره‌های تماس (هر شماره در یک خط)', kind: 'lines' },
      { key: 'email', label: 'ایمیل', kind: 'text' },
      { key: 'workingHours', label: 'ساعات کاری', kind: 'textarea' },
    ],
  },
  contactForm: {
    type: 'contactForm', label: 'فرم تماس', icon: 'message', category: 'conversion', renderer,
    defaultProps: { title: 'با ما در ارتباط باشید', description: '', submitLabel: 'ارسال پیام', successMessage: 'پیام شما با موفقیت ثبت شد.', showPhone: true, showSubject: true },
    fields: [
      { key: 'title', label: 'عنوان فرم', kind: 'text' },
      { key: 'description', label: 'توضیح', kind: 'textarea' },
      { key: 'submitLabel', label: 'متن دکمه', kind: 'text' },
      { key: 'successMessage', label: 'پیام موفقیت', kind: 'text' },
      { key: 'showPhone', label: 'نمایش شماره تماس', kind: 'checkbox' },
      { key: 'showSubject', label: 'نمایش موضوع', kind: 'checkbox' },
    ],
  },
  faq: {
    type: 'faq', label: 'سؤالات متداول', icon: 'newspaper', category: 'content', renderer,
    defaultProps: { title: 'سؤالات متداول', items: [{ question: 'سؤال نمونه', answer: 'پاسخ نمونه' }] },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'items', label: 'پرسش‌ها و پاسخ‌ها', kind: 'repeater', itemFields: [{ key: 'question', label: 'پرسش', kind: 'text' }, { key: 'answer', label: 'پاسخ', kind: 'textarea' }] },
    ],
  },
  columns: {
    type: 'columns', label: 'چندستونه', icon: 'columns', category: 'content', renderer,
    defaultProps: { columns: [
      { blocks: [{ id: 'column-a', type: 'richText', props: { html: '<p>محتوای ستون اول</p>' } }] },
      { blocks: [{ id: 'column-b', type: 'richText', props: { html: '<p>محتوای ستون دوم</p>' } }] },
    ] },
    fields: [],
  },
  container: {
    type: 'container', label: 'کانتینر', icon: 'layout', category: 'content', renderer,
    defaultProps: { blocks: [], maxWidth: 'normal', gap: 'md', direction: 'column', wrap: 'wrap', justifyContent: 'start', alignItems: 'stretch', alignContent: 'stretch' },
    fields: [
      { key: 'direction', label: 'جهت چیدمان المان‌ها', kind: 'select', options: ['row', 'column', 'rowReverse', 'columnReverse'] },
      { key: 'wrap', label: 'شکستن المان‌ها', kind: 'select', options: ['nowrap', 'wrap', 'wrapReverse'] },
      { key: 'justifyContent', label: 'توزیع افقی', kind: 'select', options: ['start', 'center', 'end', 'spaceBetween', 'spaceAround', 'spaceEvenly'] },
      { key: 'alignItems', label: 'تراز عمودی', kind: 'select', options: ['start', 'center', 'end', 'stretch', 'baseline'] },
      { key: 'alignContent', label: 'تراز ردیف‌ها', kind: 'select', options: ['start', 'center', 'end', 'spaceBetween', 'spaceAround', 'stretch'] },
      { key: 'maxWidth', label: 'حداکثر عرض کانتینر', kind: 'select', options: ['narrow', 'normal', 'wide', 'full'] },
      { key: 'gap', label: 'فاصله بلوک‌ها', kind: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'] },
      { key: 'rowGap', label: 'فاصله ردیف‌ها', kind: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'] },
      { key: 'columnGap', label: 'فاصله ستون‌ها', kind: 'select', options: ['none', 'xs', 'sm', 'md', 'lg', 'xl'] },
      { key: 'minHeight', label: 'حداقل ارتفاع (مثلاً 400px)', kind: 'text' },
    ],
  },
  gallery: {
    type: 'gallery', label: 'گالری تصاویر', icon: 'image', category: 'media', renderer,
    defaultProps: { columns: 3, images: [] },
    fields: [{ key: 'columns', label: 'تعداد ستون‌ها', kind: 'select', options: ['2', '3', '4'] }],
  },
  features: {
    type: 'features', label: 'ویژگی‌ها', icon: 'grid', category: 'content', renderer,
    defaultProps: { title: 'ویژگی‌های ما', columns: 3, items: [{ icon: 'check', title: 'ویژگی اول', text: 'توضیح کوتاه ویژگی' }] },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'columns', label: 'تعداد ستون‌ها', kind: 'select', options: ['2', '3', '4'] },
      { key: 'items', label: 'فهرست ویژگی‌ها', kind: 'repeater', itemFields: [
        { key: 'icon', label: 'آیکن', kind: 'select', options: ['check', 'star', 'truck', 'shield', 'heart'] },
        { key: 'title', label: 'عنوان', kind: 'text' },
        { key: 'text', label: 'توضیح', kind: 'textarea' },
      ] },
    ],
  },
  map: {
    type: 'map', label: 'نقشه', icon: 'map-pin', category: 'conversion', renderer,
    defaultProps: { title: 'موقعیت ما', lat: 35.6892, lng: 51.389, zoom: 14 },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'lat', label: 'عرض جغرافیایی', kind: 'number' },
      { key: 'lng', label: 'طول جغرافیایی', kind: 'number' },
      { key: 'zoom', label: 'بزرگ‌نمایی', kind: 'number' },
    ],
  },
  videoEmbed: {
    type: 'videoEmbed', label: 'ویدیوی خارجی', icon: 'video', category: 'media', renderer,
    defaultProps: { title: 'ویدیوی معرفی', provider: 'aparat', videoId: '' },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'provider', label: 'سرویس ویدیو', kind: 'select', options: ['aparat', 'youtube'] },
      { key: 'videoId', label: 'شناسه ویدیو', kind: 'text' },
    ],
  },
  productList: {
    type: 'productList', label: 'فهرست محصولات', icon: 'shopping-bag', category: 'conversion', renderer,
    defaultProps: { title: 'محصولات منتخب', mode: 'latest', count: 8, productIds: [], categoryId: null },
    fields: [
      { key: 'title', label: 'عنوان', kind: 'text' },
      { key: 'mode', label: 'نوع نمایش', kind: 'select', options: ['latest', 'featured', 'category'] },
      { key: 'count', label: 'تعداد محصولات', kind: 'number' },
    ],
  },
  divider: {
    type: 'divider', label: 'جداکننده', icon: 'minus', category: 'content', renderer,
    defaultProps: { style: 'line' },
    fields: [{ key: 'style', label: 'نوع خط', kind: 'select', options: ['line', 'dotted'] }],
  },
  spacer: {
    type: 'spacer', label: 'فاصله', icon: 'move-vertical', category: 'content', renderer,
    defaultProps: { size: 'medium' },
    fields: [{ key: 'size', label: 'اندازه فاصله', kind: 'select', options: ['small', 'medium', 'large'] }],
  },
};
