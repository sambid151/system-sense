import type { GuidedExtras } from '../../../types';

export const cachingGuided: GuidedExtras = {
  scenario: [
    { stage: 'A normal day', happens: 'A shop’s product pages are read **2,000 times a second** and edited a few times a day. The database is comfortable at about 500 queries a second.', response: 'With a **95% hit ratio**, only about 100 queries a second reach the database. The cache is what makes this load possible.' },
    { stage: 'The cache restarts empty', happens: 'Every read misses, so all 2,000 a second go to the database, four times what it can take.', response: 'Warm the popular keys before sending traffic, let only **one request per key** fetch from the database, and shed the excess while the cache fills.' },
    { stage: 'A popular key expires', happens: 'Hundreds of requests miss the same key at the same moment (a **stampede**).', response: 'One request refreshes it while the others wait or get the old value. Add some randomness to TTLs so many keys do not expire together.' },
    { stage: 'A price changes', happens: 'The cached page still shows the old price.', response: 'Write the database, then **delete the key**. A slow reader can still put the old value back just after the delete, so keep a TTL as a safety net. Checkout reads the price from the database.' },
    { stage: 'The cache goes down', happens: 'The database suddenly receives the full load again.', response: 'Plan for this: run the cache with replicas, limit how many queries reach the database, and serve a simpler page rather than failing completely.' },
  ],
  moreTables: [
    {
      title: 'Comparing eviction policies',
      columns: ['Policy', 'Evicts', 'Good when', 'Weakness'],
      rows: [
        ['LRU', 'The least recently used entry', 'Recent use predicts the next use', 'One big scan flushes the favourites'],
        ['LFU', 'The least often used entry', 'The popular set is stable', 'Yesterday’s favourites linger unless counts age'],
        ['FIFO', 'The oldest inserted entry', 'You want the simplest thing', 'Ignores how often anything is used'],
        ['Random', 'Any entry', 'Tracking use costs too much', 'Sometimes throws out a hot entry'],
      ],
    },
  ],
  simNote: 'It has one cache of at most 10 slots and 40 popular keys. There is no TTL, no writes or invalidation, and no stampede: it shows eviction only.',
};

export const consistentHashingGuided: GuidedExtras = {
  scenario: [
    { stage: 'Four cache servers', happens: 'A site serves **10,000 reads a second** with a 95% hit ratio, so about 500 a second reach the database.', response: 'Keys are placed on a ring with many virtual nodes, so each server owns about a quarter.' },
    { stage: 'A fifth server is added', happens: 'About **one fifth** of keys now belong to the new server and miss there the first time.', response: 'The hit ratio dips to roughly 76%, about 2,400 database reads a second, then recovers as the new server fills.' },
    { stage: 'The same with hash % N', happens: 'Going from 4 to 5 servers changes the owner of about **80%** of keys.', response: 'The hit ratio would fall to about 19%, around 8,100 database reads a second. This is the failure consistent hashing exists to avoid.' },
    { stage: 'A server dies', happens: 'Its keys pass to the next servers clockwise.', response: 'With one point per server, a single neighbour takes the whole share and may fail too. **Virtual nodes** spread it over all the survivors.' },
    { stage: 'One key goes viral', happens: 'A single product receives a large share of all reads.', response: 'The ring cannot split one key. Keep copies on several servers, or cache it inside the application for a few seconds.' },
  ],
  moreTables: [],
  simNote: 'It counts where 1,200 keys sit and how many change owner. Every key is equally popular, and no data is copied and no replicas are kept.',
};
