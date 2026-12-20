import { databaseConcepts } from '../concepts/databases';
import { databaseNotes } from '../notes/databases';
import { replicationLesson } from '../lessons/replication';
import { partitioningLesson } from '../lessons/partitioning';
import { quorumLesson } from '../lessons/core/quorums';
import { capLesson } from '../lessons/core/cap';
import { consistencyLesson } from '../lessons/core/consistency';
import { sqlNosqlLesson } from '../lessons/core/sqlNosql';
import { LedgerFoldersIllustration } from '../../components/illustrations/dataModelIllustration';
import { CapShopsIllustration, FamilyQuorumIllustration, NoticeBoardIllustration } from '../../components/illustrations/agreementIllustrations';
import { BranchOfficeIllustration } from '../../components/illustrations/BranchOfficeIllustration';
import { ExamHallIllustration } from '../../components/illustrations/ExamHallIllustration';
import { databasesTopics } from '../topics/databasesTopics';
import { assembleModule } from './assemble';

export default assembleModule(databaseConcepts, databaseNotes, { 'replication-lag': replicationLesson, partitioning: partitioningLesson, quorums: quorumLesson, 'cap-theorem': capLesson, 'consistency-models': consistencyLesson, 'sql-vs-nosql': sqlNosqlLesson }, { 'replication-lag': BranchOfficeIllustration, partitioning: ExamHallIllustration, quorums: FamilyQuorumIllustration, 'cap-theorem': CapShopsIllustration, 'consistency-models': NoticeBoardIllustration, 'sql-vs-nosql': LedgerFoldersIllustration }, databasesTopics);
