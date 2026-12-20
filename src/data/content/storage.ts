import { storageConcepts } from '../concepts/storage';
import { storageNotes } from '../notes/storage';
import { btreeLesson } from '../lessons/core/btree';
import { lsmLesson } from '../lessons/core/lsm';
import { bloomLesson } from '../lessons/core/bloom';
import { BouncerCardIllustration, FilingCabinetIllustration, ReceiptTrayIllustration } from '../../components/illustrations/storageIllustrations';
import { storageTopics } from '../topics/storageTopics';
import { walLesson } from '../lessons/core/wal';
import { OrderSpikeIllustration } from '../../components/illustrations/reliabilityIllustrations';
import { assembleModule } from './assemble';

export default assembleModule(storageConcepts, storageNotes, { btrees: btreeLesson, 'lsm-trees': lsmLesson, 'bloom-filters': bloomLesson, 'write-ahead-log': walLesson }, { btrees: FilingCabinetIllustration, 'lsm-trees': ReceiptTrayIllustration, 'bloom-filters': BouncerCardIllustration, 'write-ahead-log': OrderSpikeIllustration }, storageTopics);
