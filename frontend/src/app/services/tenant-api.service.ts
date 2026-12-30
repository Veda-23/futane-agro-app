import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TenantRecordDTO {
  id: string;
  slug?: string;
  companyName: string;
  industryId: string;
  status: 'ACTIVE' | 'TRIAL' | 'PAUSED';
  domain?: string;
  primaryColor?: string;
  notes?: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TenantUpsertPayload {
  companyName: string;
  industryId: string;
  status: 'ACTIVE' | 'TRIAL' | 'PAUSED';
  domain?: string;
  primaryColor?: string;
  notes?: string;
}

@Injectable({ providedIn: 'root' })
export class TenantApiService {
  private readonly baseUrl = `${environment.apiUrl || '/api'}/admin/tenants`;

  constructor(private http: HttpClient) {}

  list(): Observable<TenantRecordDTO[]> {
    return this.http.get<TenantRecordDTO[]>(this.baseUrl);
  }

  create(payload: TenantUpsertPayload): Observable<TenantRecordDTO> {
    return this.http.post<TenantRecordDTO>(this.baseUrl, payload);
  }

  update(id: string, payload: TenantUpsertPayload): Observable<TenantRecordDTO> {
    return this.http.put<TenantRecordDTO>(`${this.baseUrl}/${encodeURIComponent(id)}`, payload);
  }

  remove(id: string): Observable<{ success: boolean; id: string }> {
    return this.http.delete<{ success: boolean; id: string }>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }
}
