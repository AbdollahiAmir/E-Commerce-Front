import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PagesApiService } from './pages-api.service';

describe('PagesApiService', () => {
  let service: PagesApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PagesApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests the unified page list with filters', async () => {
    const result = firstValueFrom(service.getUnifiedPages(2, 25, 'terms', 'CUSTOM'));
    const request = http.expectOne(req =>
      req.url === '/api/admin/pages' &&
      req.params.get('page') === '2' &&
      req.params.get('pageSize') === '25' &&
      req.params.get('search') === 'terms' &&
      req.params.get('type') === 'CUSTOM'
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], page: 2, pageSize: 25, totalCount: 0, totalPages: 0 });
    expect((await result).items).toEqual([]);
  });

  it('loads system pages by immutable system key', async () => {
    const result = firstValueFrom(service.getSystemPage('home'));
    const request = http.expectOne('/api/pages/system/home');
    expect(request.request.method).toBe('GET');
    request.flush({
      slug: 'landing', title: 'صفحه اصلی', type: 'SYSTEM', systemKey: 'home',
      content: null, metaTitle: null, metaDescription: null, metaKeywords: null,
      ogImageUrl: null, updatedAt: '2026-12-29T00:00:00Z'
    });
    expect((await result).systemKey).toBe('home');
  });

  it('loads custom pages by slug', async () => {
    const result = firstValueFrom(service.getPublic('terms'));
    const request = http.expectOne('/api/pages/terms');
    request.flush({
      slug: 'terms', title: 'قوانین', type: 'CUSTOM', systemKey: null,
      content: '<p>متن</p>', metaTitle: null, metaDescription: null, metaKeywords: null,
      ogImageUrl: null, updatedAt: '2026-12-29T00:00:00Z'
    });
    expect((await result).content).toContain('<p>');
  });
});
