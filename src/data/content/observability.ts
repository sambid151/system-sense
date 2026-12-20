import { observabilityConcepts } from '../concepts/observability';
import { observabilityNotes } from '../notes/observability';
import { percentilesLesson } from '../lessons/core/percentiles';
import { tracingLesson } from '../lessons/core/tracing';
import { sloLesson } from '../lessons/core/slo';
import { loggingLesson } from '../lessons/core/logging';
import { CarDashboardIllustration, DataPlanIllustration, GroupDinnerIllustration, ParcelTrackingIllustration } from '../../components/illustrations/observabilityIllustrations';
import { observabilityTopics } from '../topics/observabilityTopics';
import { assembleModule } from './assemble';

export default assembleModule(observabilityConcepts, observabilityNotes, { percentiles: percentilesLesson, 'distributed-tracing': tracingLesson, 'slos-and-alerting': sloLesson, 'logging-and-metrics': loggingLesson }, { percentiles: GroupDinnerIllustration, 'distributed-tracing': ParcelTrackingIllustration, 'slos-and-alerting': DataPlanIllustration, 'logging-and-metrics': CarDashboardIllustration }, observabilityTopics);
