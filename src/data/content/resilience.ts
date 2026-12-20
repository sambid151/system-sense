import { resilienceConcepts } from '../concepts/resilience';
import { resilienceNotes } from '../notes/resilience';
import { rateLimitLesson, sheddingLesson, retryLesson } from '../lessons/resilienceLessons';
import { MetroGateIllustration, TriageIllustration, HelplineIllustration } from '../../components/illustrations/resilienceIllustrations';
import { resilienceTopics } from '../topics/resilienceTopics';
import { failoverLesson } from '../lessons/core/failover';
import { UnderstudyIllustration } from '../../components/illustrations/reliabilityIllustrations';
import { bulkheadLesson } from '../lessons/core/bulkheads';
import { ShipIllustration } from '../../components/illustrations/shipIllustration';
import { assembleModule } from './assemble';

export default assembleModule(resilienceConcepts, resilienceNotes, { 'rate-limiting': rateLimitLesson, 'load-shedding': sheddingLesson, 'retries-and-circuit-breakers': retryLesson, failover: failoverLesson, bulkheads: bulkheadLesson }, { 'rate-limiting': MetroGateIllustration, 'load-shedding': TriageIllustration, 'retries-and-circuit-breakers': HelplineIllustration, failover: UnderstudyIllustration, bulkheads: ShipIllustration }, resilienceTopics);
