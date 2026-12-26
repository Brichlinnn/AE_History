/**
 * Reader-facing umbrella terms that are not literal event titles.
 * Kept as a small read-only alias layer so title-only search remains predictable
 * while canonical queries (e.g. "Glorious Revolution") still find concrete events.
 */
export interface TopicAlias {
  phrases: string[];
  eventIds: string[];
}

export const TOPIC_ALIASES: readonly TopicAlias[] = [
  {
    phrases: ['光荣革命', 'Glorious Revolution'],
    eventIds: ['glorious-revolution', 'bill-of-rights-1689'],
  },
  {
    phrases: ['工业革命', 'Industrial Revolution'],
    eventIds: [
      'watt-separate-condenser',
      'stockton-darlington-railway-opens',
      'liverpool-manchester-railway',
      'great-exhibition',
    ],
  },
  {
    phrases: ['美国内战', '南北战争', 'American Civil War'],
    eventIds: [
      'fort-sumter',
      'first-bull-run',
      'antietam',
      'emancipation-proclamation',
      'gettysburg-battle',
      'vicksburg-surrender',
      'shermans-march',
      'lee-surrenders',
      'lincoln-assassination',
    ],
  },
  {
    phrases: ['第一次世界大战', '一战', 'World War I', 'WWI'],
    eventIds: ['uk-declares-war-1914', 'us-enters-wwi', 'armistice-1918', 'treaty-of-versailles-1919'],
  },
  {
    phrases: ['第二次世界大战', '二战', 'World War II', 'WWII'],
    eventIds: [
      'uk-declares-war-1939',
      'pearl-harbor',
      'us-declares-war-japan',
      'd-day-normandy',
      'hiroshima-atomic-bomb',
      'japanese-surrender',
      've-day',
    ],
  },
  {
    phrases: ['民权运动', 'Civil Rights Movement'],
    eventIds: [
      'brown-v-board',
      'emmett-till',
      'rosa-parks-bus-boycott',
      'montgomery-boycott-ends',
      'little-rock-nine',
      'greensboro-sit-ins',
      'march-on-washington',
      'civil-rights-act-1964',
      'voting-rights-act',
      'mlk-assassinated',
      'bristol-bus-boycott',
      'bloody-sunday-derry',
    ],
  },
  {
    phrases: ['冷战', 'Cold War'],
    eventIds: [
      'truman-doctrine',
      'marshall-plan',
      'berlin-airlift',
      'nato-founded',
      'cuban-missile-crisis',
      'korean-war-begins',
      'berlin-wall-built',
      'fall-of-saigon',
      'soviet-union-dissolved',
    ],
  },
  {
    phrases: ['反恐', '反恐战争', 'War on Terror', 'War on Terrorism'],
    eventIds: [
      'september-11-attacks',
      'us-invasion-afghanistan-2001',
      'iraq-war-2003',
      'london-bombings-2005',
      'boston-marathon-bombing',
    ],
  },
  {
    phrases: ['废除奴隶贸易', '废奴贸易', 'Abolition of the slave trade', 'Slave Trade Act 1807'],
    eventIds: ['uk-slave-trade-act-1807', 'slave-trade-ban', 'slavery-abolition-act'],
  },
  {
    phrases: ['美国独立战争', 'American Revolutionary War', 'American War of Independence'],
    eventIds: [
      'boston-tea-party',
      'common-sense',
      'declaration-independence',
      'battle-long-island',
      'battle-trenton',
      'saratoga',
      'valley-forge',
      'siege-yorktown',
      'treaty-of-paris-1783',
    ],
  },
  {
    phrases: ['阿拉斯加购买', 'Alaska Purchase'],
    eventIds: ['alaska-purchase-treaty'],
  },
  {
    phrases: ['阿拉斯加建州', 'Alaska Statehood', 'Alaska Statehood Act'],
    eventIds: ['alaska-statehood'],
  },
  {
    phrases: ['夏威夷建州', 'Hawaii Statehood', 'Hawaii Admission Act'],
    eventIds: ['hawaii-statehood'],
  },
  {
    phrases: ['珍珠港事件', '偷袭珍珠港', 'Pearl Harbor attack', 'Attack on Pearl Harbor'],
    eventIds: ['pearl-harbor'],
  },
  {
    phrases: ['夏威夷并吞', 'Annexation of Hawaii', 'Newlands Resolution'],
    eventIds: ['hawaii-annexation'],
  },
];
