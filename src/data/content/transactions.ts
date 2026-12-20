import { transactionConcepts } from '../concepts/transactions';
import { transactionNotes } from '../notes/transactions';
import { twoPhaseLesson } from '../lessons/core/twoPhase';
import { sagaLesson } from '../lessons/core/sagas';
import { outboxLesson } from '../lessons/core/outbox';
import { ChequeRegisterIllustration, GroupTripIllustration, WeddingPlannerIllustration } from '../../components/illustrations/transactionIllustrations';
import { assembleModule } from './assemble';

export default assembleModule(transactionConcepts, transactionNotes, { 'two-phase-commit': twoPhaseLesson, sagas: sagaLesson, 'idempotency-and-outbox': outboxLesson }, { 'two-phase-commit': GroupTripIllustration, sagas: WeddingPlannerIllustration, 'idempotency-and-outbox': ChequeRegisterIllustration });
