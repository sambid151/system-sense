import { coordinationConcepts } from '../concepts/coordination';
import { coordinationNotes } from '../notes/coordination';
import { failureDetectionLesson } from '../lessons/core/failureDetection';
import { leasesLesson } from '../lessons/core/leases';
import { HotelKeyIllustration, TrekCheckInIllustration } from '../../components/illustrations/coordinationIllustrations';
import { raftLesson } from '../lessons/core/raft';
import { ClassElectionIllustration } from '../../components/illustrations/agreementIllustrations';
import { assembleModule } from './assemble';

export default assembleModule(coordinationConcepts, coordinationNotes, { 'failure-detection': failureDetectionLesson, raft: raftLesson, 'leases-and-fencing': leasesLesson }, { 'failure-detection': TrekCheckInIllustration, raft: ClassElectionIllustration, 'leases-and-fencing': HotelKeyIllustration });
