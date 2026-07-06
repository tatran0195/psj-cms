/**
 * Documents Feature — Public API
 * 
 * Only exports components and hooks that belong to this feature.
 * Types and data are imported from core/types and shared/data directly.
 */

// View components
export { ArticleView } from '../../components/document/ArticleView';
export { ApiReferenceView } from '../../components/document/ApiReferenceView';
export { SectionLanding } from '../../components/document/SectionLanding';
export { FeedbackWidget } from '../../components/document/FeedbackWidget';
export { type PagerLink } from '../../components/document/PagerNav';

// TOC
export { TableOfContents, buildToc, useDomToc } from '../../components/document/TableOfContents';
export { InlineToc } from '../../components/document/InlineToc';

// MDX rendering
export { MdxRenderer, mdxComponents } from '../../components/document/MdxRenderer';
export { MdxRenderer as MarkdownRenderer } from '../../components/document/MdxRenderer';

// Hooks
export { useDocument, useParsedDoc } from './hooks';

// Content pipeline
export { parseDoc } from '../../lib/content';
