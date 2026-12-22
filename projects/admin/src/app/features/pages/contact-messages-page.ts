import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { ContactMessagesApiService } from '../../core/pages/contact-messages-api.service';
import { ContactMessage } from '../../core/pages/contact-messages.models';

@Component({
  selector: 'app-contact-messages-page',
  imports: [FormsModule],
  template: `
    <section class="space-y-6" dir="rtl">
      <header class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">ارتباط با مشتریان</p><h1 class="mt-2 text-2xl font-bold text-slate-900">پیام‌های تماس</h1><p class="mt-2 text-sm text-slate-500">پیام‌های ارسال‌شده از فرم تماس سایت را بررسی و مدیریت کنید.</p></div>
        <div class="rounded-lg border border-slate-200 bg-white px-4 py-3"><span class="text-xs text-slate-500">خوانده‌نشده</span><p class="mt-1 text-xl font-bold tabular-nums text-slate-900">{{ unreadCount().toLocaleString('fa-IR') }}</p></div>
      </header>
      @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ error() }}</p> }
      <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section class="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
            <input [ngModel]="search()" (ngModelChange)="search.set($event)" (keydown.enter)="load()" placeholder="جست‌وجو در نام، ایمیل، موضوع یا متن پیام" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm">
            <select [ngModel]="readFilter()" (ngModelChange)="readFilter.set($event)" class="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">همه پیام‌ها</option><option value="false">خوانده‌نشده</option><option value="true">خوانده‌شده</option></select>
            <button type="button" (click)="load()" [disabled]="loading()" class="h-10 rounded-lg border border-slate-200 px-5 text-sm font-semibold disabled:opacity-50">جست‌وجو</button>
          </div>
          @if (loading()) { <p class="p-8 text-sm text-slate-500">در حال دریافت پیام‌ها...</p> }
          @else if (messages().length) {
            <div class="divide-y divide-slate-100">
              @for (message of messages(); track message.id) {
                <button type="button" (click)="openMessage(message.id)" [class]="selected()?.id === message.id ? 'bg-indigo-50/70' : 'bg-white hover:bg-slate-50'" class="block w-full px-4 py-4 text-right transition sm:px-5">
                  <div class="flex items-start justify-between gap-3"><div class="flex min-w-0 items-center gap-2"><span [class]="message.isRead ? 'bg-slate-300' : 'bg-indigo-600'" class="mt-1 size-2 shrink-0 rounded-full"></span><span class="truncate text-sm font-bold text-slate-800">{{ message.name }}</span></div><time class="shrink-0 text-[11px] text-slate-400">{{ formatDate(message.createdAt) }}</time></div>
                  <p class="mt-2 truncate pe-4 text-xs font-semibold text-slate-600">{{ message.subject || 'بدون موضوع' }}</p>
                  <p class="mt-1 line-clamp-2 pe-4 text-xs leading-6 text-slate-500">{{ message.message }}</p>
                </button>
              }
            </div>
            <footer class="flex items-center justify-between border-t border-slate-100 px-4 py-3"><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} پیام · صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></footer>
          } @else { <div class="p-10 text-center"><p class="font-semibold text-slate-700">پیامی پیدا نشد.</p><p class="mt-2 text-sm text-slate-500">با تغییر فیلترها دوباره جست‌وجو کنید.</p></div> }
        </section>
        <aside class="min-w-0 rounded-xl border border-slate-200 bg-white">
          @if (selected(); as message) {
            <div class="flex items-start justify-between gap-3 border-b border-slate-100 p-4"><div class="min-w-0"><h2 class="truncate font-bold text-slate-900">{{ message.name }}</h2><p class="mt-1 text-xs text-slate-500">{{ formatDate(message.createdAt) }}</p></div><span [class]="message.isRead ? 'bg-slate-100 text-slate-600' : 'bg-indigo-50 text-indigo-700'" class="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold">{{ message.isRead ? 'خوانده‌شده' : 'جدید' }}</span></div>
            <div class="space-y-4 p-4">
              @if (message.subject) { <div><p class="text-[11px] font-semibold text-slate-400">موضوع</p><p class="mt-1 text-sm font-semibold text-slate-800">{{ message.subject }}</p></div> }
              @if (message.email) { <div><p class="text-[11px] font-semibold text-slate-400">ایمیل</p><a [href]="'mailto:'+message.email" dir="ltr" class="mt-1 block w-fit text-sm text-indigo-700">{{ message.email }}</a></div> }
              @if (message.phoneNumber) { <div><p class="text-[11px] font-semibold text-slate-400">شماره تماس</p><a [href]="'tel:'+message.phoneNumber" dir="ltr" class="mt-1 block w-fit text-sm text-indigo-700">{{ message.phoneNumber }}</a></div> }
              <div><p class="text-[11px] font-semibold text-slate-400">متن پیام</p><p class="mt-2 whitespace-pre-wrap break-words text-sm leading-8 text-slate-700">{{ message.message }}</p></div>
              @if (message.readByName) { <p class="border-t border-slate-100 pt-3 text-xs text-slate-400">بررسی توسط {{ message.readByName }}{{ message.readAt ? ' · ' + formatDate(message.readAt) : '' }}</p> }
            </div>
            @if (canManage()) { <div class="flex flex-wrap gap-2 border-t border-slate-100 p-4"><button type="button" (click)="toggleRead(message)" [disabled]="busy()" class="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-50">{{ message.isRead ? 'علامت‌گذاری به‌عنوان خوانده‌نشده' : 'علامت‌گذاری به‌عنوان خوانده‌شده' }}</button><button type="button" (click)="deleteMessage(message)" [disabled]="busy()" class="h-10 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-600 disabled:opacity-50">{{ confirmDeleteId() === message.id ? 'تأیید حذف' : 'حذف' }}</button></div> }
          } @else { <div class="p-8 text-center"><p class="font-semibold text-slate-700">پیامی انتخاب نشده است</p><p class="mt-2 text-sm leading-6 text-slate-500">برای مشاهده جزئیات، یک پیام را از فهرست انتخاب کنید.</p></div> }
        </aside>
      </div>
    </section>
  `,
})
export class ContactMessagesPage implements OnInit {
  private readonly api=inject(ContactMessagesApiService);
  private readonly auth=inject(AuthService);
  readonly messages=signal<ContactMessage[]>([]);
  readonly selected=signal<ContactMessage|null>(null);
  readonly loading=signal(false);
  readonly busy=signal(false);
  readonly error=signal('');
  readonly search=signal('');
  readonly readFilter=signal('');
  readonly currentPage=signal(1);
  readonly totalPages=signal(1);
  readonly totalCount=signal(0);
  readonly unreadCount=signal(0);
  readonly confirmDeleteId=signal<number|null>(null);
  readonly canManage=computed(()=>this.auth.hasPermission('contact.manage'));

  ngOnInit():void { this.load();this.refreshUnreadCount(); }
  load():void {
    this.loading.set(true);this.error.set('');
    const filter=this.readFilter()===''?null:this.readFilter()==='true';
    this.api.getPaged(this.currentPage(),20,filter,this.search()).subscribe({
      next:result=>{this.messages.set(result.items);this.totalCount.set(result.totalCount);this.totalPages.set(result.totalPages||1);this.loading.set(false);},
      error:error=>{this.loading.set(false);this.error.set(this.errorText(error,'دریافت پیام‌ها انجام نشد.'));},
    });
  }
  refreshUnreadCount():void { this.api.getUnreadCount().subscribe({next:value=>this.unreadCount.set(value),error:()=>this.unreadCount.set(0)}); }
  changePage(page:number):void { if(page<1||page>this.totalPages())return;this.currentPage.set(page);this.load(); }
  openMessage(id:number):void { this.api.getById(id).subscribe({next:message=>this.selected.set(message),error:error=>this.error.set(this.errorText(error,'دریافت جزئیات پیام انجام نشد.'))}); }
  toggleRead(message:ContactMessage):void {
    if(!this.canManage()||this.busy())return;this.busy.set(true);
    const action=message.isRead?this.api.markUnread(message.id):this.api.markRead(message.id);
    action.subscribe({next:updated=>{this.busy.set(false);this.selected.set(updated);this.messages.update(items=>items.map(item=>item.id===updated.id?updated:item));this.refreshUnreadCount();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'تغییر وضعیت پیام انجام نشد.'));}});
  }
  deleteMessage(message:ContactMessage):void {
    if(!this.canManage()||this.busy())return;
    if(this.confirmDeleteId()!==message.id){this.confirmDeleteId.set(message.id);return;}
    this.busy.set(true);this.api.delete(message.id).subscribe({next:()=>{this.busy.set(false);this.selected.set(null);this.confirmDeleteId.set(null);this.load();this.refreshUnreadCount();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'حذف پیام انجام نشد.'));}});
  }
  formatDate(value:string):string { const date=new Date(value);return Number.isNaN(date.getTime())?'—':new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'short',timeStyle:'short'}).format(date); }
  private errorText(error:unknown,fallback:string):string { if(error instanceof HttpErrorResponse){if(error.status===403)return 'مجوز مشاهده یا مدیریت پیام‌ها را ندارید.';if(error.status===0)return 'ارتباط با سرور برقرار نشد.';const message=error.error?.detail??error.error?.message;if(typeof message==='string')return message;}return fallback; }
}
