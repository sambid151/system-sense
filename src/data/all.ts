/**
 * Every module's content at once. Only for tests and the catalog generator:
 * importing this from app code would pull all lessons back into the first download.
 */
import type { ModuleContent } from './content/assemble';
import scaling from './content/scaling';
import databases from './content/databases';
import queues from './content/queues';
import resilience from './content/resilience';
import coordination from './content/coordination';
import observability from './content/observability';
import storage from './content/storage';
import transactions from './content/transactions';
import edge from './content/edge';
import walkthroughs from './content/walkthroughs';
import { MODULES } from './modules';

const BY_MODULE: Record<string, ModuleContent> = { scaling, databases, queues, resilience, coordination, observability, storage, transactions, edge, walkthroughs };

const entries = MODULES.flatMap((m) => Object.values(BY_MODULE[m.slug]));

export const CONCEPTS = entries.map((e) => e.concept);
export const LESSON_DATA = Object.fromEntries(entries.map((e) => [e.concept.slug, e.lesson]));
