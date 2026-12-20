import { walkthroughConcepts } from '../concepts/walkthroughs';
import { walkthroughNotes } from '../notes/walkthroughs';
import { urlShortenerLesson } from '../lessons/core/urlShortener';
import { newsFeedLesson } from '../lessons/core/newsFeed';
import { chatLesson } from '../lessons/core/chat';
import { notificationsLesson } from '../lessons/core/notifications';
import { fileStorageLesson } from '../lessons/core/fileStorage';
import { videoStreamingLesson } from '../lessons/core/videoStreaming';
import { searchLesson } from '../lessons/core/search';
import { CloakroomIllustration, LetterboxIllustration, PenFriendsIllustration, SchoolOfficeIllustration } from '../../components/illustrations/productIllustrations';
import { BookIndexIllustration, MovingBoxesIllustration, SerialStoryIllustration } from '../../components/illustrations/mediaIllustrations';
import { walkthroughsTopics } from '../topics/walkthroughsTopics';
import { assembleModule } from './assemble';

const lessons = {
  'url-shortener': urlShortenerLesson,
  'news-feed': newsFeedLesson,
  'chat-system': chatLesson,
  'notification-system': notificationsLesson,
  'file-storage': fileStorageLesson,
  'video-streaming': videoStreamingLesson,
  'search-service': searchLesson,
};

const illustrations = {
  'url-shortener': CloakroomIllustration,
  'news-feed': LetterboxIllustration,
  'chat-system': PenFriendsIllustration,
  'notification-system': SchoolOfficeIllustration,
  'file-storage': MovingBoxesIllustration,
  'video-streaming': SerialStoryIllustration,
  'search-service': BookIndexIllustration,
};

export default assembleModule(walkthroughConcepts, walkthroughNotes, lessons, illustrations, walkthroughsTopics);
