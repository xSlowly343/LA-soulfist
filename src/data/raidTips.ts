import type { CoreId, RaidTip, SpecId } from '@/types/soulfist';

export const RAID_TIPS: RaidTip[] = [
  {
    id: 'tip-rs-200s-budget',
    category: 'hype-management',
    specs: ['rs'],
    severity: 'essential',
    title: 'Контроль {{skill:hype-3}} и ранняя {{skill:end-hype}} на фазах рейдов',
    summary:
      'Короткие прыжки босса не сжигают 200-секундный запас {{skill:hype-3}}, но перед паузой от 15 с её выгодно отменить через {{skill:end-hype}} заранее.',
    details: [
      'Дожигайте запас или жмите {{skill:end-hype}} перед фазами: Серка — х180/х90 (В1) и х270/х240/х120 (В2); Собор — х100 (В1) и 3:10 по таймеру (В2); Белгардин — х190 (В1) и х355/х315 (В2).',
      'Трюк ветеранов: отменяйте {{skill:end-hype}} внутри 74 с интермиссии Белгардина В2 и на 204 с внутри паузы Собора В2 — Усталость пройдёт в неуязвимости.',
      'При 1 850 Мастерства Усталость длится ~10,4 с, и вы встречаете уязвимого босса со свежей {{skill:hype-3}}.',
    ],
    doAction:
      'Жмите {{skill:end-hype}} за 2–3 с до долгой паузы, а на Белгардине В2 и Соборе В2 — прямо внутри интермиссии.',
    dontAction:
      'Не уходите с остатком 20 с {{skill:hype-3}} в долгую фазу — потеряете окно сразу после неё.',
  },
  {
    id: 'tip-rs-exhaustion-spam',
    category: 'hype-management',
    specs: ['rs'],
    severity: 'essential',
    title: 'Выход из Усталости за 8,5 с через {{skill:flash-step}} и обычные умения',
    summary:
      'Мастерство режет базу Усталости до ~10,4 с, «Безграничная Сила» делит откаты пополам, а «Второе дыхание ки» (−3,5% за умение) сбрасывает паузу за 8–8,5 с.',
    details: [
      'Точная база Усталости: 50 × (1 − 0,00042857 × Мастерство) — при 1 850 Мастерства это 10,36 с.',
      'Во время Усталости оставшийся КД умений (кроме {{skill:sky-slash}}) режется на 50% — за 8 с проходят 5–7 нажатий.',
      'Сразу жмите {{skill:flash-step}}, {{skill:skysplitting-fist}}, {{skill:lightning-palm}} или {{skill:bolting-crash}}, удерживая 6/6 «Адреналина» к следующей {{skill:hype-3}}.',
    ],
    doAction:
      'В Усталости отдавайте {{skill:flash-step}}, {{skill:skysplitting-fist}} и контратаку, оставляя 3-й рывок на уворот.',
    dontAction:
      'Не пережидайте Усталость вхолостую — уроните 6/6 «Адреналина» и потеряете секунды окна.',
  },
  {
    id: 'tip-sa-air-precast',
    category: 'hype-management',
    specs: ['eo'],
    cores: ['111', '222', '333'],
    severity: 'advanced',
    title: 'Набор шэнь в воздух через {{skill:illusion-strike}} и {{skill:shadowbreaker}} на паузах',
    summary:
      'В «Пути Отрешения» шкала шэнь (до 30 000) и счётчик 5 умений сборки 333 заряжаются даже в пустоту — используйте каждую неуязвимость.',
    details: [
      'Пока босс на переходе, прокручивайте {{skill:illusion-strike}} (+1 588), {{skill:shadowbreaker}} (+1 191) и {{skill:celestial-palm}} (+1 262).',
      'В 222 вы встречаете открывшегося босса с 30 000 шэнь и сразу отдаёте {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}.',
      'В 333 дополнительно заряжается «Священное равновесие» (5/5) под двойную усиленную {{skill:yin-yang-palm}}.',
    ],
    doAction:
      'Добирайте шкалу через {{skill:illusion-strike}} и {{skill:shadowbreaker}} за 3–5 с до выхода босса из неуязвимости.',
    dontAction: 'Не тратьте {{skill:yin-yang-palm}} в воздух в сборке 333 — берегите её для боя.',
  },
  {
    id: 'tip-ardopin-prestack',
    category: 'burst-windows',
    specs: ['rs', 'eo'],
    severity: 'essential',
    title: '«Ардопин-Х» {{skill:ardopin-x}} (10 с) и предпул «Адреналина»',
    summary:
      '{{skill:ardopin-x}} снимает 25% ХП ради +30% АТК и +20% скорости на 10 с (3 заряда на бой) — готовьте стаки «Адреналина» ещё до старта.',
    details: [
      'До старта боя разгоняйте 5–6 стаков «Адреналина» через {{skill:flash-step}}, чтобы первый залп сразу вышел на полный урон.',
      'Пейте {{skill:ardopin-x}} строго под баффы поддержки и Фугасную гранату, когда босс гарантированно стоит полные 10 с.',
      'В «Пути Отрешения» не тратьте {{skill:ardopin-x}} на {{skill:decimation-ray}} — сдавайте Пробуждение на 13–19 с после окна ради нового цикла шэнь.',
    ],
    doAction:
      'Набирайте 5–6 стаков {{skill:flash-step}} до старта и пейте {{skill:ardopin-x}} только в подтверждённое 10-секундное окно.',
    dontAction:
      'Не тратьте {{skill:ardopin-x}} без баффов поддержки и не вкладывайте его в {{skill:decimation-ray}}.',
  },
  {
    id: 'tip-rs111-bomb-timing',
    category: 'burst-windows',
    specs: ['rs'],
    cores: ['111'],
    severity: 'essential',
    title: 'Тайминг {{skill:ardopin-x}} под {{skill:world-decimation}} и отдельно {{skill:falling-sun}} в 111',
    summary:
      'Пейте {{skill:ardopin-x}} под конец прокаста {{skill:world-decimation}} (за 0,6 с до взрыва), чтобы усилить и сферу, и ~9,4 с последующих умений; {{skill:falling-sun}} зельем не усиливается.',
    details: [
      'Урон {{skill:world-decimation}} считается в момент взрыва (~3,6 с с ускорением «Совершенного приёма»): приём {{skill:ardopin-x}} в полёте сферы экономит ~3 с зелья на {{skill:sky-slash}}, {{skill:heavenly-spiral-palm}}, {{skill:energy-blast}} и повторный залп.',
      '{{skill:falling-sun}} получает 0% от {{skill:ardopin-x}} и обычных баффов поддержки (усиливает только Т-умение поддержки); жмите её в {{skill:hype-3}} лишь ради среза КД с 300 до 216 с.',
      'Ядро режет входящий урон на 30% во время броска, но не спасает от захватов и откидываний — сверяйте пороги полос ХП.',
    ],
    doAction:
      'Входите в {{skill:hype-3}}, бросайте {{skill:world-decimation}}, пейте {{skill:ardopin-x}} под конец её прокаста и сразу вливайте {{skill:sky-slash}} и {{skill:heavenly-spiral-palm}}.',
    dontAction:
      'Не жмите {{skill:ardopin-x}} под {{skill:falling-sun}} и не бросайте {{skill:world-decimation}} перед близким переходом босса.',
  },
  {
    id: 'tip-rs222-flash-procs',
    category: 'burst-windows',
    specs: ['rs'],
    cores: ['222'],
    severity: 'advanced',
    title: 'Срез −3,0 с КД для {{skill:heavenly-spiral-palm}}, {{skill:energy-blast}} и {{skill:tempest-blast}} в 222',
    summary:
      'В «Излучении ки» каждое обычное умение (включая каждый рывок {{skill:flash-step}}) срезает 0,5 с КД главным лучам Силы.',
    details: [
      'Сначала отправьте на перезарядку {{skill:heavenly-spiral-palm}}, {{skill:force-orb}}, {{skill:energy-blast}} и {{skill:tempest-blast}}.',
      'Сразу после первого залпа вплетите {{skill:yin-yang-palm}}, {{skill:skysplitting-fist}}, три рывка {{skill:flash-step}} и {{skill:bolting-crash}} — ровно −3,0 с КД и полная шкала ки.',
      'Проверьте на {{skill:energy-blast}} трипод 2-го уровня «Высвобождение ки» ради +12% от Звезды 14 оч.',
    ],
    doAction:
      'Сначала поставьте на откат все лучи, затем вплетите 6 обычных нажатий ради второго залпа через ~11 с.',
    dontAction:
      'Не тратьте {{skill:skysplitting-fist}} и {{skill:yin-yang-palm}} до первого залпа лучей — срез −0,5 с пропадёт впустую.',
  },
  {
    id: 'tip-sa222-pure-burst-chain',
    category: 'burst-windows',
    specs: ['eo'],
    cores: ['222'],
    severity: 'essential',
    title: 'Слитный залп {{skill:supreme-technique}}, {{skill:supreme-palm}}, {{skill:supreme-godfist}} без вставок в 222',
    summary:
      '«Сокровище отрёкшихся» режет урон обычных умений на 80% до сдачи {{skill:supreme-godfist}} — отдавайте всю серию подряд за 1,5 с.',
    details: [
      'Копите 30 000 шэнь (3 сегмента) через {{skill:skysplitting-fist}}, {{skill:yin-yang-palm}}, {{skill:merciless-pummel}} и {{skill:rule-the-world}}, чтобы «Воля на кончиках пальцев» дала +12,5%.',
      'На полной шкале жмите {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}} подряд без единого обычного умения между ними.',
      'Три удара отступника срежут 9,0 с КД обычным умениям и 12,0 с {{skill:rule-the-world}} — новый круг начнётся без паузы.',
    ],
    doAction:
      'Доводите шкалу до 30 000 шэнь, обновляйте {{skill:flash-step}} и сдавайте серию отступника за 1,5 с.',
    dontAction:
      'Не вставляйте {{skill:skysplitting-fist}} или {{skill:yin-yang-palm}} между ударами отступника — потеряете 80% их урона.',
  },
  {
    id: 'tip-sa333-seal-first',
    category: 'burst-windows',
    specs: ['eo'],
    cores: ['333'],
    severity: 'essential',
    title: 'В 333 отдавайте {{skill:yin-yang-palm}} за 0,7 с ДО {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}',
    summary:
      'Правильный порядок даёт 3 усиленные {{skill:yin-yang-palm}} за оборот 30 000 шэнь и постоянную «Новую гармонию» (+17% ударам отступника).',
    details: [
      '{{skill:yin-yang-palm}} включает 12-секундную «Новую гармонию» (+17%) и уходит на полный КД (~16,5 с).',
      'Через 0,7 с {{skill:supreme-technique}} или {{skill:supreme-palm}} режет откат {{skill:yin-yang-palm}} до 6,75 с (−3,0 с и −50%) и заряжает следующую Печать на +35% или +52,5%.',
      'После паузы с 30 000 шэнь сдайте {{skill:supreme-technique}}, {{skill:yin-yang-palm}}, затем {{skill:supreme-palm}} и {{skill:supreme-godfist}} — двойной срез откатит вторую Печать за 3,5 с.',
    ],
    doAction:
      'Жмите {{skill:yin-yang-palm}} сразу перед ударом отступника при 1 800+ Сноровки и «Изнурительных тренировках» 2/2.',
    dontAction:
      'Не сдавайте {{skill:supreme-technique}}, пока {{skill:yin-yang-palm}} не на откате — потеряете главный срез КД.',
  },
  {
    id: 'tip-eo-hyper-and-333-counter',
    category: 'burst-windows',
    specs: ['eo'],
    severity: 'advanced',
    title: 'Тайминг {{skill:supernova-purgation-ray}} и выбор контратаки в 333',
    summary:
      '{{skill:supernova-purgation-ray}} получает усиление только от Т-умения поддержки (0% от {{skill:ardopin-x}} и гранат), а в 333 быстрая {{skill:bolting-crash}} ускоряет {{skill:yin-yang-palm}}.',
    details: [
      'На Белгардине В1 (х300) жмите {{skill:supernova-purgation-ray}} на х58–х66 за 6 с до {{skill:ardopin-x}}, чтобы пропустить 44-секундную фазу.',
      'На Белгардине В2 (х400) не нажимайте {{skill:supernova-purgation-ray}} ниже х25 — босс умрёт до конца луча.',
      'В сборке 333 {{skill:bolting-crash}} (12 с) даёт больше циклов {{skill:yin-yang-palm}}, чем {{skill:lightning-palm}} (16 с).',
    ],
    doAction:
      'Согласуйте {{skill:supernova-purgation-ray}} с Т-умением поддержки за 6 с до {{skill:ardopin-x}}, а в 333 выбирайте {{skill:bolting-crash}}.',
    dontAction:
      'Не сдавайте {{skill:supernova-purgation-ray}} под {{skill:ardopin-x}} и не тратьте его ниже х25 на Белгардине В2.',
  },
  {
    id: 'tip-stagger-destruction',
    category: 'stagger-destruction',
    specs: ['rs', 'eo'],
    severity: 'essential',
    title: 'Изнурение и разрушение через {{skill:energy-blast}}, {{skill:tempest-blast}} и {{skill:crippling-barrier}}',
    summary:
      'Ки-мастер уверенно закрывает проверки изнурения и разрушения — держите ключевые навыки и замену под тяжёлые фазы.',
    details: [
      'В «Воплощении Силы» больше всего изнурения дают {{skill:energy-blast}} (высокое), {{skill:tempest-blast}} (средне-высокое), {{skill:force-orb}} и {{skill:bolting-crash}} с руной «Ульд».',
      'На жёстких проверках в «Пути Отрешения» замените {{skill:illusion-strike}} или {{skill:shadowbreaker}} на {{skill:crippling-barrier}} с руной «Фехе» (+30% изнурения).',
      'Разрушение 2 ур. несут {{skill:heavenly-spiral-palm}}, {{skill:energy-blast}}, {{skill:skysplitting-fist}}, {{skill:celestial-palm}}, {{skill:sky-slash}} и {{skill:rule-the-world}} ({{skill:world-decimation}} — 3 ур.).',
    ],
    doAction:
      'Держите «Ульд» на контратаке, а под тяжёлые проверки в «Пути Отрешения» подготовьте раскладку с {{skill:crippling-barrier}}.',
    dontAction:
      'Не входите в проверку изнурения без отката {{skill:energy-blast}} и {{skill:tempest-blast}}, если порог уже рядом.',
  },
  {
    id: 'tip-counter-flash-step',
    category: 'counters-survival',
    specs: ['rs', 'eo'],
    severity: 'essential',
    title: 'Выбор между {{skill:bolting-crash}} и {{skill:lightning-palm}} и запасной рывок {{skill:flash-step}}',
    summary:
      '{{skill:bolting-crash}} даёт двойную контратаку с защитой от ошеломления, {{skill:lightning-palm}} ускоряет разгон, а 3-й рывок {{skill:flash-step}} спасает от смертельных зон.',
    details: [
      'У {{skill:bolting-crash}} оба удара контратакуют и защищены триподом «Монашеская стойкость» от мелких тычков босса.',
      '{{skill:lightning-palm}} срабатывает быстрее (0,4 с) и удобно в 111 и 333 «Воплощения Силы», но без защиты от ошеломления.',
      'Не тратьте все три заряда {{skill:flash-step}} только на сближение — последний рывок держите на выход из опасных кругов.',
    ],
    doAction:
      'Тратьте 1–2 рывка {{skill:flash-step}} на синергию +6% и позицию, оставляя 3-й заряд на экстренный отскок.',
    dontAction:
      'Не сливайте контратаку в обычную ротацию за пару секунд до синего окна босса.',
  },
  {
    id: 'tip-ardopin-safety-traps',
    category: 'counters-survival',
    specs: ['rs', 'eo'],
    severity: 'advanced',
    title: 'Безопасность под «Ардопином-Х» {{skill:ardopin-x}} и фазовые ловушки',
    summary:
      '{{skill:ardopin-x}} снимает 25% ХП, а ложные окна на Серке и разный финал Белгардина легко сжигают заряд впустую.',
    details: [
      'Серка В2 (Кошмарный): «Печать» режет ХП на −70% — пейте {{skill:ardopin-x}} строго под активными щитами поддержки.',
      'Серка В1 (х300): на х90 есть ложная щель 1–3 с перед переходом — не отдавайте туда {{skill:ardopin-x}} и главный залп.',
      'Белгардин В2 (х400): около х90 в Героическом начинается пауза 15 с, а в Кошмарном — главное финальное окно под {{skill:ardopin-x}}.',
    ],
    doAction:
      'Ждите щиты поддержки перед {{skill:ardopin-x}} на Серке В2 и проверяйте режим сложности к х90 Белгардина В2.',
    dontAction:
      'Не пейте {{skill:ardopin-x}} без щитов под «Печатью» и не ловитесь на ложную щель х90 Серки В1.',
  },
  {
    id: 'tip-sa-sacred-shield-tank',
    category: 'counters-survival',
    specs: ['eo'],
    cores: ['111', '222', '333'],
    severity: 'advanced',
    title: 'Танкование «Сакральным щитом» на {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}',
    summary:
      'Во время всех трёх ударов отступника действует «Сакральный щит» (−50% урона), а в 222 («Корона для монаха») добавляется защита от контроля.',
    details: [
      'Не прерывайте серию на мелких кругах — продавливайте {{skill:supreme-godfist}} под −50% входящего урона и щитом поддержки.',
      'В 222 Звезда 10 оч. защищает от оглушений, оледенения и страха во время всей серии Отрешения.',
      '«Сакральный щит» не спасает от смертельных механик, падений с арены и захватов босса.',
    ],
    doAction:
      'Уверенно дожимайте {{skill:supreme-godfist}} сквозь обычные атаки босса, опираясь на «Сакральный щит».',
    dontAction:
      'Не танкуйте «Сакральным щитом» откидывания за край арены и смертельные дебаффы.',
  },
  {
    id: 'tip-mistake-ardopin-hyper',
    category: 'common-mistakes',
    specs: ['rs', 'eo'],
    severity: 'mistake',
    title: 'Ошибка: сдавать «Ардопин-Х» {{skill:ardopin-x}} под Гиперпробуждение',
    summary:
      '{{skill:falling-sun}} и {{skill:supernova-purgation-ray}} получают 0% от {{skill:ardopin-x}}, обычных баффов поддержки и Фугасной гранаты.',
    details: [
      'Трата заряда {{skill:ardopin-x}} на Гиперпробуждение сжигает 10-секундное окно впустую и срезает до 6–10% итогового урона.',
      'Гиперпробуждение усиливает только Т-умение поддержки — берегите {{skill:ardopin-x}} под {{skill:world-decimation}}, {{skill:sky-slash}}, {{skill:heavenly-spiral-palm}} или серию Отрешения.',
    ],
    doAction:
      'Сдавайте {{skill:falling-sun}} и {{skill:supernova-purgation-ray}} вне окна {{skill:ardopin-x}}, под Т-умение поддержки.',
    dontAction:
      'Не пейте {{skill:ardopin-x}} ради Гиперпробуждения — заряд уйдёт с нулевой прибавкой.',
  },
  {
    id: 'tip-mistake-energy-release',
    category: 'common-mistakes',
    specs: ['rs', 'eo'],
    severity: 'mistake',
    title: 'Ошибка: ронять синергию +6% на {{skill:flash-step}} после удаления {{skill:energy-release}}',
    summary:
      '{{skill:energy-release}} удалена навсегда; вместо неё добавлена {{skill:heavenly-spiral-palm}}, а партийная синергия +6% переехала на {{skill:flash-step}}.',
    details: [
      'Весь урон прежнего личного баффа перенесён в базу умений — ротация больше не привязана к 6-секундному окну баффа.',
      'Без трипода «Мантра помощи» на {{skill:flash-step}} вся группа теряет постоянные +6% урона.',
    ],
    doAction:
      'Обновляйте синергию {{skill:flash-step}} перед входом в {{skill:hype-3}} и перед серией Отрешения.',
    dontAction: 'Не опирайтесь на старые схемы вокруг удалённой {{skill:energy-release}}.',
  },
  {
    id: 'tip-mistake-wealth-sa',
    category: 'common-mistakes',
    specs: ['eo'],
    severity: 'mistake',
    title: 'Ошибка: ставить руну «Эйге» на {{skill:skysplitting-fist}} или {{skill:yin-yang-palm}} в «Пути Отрешения»',
    summary:
      'Набор энергии шэнь (шкала 30 000) зависит только от базового восстановления ки — руна «Эйге» даёт ровно 0% пользы.',
    details: [
      'Ни триподы на доп. ки, ни руна «Эйге» не прибавляют ни единицы энергии шэнь.',
      'Ставьте на {{skill:skysplitting-fist}}, {{skill:yin-yang-palm}} и {{skill:merciless-pummel}} руны «Агель», а на быстрые умения — «Рейде», «Джар», «Раш» и «Ульд».',
    ],
    doAction:
      'Уберите все руны «Эйге» в «Пути Отрешения» и поставьте скоростные и боевые руны.',
    dontAction: 'Не носите «Эйге» по привычке со старой ветки «Медитация».',
  },
  {
    id: 'tip-mistake-rs333-charges',
    category: 'common-mistakes',
    specs: ['rs'],
    cores: ['333'],
    severity: 'mistake',
    title: 'Ошибка: простой на 2/2 зарядах {{skill:energy-bullet}} и поздняя {{skill:force-orb}} в 333',
    summary:
      'В «Упоении мощью» простой {{skill:energy-bullet}} на 2/2 лишает продления {{skill:hype-3}} (+3 с), а {{skill:force-orb}} всегда должна вставать на КД первой.',
    details: [
      'Каждое попадание {{skill:energy-bullet}} с триподом «Транс» (1-1-1) возвращает +3 с запаса {{skill:hype-3}} и режет 0,4 с КД {{skill:flash-step}}.',
      'Если нажать {{skill:force-orb}} после второго Умения Силы, срез −1,5 с от «Предназначения» сгорит, и вы не успеете 4 хризантемы.',
      'В Прогрессе Ст. 2 для всех сборок «Воплощения Силы» берите «Пылающие звезды» 3/3 под {{skill:sky-slash}} (+75% урона в 3-й ступени).',
    ],
    doAction:
      'Открывайте окно {{skill:hype-3}} связкой {{skill:force-orb}}, затем {{skill:energy-bullet}}, и не держите оба заряда полными.',
    dontAction:
      'Не простаивайте на 2/2 зарядах {{skill:energy-bullet}} и не пропускайте Т1 «Быстрая подготовка» на {{skill:force-orb}}.',
  },
];

export function getRaidTips(spec: SpecId, core?: CoreId): RaidTip[] {
  return RAID_TIPS.filter((tip) => {
    if (!tip.specs.includes(spec)) return false;
    if (core && tip.cores && tip.cores.length > 0 && !tip.cores.includes(core)) {
      return false;
    }
    return true;
  });
}
