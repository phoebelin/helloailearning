/**
 * @jest-environment node
 */

const mockRetrieveDatabase = jest.fn();
const mockRetrieveDataSource = jest.fn();
const mockQueryDataSource = jest.fn();
const mockCreatePage = jest.fn();

jest.mock('@notionhq/client', () => ({
  Client: jest.fn().mockImplementation(() => ({
    databases: { retrieve: (a: unknown) => mockRetrieveDatabase(a) },
    dataSources: { retrieve: (a: unknown) => mockRetrieveDataSource(a), query: (a: unknown) => mockQueryDataSource(a) },
    pages: { create: (a: unknown) => mockCreatePage(a) },
  })),
}));

import { addWaitlistEntry, cleanDatabaseId, resetWaitlistSchemaCache } from '../notion-waitlist';

const DB_ID = '0123456789abcdef0123456789abcdef';

beforeEach(() => {
  process.env.NOTION_API_TOKEN = 'secret_test';
  process.env.NOTION_DATABASE_ID = DB_ID;
  resetWaitlistSchemaCache();
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockRetrieveDatabase.mockResolvedValue({ data_sources: [{ id: 'ds-1' }] });
  mockRetrieveDataSource.mockResolvedValue({
    properties: { Email: { type: 'email' }, Name: { type: 'title' }, 'Date submitted': { type: 'date' } },
  });
  mockQueryDataSource.mockResolvedValue({ results: [] });
  mockCreatePage.mockResolvedValue({ id: 'page-1' });
});

describe('cleanDatabaseId', () => {
  it.each([
    DB_ID,
    '01234567-89ab-cdef-0123-456789abcdef',
    `https://www.notion.so/myteam/Waitlist-${DB_ID}?v=fedcba9876543210fedcba9876543210`,
  ])('extracts the ID from %s', (input) => {
    expect(cleanDatabaseId(input)).toBe(DB_ID);
  });

  it('rejects garbage', () => {
    expect(() => cleanDatabaseId('not-an-id')).toThrow();
  });
});

describe('addWaitlistEntry', () => {
  it('creates a row on the data source when the email is new', async () => {
    const result = await addWaitlistEntry({ email: 'a@example.com' });
    expect(result).toEqual({ success: true, duplicate: false });
    expect(mockQueryDataSource).toHaveBeenCalledWith(
      expect.objectContaining({ data_source_id: 'ds-1', filter: { property: 'Email', email: { equals: 'a@example.com' } } }),
    );
    const args = mockCreatePage.mock.calls[0][0];
    expect(args.parent).toEqual({ type: 'data_source_id', data_source_id: 'ds-1' });
    expect(args.properties.Email).toEqual({ email: 'a@example.com' });
    expect(args.properties['Date submitted'].date.start).toEqual(expect.any(String));
  });

  it('skips the write when the email is already on the list', async () => {
    mockQueryDataSource.mockResolvedValue({ results: [{ id: 'existing' }] });
    expect(await addWaitlistEntry({ email: 'a@example.com' })).toEqual({ success: true, duplicate: true });
    expect(mockCreatePage).not.toHaveBeenCalled();
  });

  it('supports a Title-type Email column', async () => {
    mockRetrieveDataSource.mockResolvedValue({ properties: { Email: { type: 'title' } } });
    await addWaitlistEntry({ email: 'a@example.com', name: 'Pat' });
    expect(mockQueryDataSource.mock.calls[0][0].filter).toEqual({ property: 'Email', title: { equals: 'a@example.com' } });
    const props = mockCreatePage.mock.calls[0][0].properties;
    expect(props.Email).toEqual({ title: [{ text: { content: 'a@example.com' } }] });
    expect(props.Name).toBeUndefined(); // no Name column
    expect(props['Date submitted']).toBeUndefined(); // no date column
  });

  it('caches the schema between signups', async () => {
    await addWaitlistEntry({ email: 'a@example.com' });
    await addWaitlistEntry({ email: 'b@example.com' });
    expect(mockRetrieveDatabase).toHaveBeenCalledTimes(1);
  });

  it('fails cleanly without config, and never logs the email', async () => {
    delete process.env.NOTION_API_TOKEN;
    expect(await addWaitlistEntry({ email: 'a@example.com' })).toEqual({ success: false, error: 'Waitlist is not configured' });

    process.env.NOTION_API_TOKEN = 'secret_test';
    mockCreatePage.mockRejectedValue(Object.assign(new Error('boom a@example.com'), { code: 'validation_error' }));
    expect((await addWaitlistEntry({ email: 'a@example.com' })).success).toBe(false);
    const logged = (console.error as jest.Mock).mock.calls.flat().join(' ');
    expect(logged).not.toContain('a@example.com');
  });
});
