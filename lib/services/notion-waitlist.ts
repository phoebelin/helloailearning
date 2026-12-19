import { Client } from '@notionhq/client';

/**
 * Waitlist storage in a Notion database.
 *
 * Expected database columns (names are case-sensitive):
 * - "Email"          — Email or Title property (required)
 * - "Name"           — Title or Text property (optional; only the /login form sends it)
 * - "Date submitted" — Date property (optional; set when present)
 *
 * Uses Notion API 2025-09-03 (the @notionhq/client v5 default): a database holds
 * one or more data sources, and the columns, queries and new rows live on the
 * data source. We use the database's first data source.
 */

const notion = new Client({
  auth: process.env.NOTION_API_TOKEN,
});

interface WaitlistEntry {
  email: string;
  name?: string;
}

export type WaitlistResult =
  | { success: true; duplicate: boolean }
  | { success: false; error: string };

type PropertyType = string;

interface WaitlistSchema {
  dataSourceId: string;
  emailType: PropertyType | null;
  nameType: PropertyType | null;
  hasDate: boolean;
}

const DATE_PROPERTY = 'Date submitted';

/**
 * Accepts a raw ID (with or without hyphens) or a full Notion URL and returns
 * the 32-character hex ID.
 */
export function cleanDatabaseId(databaseId: string): string {
  let cleaned = databaseId.trim();
  // Notion URLs: https://www.notion.so/<workspace>/<Title>-<id>?v=<viewId>
  cleaned = cleaned.split('?')[0].split('#')[0];
  if (cleaned.includes('notion.so') || cleaned.includes('notion.site')) {
    cleaned = cleaned.split('/').pop() ?? '';
  }
  const match = cleaned.replace(/-/g, '').match(/[0-9a-f]{32}$/i);
  if (!match) {
    throw new Error('NOTION_DATABASE_ID is not a valid 32-character Notion ID');
  }
  return match[0];
}

// Cached per server instance: the schema doesn't change between signups.
let schemaPromise: Promise<WaitlistSchema> | null = null;

async function loadSchema(): Promise<WaitlistSchema> {
  const databaseId = cleanDatabaseId(process.env.NOTION_DATABASE_ID ?? '');
  const database = (await notion.databases.retrieve({ database_id: databaseId })) as {
    data_sources?: { id: string }[];
  };
  const dataSourceId = database.data_sources?.[0]?.id;
  if (!dataSourceId) throw new Error('Notion database has no data source');

  const dataSource = (await notion.dataSources.retrieve({ data_source_id: dataSourceId })) as {
    properties?: Record<string, { type: string }>;
  };
  const props = dataSource.properties ?? {};
  return {
    dataSourceId,
    emailType: props.Email?.type ?? null,
    nameType: props.Name?.type ?? null,
    hasDate: props[DATE_PROPERTY]?.type === 'date',
  };
}

function getSchema(): Promise<WaitlistSchema> {
  if (!schemaPromise) {
    schemaPromise = loadSchema().catch((err) => {
      schemaPromise = null; // retry on the next request
      throw err;
    });
  }
  return schemaPromise;
}

/** Test hook: forget the cached schema. */
export function resetWaitlistSchemaCache() {
  schemaPromise = null;
}

function textValue(type: PropertyType, content: string) {
  return type === 'title'
    ? { title: [{ text: { content } }] }
    : { rich_text: [{ text: { content } }] };
}

async function emailExists(schema: WaitlistSchema, email: string): Promise<boolean> {
  const filter =
    schema.emailType === 'email'
      ? { property: 'Email', email: { equals: email } }
      : schema.emailType === 'title'
        ? { property: 'Email', title: { equals: email } }
        : { property: 'Email', rich_text: { equals: email } };
  const res = await notion.dataSources.query({
    data_source_id: schema.dataSourceId,
    // The SDK's filter type is a large union; this shape is one member of it.
    filter: filter as Parameters<typeof notion.dataSources.query>[0]['filter'],
    page_size: 1,
  });
  return res.results.length > 0;
}

/**
 * Adds a waitlist entry, skipping emails that are already on the list.
 * `email` is expected to be normalized (trimmed, lowercased) by the caller.
 */
export async function addWaitlistEntry({ email, name }: WaitlistEntry): Promise<WaitlistResult> {
  if (!process.env.NOTION_API_TOKEN || !process.env.NOTION_DATABASE_ID) {
    console.error('Waitlist: NOTION_API_TOKEN or NOTION_DATABASE_ID is not configured');
    return { success: false, error: 'Waitlist is not configured' };
  }

  try {
    const schema = await getSchema();
    if (!schema.emailType) {
      console.error('Waitlist: Notion database has no "Email" property');
      return { success: false, error: 'Waitlist is not configured' };
    }

    if (await emailExists(schema, email)) {
      return { success: true, duplicate: true };
    }

    const properties: Record<string, unknown> = {
      Email: schema.emailType === 'email' ? { email } : textValue(schema.emailType, email),
    };
    if (name && schema.nameType && (schema.nameType === 'title' || schema.nameType === 'rich_text')) {
      properties.Name = textValue(schema.nameType, name);
    }
    if (schema.hasDate) {
      properties[DATE_PROPERTY] = { date: { start: new Date().toISOString() } };
    }

    await notion.pages.create({
      parent: { type: 'data_source_id', data_source_id: schema.dataSourceId },
      properties: properties as Parameters<typeof notion.pages.create>[0]['properties'],
    });
    return { success: true, duplicate: false };
  } catch (error: unknown) {
    // Log the Notion error code only: never the email (PII).
    const code = (error as { code?: string })?.code ?? 'unknown';
    console.error('Waitlist: Notion request failed:', code);
    if (code === 'object_not_found' || code === 'unauthorized' || code === 'restricted_resource') {
      // Wrong ID, wrong token, or the integration isn't connected to the database.
      schemaPromise = null;
    }
    return { success: false, error: 'Failed to add to waitlist' };
  }
}
