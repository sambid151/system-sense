import { edgeConcepts } from '../concepts/edge';
import { edgeNotes } from '../notes/edge';
import { cdnLesson } from '../lessons/core/cdn';
import { dnsLesson } from '../lessons/core/dns';
import { holLesson } from '../lessons/core/holBlocking';
import { tcpLesson } from '../lessons/core/tcp';
import { httpLesson } from '../lessons/core/http';
import { tlsLesson } from '../lessons/core/tls';
import { apiGatewayLesson } from '../lessons/core/apiGateway';
import { websocketsLesson } from '../lessons/core/websockets';
import { MovedRestaurantIllustration, NewsStandIllustration, NumberedPagesIllustration, SingleLaneIllustration } from '../../components/illustrations/deliveryIllustrations';
import { CoffeeCounterIllustration, IdCardIllustration, PhoneCallIllustration, SecurityDeskIllustration } from '../../components/illustrations/frontDoorIllustrations';
import { edgeTopics } from '../topics/edgeTopics';
import { assembleModule } from './assemble';

const lessons = {
  cdns: cdnLesson,
  'dns-steering': dnsLesson,
  'head-of-line-blocking': holLesson,
  tcp: tcpLesson,
  http: httpLesson,
  tls: tlsLesson,
  'api-gateway': apiGatewayLesson,
  websockets: websocketsLesson,
};

const illustrations = {
  cdns: NewsStandIllustration,
  'dns-steering': MovedRestaurantIllustration,
  'head-of-line-blocking': SingleLaneIllustration,
  tcp: NumberedPagesIllustration,
  http: CoffeeCounterIllustration,
  tls: IdCardIllustration,
  'api-gateway': SecurityDeskIllustration,
  websockets: PhoneCallIllustration,
};

export default assembleModule(edgeConcepts, edgeNotes, lessons, illustrations, edgeTopics);
