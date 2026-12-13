import { Type } from '@angular/core';
import { PublicPageBlockComponent } from '../../../../../storefront/src/app/features/storefront/public-page.component';

export type BlockFieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'lines' | 'repeater';
export interface BlockFieldSchema {
  key: string;
  label: string;
  kind: BlockFieldKind;
  options?: string[];
  itemFields?: Array<{ key: string; label: string; kind: 'text' | 'textarea' }>;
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
};
