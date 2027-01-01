import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpHeaders,
  HttpInterceptor,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Config } from '@app/config';
import {
  CapacitorHttp,
  HttpHeaders as NativeHttpHeaders,
  HttpOptions as NativeHttpOptions,
  HttpResponse as NativeHttpResponse,
} from '@capacitor/core';
import { Observable, catchError, from, map, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class HttpNativeInterceptor implements HttpInterceptor {
  public intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!request.url.startsWith('http')) {
      return next.handle(request);
    }
    if (request.url.startsWith(Config.dualisBaseUrl)) {
      return this.handleNativeRequest(request);
    }
    return next.handle(request);
  }

  private handleNativeRequest(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const options = this.createNativeHttpOptions(request);
    return from(CapacitorHttp.request(options)).pipe(
      catchError(error => throwError(() => new HttpErrorResponse({ error, status: 0, url: request.url }))),
      map(response => {
        if (response.status < 200 || response.status >= 300) {
          throw this.convertNativeToNgHttpErrorResponse(response);
        }
        return this.convertNativeToNgHttpResponse(response);
      }),
    );
  }

  private createNativeHttpOptions(request: HttpRequest<unknown>): NativeHttpOptions {
    const options: NativeHttpOptions = {
      method: request.method,
      url: request.urlWithParams,
      responseType: 'text',
      connectTimeout: Config.httpTimeout,
      readTimeout: Config.httpTimeout,
    };
    if (request.body instanceof FormData) {
      // The bridge cannot transfer a `FormData` object. The native side builds the multipart body and adds the boundary.
      // ALWAYS keep a `Content-Type` header: without it the native side sends no body at all.
      return {
        ...options,
        headers: this.convertNgToNativeHttpHeaders(request.headers.set('Content-Type', 'multipart/form-data')),
        data: this.convertFormDataToNativeFormData(request.body),
        dataType: 'formData',
      };
    }
    return {
      ...options,
      headers: this.convertNgToNativeHttpHeaders(request.headers),
      data: request.body,
    };
  }

  private convertFormDataToNativeFormData(formData: FormData): { key: string; value: string; type: 'string' }[] {
    return [...formData.entries()].map(([key, value]) => ({ key, value: value.toString(), type: 'string' }));
  }

  private convertNativeToNgHttpResponse(response: NativeHttpResponse): HttpResponse<unknown> {
    return new HttpResponse({
      body: response.data,
      headers: new HttpHeaders(response.headers),
      status: response.status,
      url: response.url,
    });
  }

  private convertNativeToNgHttpErrorResponse(response: NativeHttpResponse): HttpErrorResponse {
    return new HttpErrorResponse({
      error: response.data,
      headers: new HttpHeaders(response.headers),
      status: response.status,
      url: response.url,
    });
  }

  private convertNgToNativeHttpHeaders(ngHttpHeaders: HttpHeaders): NativeHttpHeaders {
    const nativeHttpHeaders: NativeHttpHeaders = {};
    for (const headerKey of ngHttpHeaders.keys()) {
      const headerValue = ngHttpHeaders.get(headerKey);
      if (!headerValue) {
        continue;
      }
      nativeHttpHeaders[headerKey] = headerValue;
    }
    return nativeHttpHeaders;
  }
}
