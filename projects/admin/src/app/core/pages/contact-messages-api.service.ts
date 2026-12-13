import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ContactMessage, ContactMessagePage } from './contact-messages.models';

@Injectable({ providedIn: 'root' })
export class ContactMessagesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/admin/contact-messages';

  getPaged(page=1,pageSize=20,isRead:boolean|null=null,search=''):Observable<ContactMessagePage> {
    let params=new HttpParams().set('page',page).set('pageSize',pageSize);
    if(isRead!==null)params=params.set('isRead',isRead);
    if(search.trim())params=params.set('search',search.trim());
    return this.http.get<ContactMessagePage>(this.baseUrl,{params});
  }
  getUnreadCount():Observable<number>{return this.http.get<number>(this.baseUrl+'/unread-count');}
  getById(id:number):Observable<ContactMessage>{return this.http.get<ContactMessage>(this.baseUrl+'/'+id);}
  markRead(id:number):Observable<ContactMessage>{return this.http.post<ContactMessage>(this.baseUrl+'/'+id+'/read',{});}
  markUnread(id:number):Observable<ContactMessage>{return this.http.post<ContactMessage>(this.baseUrl+'/'+id+'/unread',{});}
  delete(id:number):Observable<void>{return this.http.delete<void>(this.baseUrl+'/'+id);}
}
