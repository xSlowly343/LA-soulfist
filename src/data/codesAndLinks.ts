import type {
  BuildCodeGroup,
  BuildCodeVariant,
  ExternalResource,
} from '@/types/soulfist';

/* ==========================================================================
   Проверенные ссылки на Discord-сообщения, гайды и внешние ресурсы
   ========================================================================== */

export const SA_T5_CHOICE_GUIDE_LABEL = 'Как выбрать вариант';
export const SA_T5_CHOICE_GUIDE_URL =
  'https://discord.com/channels/567277753607651338/968173313111244850/1551164258761314304';

export const SA_111_UNAVAILABLE_NOTE =
  'Для 111 код не публикуется: в рейде заметно выгоднее выбрать 222 или 333.';

/* ==========================================================================
   Единый канонический реестр 8 проверенных кодов сборок (128-символьный hex)
   ========================================================================== */

export const BUILD_CODE_RS_111: BuildCodeVariant = {
  id: 'code-rs-111',
  label: '111',
  code: 'A2FFE02B4FD158CFBCA3BB1E85D6F943DB633AB4A37BADAB0AC37C5E282A27D189B4E3DF98997452FAE9A3F72EE47FF1BA72379D8ABACA1E6C52998CBD650CFE',
  author: 'LastAzura',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1552228347491131443',
  note: 'Сборка вокруг «Абсолютной Силы» и «Небесного дао».',
};

export const BUILD_CODE_RS_222: BuildCodeVariant = {
  id: 'code-rs-222',
  label: '222',
  code: 'A843D3A5DA77B4E91C1C56A0519678ED35F1861721892009D423E25D42F7CC5CEDC34FA288B0FFF9F658560646AC6DE1D567F498F086045461A2712E91C98E1F',
  author: 'xSlowly',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1551474619519737877',
  guideLabel: 'Гайд на Inven',
  guideUrl: 'https://www.inven.co.kr/board/lostark/5344/118731',
  note: 'Двухзалповый стандарт «Излучения ки».',
};

export const BUILD_CODE_RS_333: BuildCodeVariant = {
  id: 'code-rs-333',
  label: '333',
  code: '126613AF3CB18D868B995C7B87DDE1DFA8A7EB60492C153D59A79C65A37B5B5EE268FCE6914A128B009D1D815DCECB142AE1D2FD85868AD46A9B24142A82D6C6',
  author: 'Shab_NiguRaT',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1550753061876531271',
  note: 'Скоростная сборка через «Алую хризантему» и «Тройную вспышку».',
};

export const BUILD_CODE_SA_222_WAR_FLAME: BuildCodeVariant = {
  id: 'code-eo-222-war-flame',
  label: 'Пламя войны',
  evoT5: 'war-flame',
  code: '7D14B84274C6777734A44CE612D3DF2DE9A98D704889E67374B842FCFBA5D927FA38BBC917580B7EC3AD5FBD3E501E0F21E3F27D4A0C450A9EA73F59D28FD95C',
  author: 'MoloX',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1550046754102059008',
  note: 'Стандартная полная Сноровка (30/10) без ограничения шанса крита.',
};

export const BUILD_CODE_SA_222_BOUNDLESS_POWER: BuildCodeVariant = {
  id: 'code-eo-222-boundless-power',
  label: 'Безграничная мощь',
  evoT5: 'boundless-power',
  code: 'B986D9C6F5C8BD36F0883DE1FEBAC442894D9A8F5DD71A58D394658D993567F1469E54F6F6A8260A1E1BADC452BED7BB976E870E2887BB37A6EB60374A414D58',
  author: 'MoloX',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1550046754102059008',
  note: 'Вариант под высокий суммарный КШ (110–120%+) и полукрит-распределение.',
};

export const BUILD_CODE_SA_333_WAR_FLAME: BuildCodeVariant = {
  id: 'code-eo-333-war-flame',
  label: 'Пламя войны',
  evoT5: 'war-flame',
  code: 'BD91EAED70FCC006B0E6A2B0D45C9A04375130CC42F6B188D44F9E5ACE41708E3C77D394999E4C4ABD22963DC801DEAD597480D0FE807A0564E3BD6510DF42CF',
  author: 'xSlowly',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1549808172720594944',
  guideLabel: 'Видео-гайд',
  guideUrl: 'https://www.youtube.com/watch?v=xglT0b7ZCyk',
  note: 'Полная Сноровка (30/10) под стабильный 6,75-секундный цикл Печати.',
};

export const BUILD_CODE_SA_333_BOUNDLESS_POWER: BuildCodeVariant = {
  id: 'code-eo-333-boundless-power',
  label: 'Безграничная мощь',
  evoT5: 'boundless-power',
  code: 'B7370B2976DF0B5284DEA27A80040491BF2D10014AD0D7BC220C00B110BF335E76ABFAA28B1F645BBB41B8381AB3C5BE2D3A0CC1C91604F4539BE22B7FF30230',
  author: 'xSlowly',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1552351785694531654',
  note: 'Без потери стаков от сбитий с ног; под 1–2 крит-синергии и высокие самоцветы Огня.',
};

export const BUILD_CODE_PANTHEON: BuildCodeVariant = {
  id: 'code-pantheon',
  label: 'Пантеон',
  code: '3499314F31E5F1A454918BA88E96E4AD85B3D0C882DB59E563CE134740719738B0AB8F4B3E8FA78663C522C65590D406BC8281BA81433153CD0E012346FFFA91',
  author: 'xSlowly',
  authorDiscordUrl:
    'https://discord.com/channels/567277753607651338/968173313111244850/1550040599154139136',
  note: 'Сборка под «Испытание богов» с «Властной поступью» и «Абсолютной Силой».',
};

/* ==========================================================================
   Внешние гайды и источники комьюнити
   ========================================================================== */

export const EXTERNAL_RESOURCES: ExternalResource[] = [
  {
    id: 'res-nexus',
    title: 'Гайд Nexus по Ки-мастеру',
    shortTitle: 'Nexus',
    kind: 'doc',
    sourceLabel: 'Google Docs',
    description: 'Англоязычный справочник по постреворк-сборкам, ротациям и расчётам.',
    url: 'https://docs.google.com/document/d/13eqpkeGoC35mL3M967SKQr6NvusMch4tLa95UUwyB5s/edit?tab=t.0',
  },
  {
    id: 'res-inven-board',
    title: 'Раздел Ки-мастера на Inven',
    shortTitle: 'Inven',
    kind: 'board',
    sourceLabel: 'Inven KR',
    description: 'Корейский форум класса: свежие разборы ядер, Пантеона и балансных правок.',
    url: 'https://www.inven.co.kr/board/lostark/5344',
  },
  {
    id: 'res-inven-rs222',
    title: 'Гайд RS 222 (Inven)',
    shortTitle: 'Гайд RS 222',
    kind: 'guide',
    sourceLabel: 'Inven KR',
    description: 'Подробный разбор двухзалповой ротации «Воплощения Силы» 222.',
    url: 'https://www.inven.co.kr/board/lostark/5344/118731',
  },
  {
    id: 'res-yt-sa333',
    title: 'Видео-гайд SA 333 (YouTube)',
    shortTitle: 'Видео SA 333',
    kind: 'video',
    sourceLabel: 'YouTube',
    description: 'Наглядный видеоразбор ритма «Печати Двух Начал» в «Пути Отрешения» 333.',
    url: 'https://www.youtube.com/watch?v=xglT0b7ZCyk',
  },
  {
    id: 'res-discord-t5',
    title: 'Выбор «Пламени войны» или «Безграничной мощи» (Discord)',
    shortTitle: 'Выбор Т5 в SA 222',
    kind: 'discord',
    sourceLabel: 'Discord RU',
    description: 'Сравнение двух узлов Ст. 5 Экспансии в зависимости от синергий и статов.',
    url: SA_T5_CHOICE_GUIDE_URL,
  },
];

/* ==========================================================================
   Сгруппированный реестр всех кодов для секции «Коды сборок и источники»
   ========================================================================== */

export const ALL_BUILD_CODE_GROUPS: BuildCodeGroup[] = [
  {
    id: 'rs',
    title: 'Воплощение Силы',
    subtitle: 'Готовые коды для сборок 111, 222 и 333',
    items: [
      {
        id: 'group-rs-111',
        spec: 'rs',
        core: '111',
        badge: '111',
        title: 'Воплощение Силы — 111 («Небесное дао»)',
        variants: [BUILD_CODE_RS_111],
      },
      {
        id: 'group-rs-222',
        spec: 'rs',
        core: '222',
        badge: '222',
        title: 'Воплощение Силы — 222 («Излучение ки»)',
        variants: [BUILD_CODE_RS_222],
      },
      {
        id: 'group-rs-333',
        spec: 'rs',
        core: '333',
        badge: '333',
        title: 'Воплощение Силы — 333 («Упоение мощью»)',
        variants: [BUILD_CODE_RS_333],
      },
    ],
  },
  {
    id: 'pantheon',
    title: 'Пантеон героев',
    subtitle: 'Соло-пресет для «Испытания богов»',
    items: [
      {
        id: 'group-pantheon',
        badge: 'Пантеон',
        title: 'Пантеон героев («Испытание богов»)',
        variants: [BUILD_CODE_PANTHEON],
      },
    ],
  },
  {
    id: 'eo',
    title: 'Путь Отрешения',
    subtitle: 'Оба варианта Ст. 5 Экспансии («Пламя войны» и «Безграничная мощь»)',
    items: [
      {
        id: 'group-eo-222',
        spec: 'eo',
        core: '222',
        badge: '222',
        title: 'Путь Отрешения — 222 («Сокровище отрёкшихся»)',
        variants: [BUILD_CODE_SA_222_WAR_FLAME, BUILD_CODE_SA_222_BOUNDLESS_POWER],
        choiceGuideLabel: SA_T5_CHOICE_GUIDE_LABEL,
        choiceGuideUrl: SA_T5_CHOICE_GUIDE_URL,
      },
      {
        id: 'group-eo-333',
        spec: 'eo',
        core: '333',
        badge: '333',
        title: 'Путь Отрешения — 333 («Точка равновесия»)',
        variants: [BUILD_CODE_SA_333_WAR_FLAME, BUILD_CODE_SA_333_BOUNDLESS_POWER],
      },
      {
        id: 'group-eo-111',
        spec: 'eo',
        core: '111',
        badge: '111',
        title: 'Путь Отрешения — 111 («Величие пустоты»)',
        variants: [],
        unavailableNote: SA_111_UNAVAILABLE_NOTE,
      },
    ],
  },
];
