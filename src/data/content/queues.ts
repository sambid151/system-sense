import { queueConcepts } from '../concepts/queues';
import { queueNotes } from '../notes/queues';
import { queueBufferLesson, deliveryLesson, partitionedLogLesson } from '../lessons/queueLessons';
import { OrderRailIllustration, CourierIllustration, TokenCounterIllustration } from '../../components/illustrations/queueIllustrations';
import { queuesTopics } from '../topics/queuesTopics';
import { pubSubLesson } from '../lessons/core/pubSub';
import { deadLetterLesson } from '../lessons/core/deadLetter';
import { NewspaperIllustration, ReturnedMailIllustration } from '../../components/illustrations/eventIllustrations';
import { assembleModule } from './assemble';

export default assembleModule(queueConcepts, queueNotes, { 'queues-as-buffers': queueBufferLesson, 'delivery-guarantees': deliveryLesson, 'partitioned-logs': partitionedLogLesson, 'pub-sub': pubSubLesson, 'dead-letter-queues': deadLetterLesson }, { 'queues-as-buffers': OrderRailIllustration, 'delivery-guarantees': CourierIllustration, 'partitioned-logs': TokenCounterIllustration, 'pub-sub': NewspaperIllustration, 'dead-letter-queues': ReturnedMailIllustration }, queuesTopics);
