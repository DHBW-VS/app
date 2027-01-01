import { HttpErrorResponse, HttpHandler, HttpHeaders, HttpRequest } from '@angular/common/http';
import { Config } from '@app/config';
import { CapacitorHttp } from '@capacitor/core';
import { lastValueFrom } from 'rxjs';
import { HttpNativeInterceptor } from './http-native.interceptor';

jest.mock('@capacitor/core', () => ({
  ...jest.requireActual('@capacitor/core'),
  CapacitorHttp: { request: jest.fn() },
}));

describe('HttpNativeInterceptor', () => {
  const url = `${Config.dualisBaseUrl}/scripts/mgrqispi.dll`;
  let interceptor: HttpNativeInterceptor;
  let next: jest.Mocked<HttpHandler>;

  beforeEach(() => {
    interceptor = new HttpNativeInterceptor();
    next = { handle: jest.fn() };
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should send form data as a native form data list with a multipart content type', async () => {
    const requestMock = jest
      .mocked(CapacitorHttp.request)
      .mockResolvedValue({ data: '', headers: {}, status: 200, url });
    const formData = new FormData();
    formData.append('usrname', 'jane');
    formData.append('pass', 'secret');
    const request = new HttpRequest('POST', url, formData, {
      headers: new HttpHeaders({ 'Content-Type': 'multipart/form-data; charset=UTF-8' }),
    });

    await lastValueFrom(interceptor.intercept(request, next));

    expect(requestMock).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: { 'Content-Type': 'multipart/form-data' },
        dataType: 'formData',
        data: [
          { key: 'usrname', value: 'jane', type: 'string' },
          { key: 'pass', value: 'secret', type: 'string' },
        ],
      }),
    );
  });

  it('should throw an error response for an error status', async () => {
    jest.mocked(CapacitorHttp.request).mockResolvedValue({ data: 'Forbidden', headers: {}, status: 403, url });
    const request = new HttpRequest('GET', url);

    const result = lastValueFrom(interceptor.intercept(request, next));

    await expect(result).rejects.toEqual(expect.objectContaining({ status: 403, error: 'Forbidden' }));
    await expect(result).rejects.toBeInstanceOf(HttpErrorResponse);
  });
});
