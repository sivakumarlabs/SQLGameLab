import { decodeShareText, encodeShareText } from '../share-text';
import { DatabaseId, EDITOR_DATABASES } from '../../content/editor-databases';

const PREFIX = '#sql=';
/** Chat and mail apps start cutting links around here. */
const MAX_LINK_LENGTH = 8000;

export interface SharedQuery {
  database: DatabaseId;
  sql: string;
}

/** A link that opens the editor with this query, or null when it would be too long to send. */
export function toShareLink(pageUrl: string, query: SharedQuery): string | null {
  const link = pageUrl + PREFIX + encodeShareText(JSON.stringify([query.database, query.sql]));
  return link.length > MAX_LINK_LENGTH ? null : link;
}

/** Reads the part of the address from # on. Returns null when it holds no shared query. */
export function readShareLink(hash: string): SharedQuery | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const data: unknown = JSON.parse(decodeShareText(hash.slice(PREFIX.length)));
    if (!Array.isArray(data)) return null;
    const [id, sql] = data as unknown[];
    const database = EDITOR_DATABASES.find((d) => d.id === id);
    return database && typeof sql === 'string' ? { database: database.id, sql } : null;
  } catch {
    return null;
  }
}
