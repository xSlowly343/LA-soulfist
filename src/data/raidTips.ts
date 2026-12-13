import type { CoreId, RaidTip, SpecId } from '@/types/soulfist';

export const RAID_TIPS: RaidTip[] = [
  {
    id: 'tip-rs-200s-budget',
    category: 'hype-management',
    specs: ['rs'],
    severity: 'essential',
    title: 'Контроль {{skill:hype-3}} и ранняя {{skill:end-hype}} на переходах фаз',
    summary:
      'Короткие прыжки босса не сжигают 200-секундный запас {{skill:hype-3}}, но перед долгой неуязвимостью (>15 сек) её выгодно прервать через {{skill:end-hype}} заранее.',
    details: [
      'Пассивный таймер списывает лишь 1 сек/сек, поэтому короткие перебежки в Акте 4 «Цитадель рока» спокойно пережидаются внутри {{skill:hype-3}}.',
      'Перед пороговыми механиками (600, 300 и 150 полос в Финале Казероса «Судный день») дожигайте остаток запаса или нажимайте {{skill:end-hype}} заранее.',
      'При 1 850 Мастерства Усталость (~10,4 сек) успевает пройти на кат-сцене, и вы встречаете уязвимого босса со свежей {{skill:hype-3}}.',
    ],
    doAction: 'Нажимайте {{skill:end-hype}} за пару секунд до длинной неуязвимости (>15–20 сек) и после второго залпа в сборке 222.',
    dontAction: 'Не уходите с остатком 20 сек {{skill:hype-3}} в долгую кат-сцену — потеряете взрывное окно сразу после неё.',
  },
  {
    id: 'tip-rs-exhaustion-spam',
    category: 'hype-management',
    specs: ['rs'],
    severity: 'essential',
    title: 'Выход из Усталости за 8,5 сек через {{skill:flash-step}} и обычные умения',
    summary:
      'Мастерство уменьшает базу Усталости до ~10,4 сек, «Безграничная Сила» режет откаты вдвое, а «Второе дыхание ки» (−3,5% за умение) сбрасывает паузу за 8–8,5 сек.',
    details: [
      'Точная база Усталости: 50 × (1 − 0,00042857 × Мастерство) — при 1 850 Мастерства это 10,36 сек.',
      'Во время Усталости оставшийся КД всех умений (кроме {{skill:sky-slash}}) сокращается на 50%, поэтому за 8 сек успевают пройти 5–7 обычных применений.',
      'Сразу прожимайте {{skill:flash-step}}, {{skill:skysplitting-fist}}, {{skill:lightning-palm}} или {{skill:bolting-crash}}, не роняя 6/6 «Адреналина» к следующей {{skill:hype-3}}.',
    ],
    doAction: 'В Усталости активно отдавайте {{skill:flash-step}}, {{skill:skysplitting-fist}} и контратаку, оставляя последний рывок на уворот.',
    dontAction: 'Не пережидайте Усталость вхолостую — иначе потеряете 6/6 «Адреналина» и лишние секунды окна.',
  },
  {
    id: 'tip-sa-air-precast',
    category: 'hype-management',
    specs: ['eo'],
    cores: ['111', '222', '333'],
    severity: 'advanced',
    title: 'Набор шэнь в воздух через {{skill:illusion-strike}} и {{skill:shadowbreaker}} на паузах',
    summary:
      'В «Пути Отрешения» шкала шэнь (до 30 000) и счётчик 5 умений сборки 333 заряжаются даже при нажатиях в пустоту — используйте каждую неуязвимость босса.',
    details: [
      'Пока босс прыгает или готовит переход, прокручивайте {{skill:illusion-strike}} (+1 588), {{skill:shadowbreaker}} (+1 191) и {{skill:celestial-palm}} (+1 262).',
      'В сборке 222 это позволяет встретить открывшегося босса с полными 30 000 шэнь и мгновенно выдать {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}.',
      'В сборке 333 вы дополнительно включаете «Священное равновесие» (5/5) и открываете окно двойной усиленной {{skill:yin-yang-palm}}.',
    ],
    doAction: 'Заряжайте шкалу шэнь через {{skill:illusion-strike}} и {{skill:shadowbreaker}} за 3–5 сек до выхода босса из неуязвимости.',
    dontAction: 'Не тратьте {{skill:yin-yang-palm}} в воздух в сборке 333 — берегите её для боя.',
  },
  {
    id: 'tip-rs111-bomb-timing',
    category: 'burst-windows',
    specs: ['rs'],
    cores: ['111'],
    severity: 'essential',
    title: 'Тайминг {{skill:world-decimation}} и {{skill:falling-sun}} в сборке 111',
    summary:
      'Промах {{skill:world-decimation}} резко бьёт по урону 111: отдавайте её сразу после входа в {{skill:hype-3}}, сверив полосы здоровья и щиты босса.',
    details: [
      'Ядро «Совершенный приём» ускоряет {{skill:world-decimation}} на +20% и режет входящий урон на 30%, но не защищает от захватов и откидываний.',
      'На щитовых фазах Акта 4 дождитесь появления щита и сигнала поддержки на бафф и атропину, после чего жмите {{skill:hype-3}} и {{skill:world-decimation}}.',
      'Всегда активируйте {{skill:hype-3}} перед {{skill:falling-sun}}, иначе не сработает срез КД с 300 до 216 сек.',
    ],
    doAction: 'Набирайте 6/6 «Адреналина», обновляйте синергию {{skill:flash-step}}, затем жмите {{skill:hype-3}} и {{skill:world-decimation}} в подтверждённое окно.',
    dontAction: 'Не сдавайте {{skill:world-decimation}} за 15–20 полос до скриптового телепорта босса.',
  },
  {
    id: 'tip-rs222-flash-procs',
    category: 'burst-windows',
    specs: ['rs'],
    cores: ['222'],
    severity: 'advanced',
    title: 'Срез −3,0 сек КД для {{skill:heavenly-spiral-palm}}, {{skill:energy-blast}} и {{skill:tempest-blast}} в 222',
    summary:
      'В «Излучении ки» каждое обычное умение (включая каждый рывок {{skill:flash-step}}) срезает 0,5 сек КД главным лучам Силы.',
    details: [
      'Сначала отправьте на перезарядку {{skill:heavenly-spiral-palm}}, {{skill:force-orb}}, {{skill:energy-blast}} и {{skill:tempest-blast}}.',
      'Сразу после первого залпа вплетите {{skill:yin-yang-palm}}, {{skill:skysplitting-fist}}, три рывка {{skill:flash-step}} и {{skill:bolting-crash}} — ровно −3,0 сек КД и полная шкала ки.',
      'Проверьте, что на {{skill:energy-blast}} стоит трипод 2-го уровня «Высвобождение ки» ради +12% от Звезды 14 оч.',
    ],
    doAction: 'Сначала поставьте на откат все лучи, затем вплетите 6 обычных нажатий ради второго залпа через ~11 сек.',
    dontAction: 'Не тратьте {{skill:skysplitting-fist}} и {{skill:yin-yang-palm}} до первого залпа лучей — срез −0,5 сек пропадёт впустую.',
  },
  {
    id: 'tip-sa222-pure-burst-chain',
    category: 'burst-windows',
    specs: ['eo'],
    cores: ['222'],
    severity: 'essential',
    title: 'Слитный залп {{skill:supreme-technique}}, {{skill:supreme-palm}}, {{skill:supreme-godfist}} без вставок в 222',
    summary:
      'Эффект «Сокровище отрёкшихся» режет урон обычных умений на 80% до сдачи {{skill:supreme-godfist}} — отдавайте всю серию подряд за 1,5 сек.',
    details: [
      'Копите полные 30 000 шэнь (3 сегмента) быстрыми {{skill:skysplitting-fist}}, {{skill:yin-yang-palm}}, {{skill:merciless-pummel}} и {{skill:rule-the-world}}, чтобы «Воля на кончиках пальцев» дала +12,5% всей серии.',
      'Как только шкала полная, жмите {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}} единой серией без единого обычного умения между ними.',
      'Три удара отступника срежут 9,0 сек КД обычным умениям и 12,0 сек {{skill:rule-the-world}} — новый круг начнётся без паузы.',
    ],
    doAction: 'Доводите шкалу до 30 000 шэнь, обновляйте {{skill:flash-step}} и сдавайте всю серию отступника за 1,5 сек.',
    dontAction: 'Не вставляйте {{skill:skysplitting-fist}} или {{skill:yin-yang-palm}} между ударами отступника — потеряете 80% их урона.',
  },
  {
    id: 'tip-sa333-seal-first',
    category: 'burst-windows',
    specs: ['eo'],
    cores: ['333'],
    severity: 'essential',
    title: 'В сборке 333 отдавайте {{skill:yin-yang-palm}} за 0,7 сек ДО {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}',
    summary:
      'Правильный порядок даёт 3 усиленные {{skill:yin-yang-palm}} за один оборот 30 000 шэнь и постоянное действие «Новой гармонии» (+17% ударам отступника).',
    details: [
      'Когда {{skill:yin-yang-palm}} бьёт первой, она включает 12-секундную «Новую гармонию» (+17%) и уходит на полный КД (~16,5 сек).',
      'Через 0,7 сек {{skill:supreme-technique}} или {{skill:supreme-palm}} режет полный откат {{skill:yin-yang-palm}} до 6,75 сек (−3,0 сек и −50%) и заряжает следующую Печать на +35% или +52,5%.',
      'После паузы босса с 30 000 шэнь сдайте {{skill:supreme-technique}}, {{skill:yin-yang-palm}}, затем {{skill:supreme-palm}} и {{skill:supreme-godfist}} подряд — двойной срез откатит вторую Печать за 3,5 сек.',
    ],
    doAction: 'Всегда нажимайте {{skill:yin-yang-palm}} сразу ПЕРЕД ударом отступника, держа 1 800+ Сноровки и «Изнурительные тренировки» 2/2.',
    dontAction: 'Не сдавайте {{skill:supreme-technique}} впустую, пока {{skill:yin-yang-palm}} уже готова и не на откате — потеряете главный срез КД.',
  },
  {
    id: 'tip-stagger-destruction',
    category: 'stagger-destruction',
    specs: ['rs', 'eo'],
    severity: 'essential',
    title: 'Изнурение и разрушение через {{skill:energy-blast}}, {{skill:tempest-blast}} и {{skill:crippling-barrier}}',
    summary:
      'Ки-мастер уверенно закрывает проверки изнурения и разрушения — важно знать ключевые навыки и замену под тяжёлые фазы.',
    details: [
      'В «Воплощении Силы» больше всего изнурения дают {{skill:energy-blast}} (высокое), {{skill:tempest-blast}} (средне-высокое), {{skill:force-orb}} и {{skill:bolting-crash}} с руной «Ульд».',
      'На жёстких проверках изнурения в «Пути Отрешения» замените {{skill:illusion-strike}} или {{skill:shadowbreaker}} на {{skill:crippling-barrier}} с руной «Фехе» (+30% изнурения).',
      'По разрушению 2 ур. несут {{skill:heavenly-spiral-palm}}, {{skill:energy-blast}}, {{skill:skysplitting-fist}}, {{skill:celestial-palm}}, {{skill:sky-slash}} и {{skill:rule-the-world}} (а {{skill:world-decimation}} — 3 ур.).',
    ],
    doAction: 'Держите «Ульд» на контратаке, а для тяжёлых проверок изнурения в «Пути Отрешения» подготовьте раскладку с {{skill:crippling-barrier}}.',
    dontAction: 'Не входите в проверку изнурения без отката {{skill:energy-blast}} и {{skill:tempest-blast}}, если порог механики уже рядом.',
  },
  {
    id: 'tip-counter-flash-step',
    category: 'counters-survival',
    specs: ['rs', 'eo'],
    severity: 'essential',
    title: 'Выбор между {{skill:bolting-crash}} и {{skill:lightning-palm}} и запасной рывок {{skill:flash-step}}',
    summary:
      '{{skill:bolting-crash}} даёт двойную контратаку с защитой от ошеломления, {{skill:lightning-palm}} ускоряет разгон «Адреналина», а 3-й рывок {{skill:flash-step}} спасает от смертельных зон.',
    details: [
      'У {{skill:bolting-crash}} оба удара контратакуют и защищены триподом «Закалка» от мелких тычков босса.',
      '{{skill:lightning-palm}} срабатывает быстрее (0,4 сек) и популярно в 111 и 333 «Воплощения Силы», но не имеет защиты от ошеломления.',
      'Не тратьте все три заряда {{skill:flash-step}} только на сближение — последний рывок держите на выход из опасных кругов.',
    ],
    doAction: 'Используйте 1–2 рывка {{skill:flash-step}} для синергии +6% и позиции, сохраняя 3-й заряд на экстренный отскок.',
    dontAction: 'Не сливайте контратаку в обычную ротацию за пару секунд до предсказуемого синего окна босса.',
  },
  {
    id: 'tip-sa-sacred-shield-tank',
    category: 'counters-survival',
    specs: ['eo'],
    cores: ['111', '222', '333'],
    severity: 'advanced',
    title: 'Танкование «Сакральным щитом» на {{skill:supreme-technique}}, {{skill:supreme-palm}} и {{skill:supreme-godfist}}',
    summary:
      'Во время всех трёх ударов отступника действует «Сакральный щит» (−50% получаемого урона), а в 222 («Корона для монаха») добавляется защита от контроля.',
    details: [
      'Не прерывайте серию на каждом неопасном круге — продавливайте {{skill:supreme-godfist}} под −50% входящего урона и щитом поддержки.',
      'В сборке 222 Звезда 10 оч. защищает от оглушений, оледенения и страха во время всей серии Отрешения.',
      'Помните: «Сакральный щит» не спасает от смертельных механик, падений с арены и захватов босса.',
    ],
    doAction: 'Уверенно дожимайте {{skill:supreme-godfist}} сквозь обычные атаки босса, опираясь на «Сакральный щит».',
    dontAction: 'Не пытайтесь пережить «Сакральным щитом» откидывания за край арены и смертельные дебаффы.',
  },
  {
    id: 'tip-mistake-energy-release',
    category: 'common-mistakes',
    specs: ['rs', 'eo'],
    severity: 'mistake',
    title: 'Ошибка №1: ронять синергию +6% на {{skill:flash-step}} после удаления {{skill:energy-release}}',
    summary:
      'Умение {{skill:energy-release}} удалено навсегда; вместо него добавлена {{skill:heavenly-spiral-palm}}, а партийная синергия +6% переехала на {{skill:flash-step}}.',
    details: [
      'Весь урон прежнего личного баффа перенесён в базовый урон умений, поэтому ротация больше не привязана к 6-секундному окну баффа.',
      'Если забыть трипод «Мантра помощи» на {{skill:flash-step}}, вся группа теряет постоянные +6% урона.',
    ],
    doAction: 'Обновляйте синергию {{skill:flash-step}} перед входом в {{skill:hype-3}} и перед серией Отрешения.',
    dontAction: 'Не опирайтесь на старые гайды со схемой вокруг удалённой {{skill:energy-release}}.',
  },
  {
    id: 'tip-mistake-wealth-sa',
    category: 'common-mistakes',
    specs: ['eo'],
    severity: 'mistake',
    title: 'Ошибка №2: ставить руну «Эйге» на {{skill:skysplitting-fist}} или {{skill:yin-yang-palm}} в «Пути Отрешения»',
    summary:
      'Набор энергии шэнь (шкала 30 000) зависит только от базового восстановления ки обычных умений — руна «Эйге» даёт ровно 0% пользы.',
    details: [
      'Ни триподы на доп. восстановление ки, ни руна «Эйге» не прибавляют ни единицы энергии шэнь.',
      'Ставьте на {{skill:skysplitting-fist}}, {{skill:yin-yang-palm}} и {{skill:merciless-pummel}} руны «Агель», а на быстрые умения — «Рейде», «Джар», «Раш» и «Ульд».',
    ],
    doAction: 'Уберите все руны «Эйге» в «Пути Отрешения» и поставьте скоростные и боевые руны.',
    dontAction: 'Не носите «Эйге» по привычке со старой ветки «Медитация».',
  },
  {
    id: 'tip-mistake-rs333-charges',
    category: 'common-mistakes',
    specs: ['rs'],
    cores: ['333'],
    severity: 'mistake',
    title: 'Ошибка №3: простой на 2/2 зарядах {{skill:energy-bullet}} и поздняя {{skill:force-orb}} в 333',
    summary:
      'В «Упоении мощью» простой {{skill:energy-bullet}} на 2/2 зарядах лишает вас продления {{skill:hype-3}} (+3 сек), а {{skill:force-orb}} всегда должна вставать на КД первой.',
    details: [
      'Каждое попадание {{skill:energy-bullet}} с триподом «Транс» (1-1-1) возвращает +3 сек запаса {{skill:hype-3}} и снимает 0,4 сек КД {{skill:flash-step}}.',
      'Если нажать {{skill:force-orb}} после второго Умения Силы, срез −1,5 сек от «Предназначения» сгорит впустую, и вы не успеете 4 хризантемы за окно.',
      'В Прогрессе Ст. 2 для всех трёх сборок «Воплощения Силы» берите «Пылающие звезды» 3/3 под {{skill:sky-slash}} (+75% урона в 3-й ступени).',
    ],
    doAction: 'Всегда открывайте окно {{skill:hype-3}} связкой {{skill:force-orb}}, затем {{skill:energy-bullet}}, и не держите оба заряда полными.',
    dontAction: 'Не простаивайте на 2/2 зарядах {{skill:energy-bullet}} и не пропускайте Т1 «Быстрая подготовка» на {{skill:force-orb}}.',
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
