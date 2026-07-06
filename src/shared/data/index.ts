// Central re-exports for all static data — keeps imports clean across the codebase.
export { fullTree, mockAssets, mockBranches, sectionConfig } from './tree';
export { documents, localizedDocuments, getDocument } from './documents';
export type { DocContent, Commit, DocVersion } from './documents';
export { releaseMilestones, getMilestone } from './releaseData';
export { documentTemplates, getTemplate } from './templates';

