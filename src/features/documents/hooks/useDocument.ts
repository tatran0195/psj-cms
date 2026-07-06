/**
 * Document hooks — business logic for document viewing.
 */

import { useMemo } from 'react';
import { getDocument, type DocContent } from '../../../shared/data';
import { parseDoc } from '../../../lib/content';

/**
 * Resolves a document by path and locale.
 * Handles locale fallback when translation is missing.
 */
export function useDocument(path: string, locale: 'en' | 'ja' = 'en'): DocContent {
  return useMemo(
    () => getDocument(path, locale),
    [path, locale]
  );
}

/**
 * Parses document content for TOC, title, description, etc.
 */
export function useParsedDoc(doc: DocContent) {
  return useMemo(
    () => parseDoc(doc.markdown, doc.path),
    [doc.markdown, doc.path]
  );
}
