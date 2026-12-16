import {api, decimal, format, message} from '../api';

// Local mode: no Supabase env, so the client sends EXPO_PUBLIC_APP_TOKEN if set.
const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

const reply = (status: number, body?: unknown) =>
  Promise.resolve({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  });

beforeEach(() => fetchMock.mockReset());

describe('api', () => {
  it('sends JSON bodies to /api with the method', async () => {
    fetchMock.mockReturnValue(reply(200, {id: 1}));
    await expect(api('/meals', 'POST', {name: 'Yogur'})).resolves.toEqual({id: 1});
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:8080/api/meals');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"name":"Yogur"}');
  });

  it('omits the content type and body on GET', async () => {
    fetchMock.mockReturnValue(reply(200, {}));
    await api('/state');
    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBeUndefined();
    expect(init.headers['Content-Type']).toBeUndefined();
  });

  it('resolves 204 without parsing a body', async () => {
    fetchMock.mockReturnValue(reply(204));
    await expect(api('/account', 'DELETE')).resolves.toBeUndefined();
  });

  it("surfaces the server's error message", async () => {
    fetchMock.mockReturnValue(reply(400, {error: 'La carga no es válida.'}));
    await expect(api('/sets', 'POST', {})).rejects.toThrow('La carga no es válida.');
  });

  it('falls back to a generic error when the server sends none', async () => {
    fetchMock.mockReturnValue(reply(500, {}));
    await expect(api('/state')).rejects.toThrow('El servidor no pudo completar la operación.');
  });
});

describe('message', () => {
  it('explains network failures', () => {
    expect(message(new TypeError('Network request failed'))).toMatch(/No se pudo conectar/);
  });

  it('passes other errors through', () => {
    expect(message(new Error('Nope'))).toBe('Nope');
    expect(message('???')).toBe('Ocurrió un error.');
  });
});

describe('number helpers', () => {
  it('parses decimal commas strictly', () => {
    expect(decimal('12,5')).toBe(12.5);
    expect(decimal(' 80 ')).toBe(80);
    expect(decimal('1e3')).toBeNaN();
    expect(decimal('-2')).toBeNaN();
  });

  it('formats with the Argentine locale', () => {
    expect(format(1234.56)).toBe('1234,6'.replace('1234', (1234).toLocaleString('es-AR')));
  });
});
