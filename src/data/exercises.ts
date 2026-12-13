import type { EquipmentType, MovementType, MuscleGroup, RepRange, WeightMode } from '@/types';

export interface SeedExerciseBlueprint {
  seedKey: string;
  name: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  movementType: MovementType;
  unilateral: boolean;
  weightMode: WeightMode;
  equipmentBaseWeight: number;
  weightIncrement: number;
  recommendedRepRange: RepRange;
  instructions: string;
  commonMistakes: string;
  defaultRestSeconds: number;
  alternativeSeedKeys: string[];
}

export const SEED_EXERCISES: SeedExerciseBlueprint[] = [
  // =========================================================================
  // БАЗОВЫЕ УПРАЖНЕНИЯ СИЛОВОГО ТРЕНИНГА И АЛЬТЕРНАТИВЫ
  // =========================================================================
  {
    seedKey: 'incline-smith-press-30',
    name: 'Наклонный жим в Смите, 30°',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Установите скамью под углом 30°. Сведите и опустите лопатки, прижмите ягодицы и стопы. Опускайте гриф к верхней части груди подконтрольно за 2–3 секунды, выжимайте без отбива и отрыва плеч.',
    commonMistakes:
      'Чрезмерный угол наклона (45°+ перегружает передние дельты), разведение локтей под 90°, отрыв таза от скамьи, отбив от груди.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: [
      'incline-dumbbell-press-30',
      'incline-hammer-chest-press',
      'incline-barbell-press',
      'hammer-chest-press'
    ]
  },
  {
    seedKey: 'leg-press',
    name: 'Жим ногами',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'leg_press',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'plates_only',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Плотно прижмите таз и поясницу к спинке. Поставьте стопы на ширине плеч ближе к нижней трети платформы для акцента на квадрицепс. Опускайте платформу максимально глубоко до момента, пока таз остаётся прижатым.',
    commonMistakes:
      'Отрыв поясницы и подкручивание таза в нижней точке, полное выключение коленных суставов наверху, завал коленей внутрь.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['hack-squat', 'pendulum-squat', 'bulgarian-split-squat', 'leg-extension-machine']
  },
  {
    seedKey: 'seated-cable-row',
    name: 'Горизонтальная тяга',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Держите корпус нейтрально, в начале движения позволяйте лопаткам мягко растянуться вперёд без скругления поясницы. Тяните локти к нижней части живота с короткой паузой в пике.',
    commonMistakes:
      'Раскачка корпусом, подъём плеч к ушам (работа верхних трапеций), тяга бицепсом вместо приведения лопаток.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: [
      'chest-supported-tbar-row',
      'hammer-iso-lateral-row',
      'dumbbell-one-arm-row',
      'barbell-bent-over-row'
    ]
  },
  {
    seedKey: 'cable-single-leg-curl',
    name: 'Сгибание ноги в нижнем блоке',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Закрепите манжету на лодыжке, встаньте устойчиво, придерживаясь за стойку. Слегка согните тазобедренный сустав или держите колени на одной линии и плавно сгибайте голень до пикового сокращения бицепса бедра.',
    commonMistakes:
      'Рывки корпусом и тазом, увод колена назад при подъёме веса, резкое бросание веса в негативной фазе.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['seated-leg-curl-machine', 'smith-romanian-deadlift', 'leg-curl-machine', 'back-extension']
  },
  {
    seedKey: 'lateral-raise',
    name: 'Отведения рук в стороны',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Слегка наклоните корпус вперёд (~10–15°), отводите руки в плоскости лопаток (20–30° вперёд от фронтальной оси) до уровня плеч. Ведите движение локтями с контролем опускания.',
    commonMistakes:
      'Избыточный вес и раскачка корпусом, задирание плеч трапецией, разворот кистей большими пальцами вверх.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-lateral-raise-behind-back', 'machine-lateral-raise', 'reverse-cable-fly']
  },
  {
    seedKey: 'cable-triceps-pushdown-v',
    name: 'Разгибание рук на блоке, V-рукоятка',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Зафиксируйте плечи и локти по бокам корпуса, слегка наклонитесь к блоку. Полностью выпрямляйте предплечья вниз за счёт трицепса, контролируя сгибание выше 90° без касания плитками.',
    commonMistakes:
      'Гуляющие вперёд-назад локти, навал корпусом на рукоять, неполное разгибание рук в нижней точке.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: [
      'cable-triceps-pushdown-rope',
      'cable-overhead-triceps-extension',
      'french-press',
      'dips'
    ]
  },
  {
    seedKey: 'machine-crunch',
    name: 'Механические скручивания',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Отрегулируйте сиденье под свой рост. Скручивайте грудную клетку к тазу за счёт сокращения прямой мышцы живота на выдохе, фиксируя пиковое сокращение на 1 секунду.',
    commonMistakes:
      'Сгибание только в тазобедренном суставе при прямой спине, тяга руками или рывки шеей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-kneeling-crunch', 'hanging-leg-raise', 'ab-wheel-rollout']
  },
  {
    seedKey: 'calf-raise',
    name: 'Подъёмы на носки',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Используйте подставку достаточной высоты для полной амплитуды растяжения. Опускайте пятки с паузой 1–2 секунды внизу, чтобы убрать инерцию отскока, затем максимально высоко поднимайтесь на носки.',
    commonMistakes:
      'Короткая быстрая пружинистая амплитуда без паузы в растянутой позиции, подсгибание коленей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['standing-calf-raise', 'seated-calf-raise']
  },
  {
    seedKey: 'smith-romanian-deadlift',
    name: 'Румынская тяга в Смите',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Держите гриф вплотную к бёдрам и голеням, сокращая рычаг для поясницы. При мягких коленях отводите таз назад, сохраняя нейтральную спину до глубокого натяжения задней поверхности бедра, затем мощно выводите таз вперёд.',
    commonMistakes:
      'Округление поясницы, избыточное сгибание коленей (превращение в присед), опускание ниже уровня растяжения бицепса бедра.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: [
      'barbell-romanian-deadlift',
      'dumbbell-romanian-deadlift',
      'cable-single-leg-curl',
      'back-extension'
    ]
  },
  {
    seedKey: 'lat-pulldown',
    name: 'Вертикальная тяга блока',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Зафиксируйте бёдра валиком. Начинайте тягу с опускания плеч и лопаток вниз, затем ведите локти к бокам корпуса до уровня верхней части груди, сохраняя грудь приподнятой.',
    commonMistakes:
      'Сильное отклонение назад с раскачкой, неполное растяжение широчайших вверху, завал плеч вперёд в нижней точке.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: [
      'neutral-grip-lat-pulldown',
      'single-arm-cable-pulldown',
      'pull-ups',
      'seated-cable-row'
    ]
  },
  {
    seedKey: 'hammer-chest-press',
    name: 'Жим на грудь в хаммере',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 12 },
    instructions:
      'Настройте сиденье так, чтобы рукояти находились на уровне середины груди. Сведите лопатки к спинке и выжимайте по сходящейся дуге, сохраняя грудь раскрытой и получая глубокое растяжение внизу.',
    commonMistakes:
      'Слишком высокое положение сиденья, выведение плеч вперёд в конце жима, отрыв спины от опоры.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: [
      'incline-hammer-chest-press',
      'incline-smith-press-30',
      'flat-dumbbell-press',
      'barbell-bench-press'
    ]
  },
  {
    seedKey: 'bulgarian-split-squat',
    name: 'Болгарские сплит-приседания',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 12 },
    instructions:
      'Поставьте тыльную сторону стопы задней ноги на скамью невысоко. Опускайтесь глубоко вниз за счёт сгибания переднего колена и лёгкого наклона корпуса вперёд, удерживая колено по линии стопы.',
    commonMistakes:
      'Слишком узкая постановка ног «в одну линию», завал колена внутрь, чрезмерная опора на заднюю ногу.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['leg-press', 'walking-lunges-dumbbell', 'hack-squat', 'leg-extension-machine']
  },
  {
    seedKey: 'reverse-cable-fly',
    name: 'Обратная бабочка в верхнем блоке',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['back'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Возьмите перекрёстные тросы верхних блоков за петли или без рукояток. Отводите почти прямые руки назад и в стороны по диагонали (~30–45° к корпусу), не сжимая чрезмерно лопатки.',
    commonMistakes:
      'Сведение лопаток ромбовидными вместо изоляции задней дельты, сгибание локтей с работой трицепсом.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['reverse-pec-deck', 'incline-dumbbell-rear-delt-fly', 'cable-face-pull']
  },
  {
    seedKey: 'cable-biceps-curl-v',
    name: 'Сгибание рук на нижнем блоке, V-рукоятка',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 12 },
    instructions:
      'Удерживайте локти стабильно по бокам корпуса. Сгибайте руки плавно без раскачки поясницей, полностью разгибая локти внизу без постановки блока на упор для сохранения непрерывного натяжения.',
    commonMistakes:
      'Закидывание веса корпусом, увод локтей далеко назад, укороченная амплитуда внизу.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: [
      'bayesian-cable-curl',
      'incline-dumbbell-biceps-curl',
      'dumbbell-biceps-curl',
      'ez-bar-preacher-curl'
    ]
  },
  {
    seedKey: 'flat-dumbbell-press',
    name: 'Жим гантелей лёжа',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Лягте на горизонтальную скамью, сведите лопатки. Опускайте гантели под углом ~45° между плечом и корпусом до глубокого растяжения грудных, затем выжимайте вверх по лёгкой дуге.',
    commonMistakes:
      'Разведение локтей на 90°, соударение гантелей наверху (потеря напряжения), провал плеч вперёд.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-dumbbell-press-30', 'barbell-bench-press', 'smith-flat-bench-press', 'hammer-chest-press']
  },
  {
    seedKey: 'incline-dumbbell-press-30',
    name: 'Жим гантелей на наклонной скамье, 30°',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Угол 15–30° оптимально нагружает ключичную часть груди. Держите предплечья вертикально, опускайте гантели глубоко к верхней части груди за 2–3 секунды и выжимайте вверх без выведения плеч вперёд.',
    commonMistakes:
      'Слишком крутой наклон скамьи (45°+), заваливание кистей назад, недоопускание гантелей внизу.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-smith-press-30', 'incline-hammer-chest-press', 'incline-barbell-press']
  },
  {
    seedKey: 'barbell-bench-press',
    name: 'Жим штанги лёжа',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Возьмитесь чуть шире плеч, упритесь стопами в пол, сведите лопатки и создайте умеренный грудной прогиб. Опускайте гриф подконтрольно к нижней трети груди с лёгким касанием и выжимайте вверх.',
    commonMistakes:
      'Отбив штанги от груди, отрыв ягодиц от скамьи, разведение локтей перпендикулярно корпусу.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['smith-flat-bench-press', 'flat-dumbbell-press', 'hammer-chest-press']
  },
  {
    seedKey: 'pec-deck-fly',
    name: 'Сведение рук в тренажёре «Бабочка»',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Настройте высоту сиденья так, чтобы кисти и локти двигались на уровне середины груди. Сводите руки полукругом с мягкими локтями, удерживая плечи опущенными и отведёнными назад.',
    commonMistakes:
      'Переразгибание плечевых суставов слишком далеко назад при посадке, закругление плеч вперёд при сведении.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-crossover-low-to-high', 'cable-crossover-high-to-low', 'dumbbell-chest-fly']
  },
  {
    seedKey: 'pull-ups',
    name: 'Подтягивания',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 12 },
    instructions:
      'Возьмитесь прямым или слегка широким хватом. Из полного контролируемого виса опустите лопатки и тяните верх груди к перекладине. При использовании пояса записывайте добавленное отягощение.',
    commonMistakes:
      'Раскачка ногами (киппинг), неполное опускание в нижней точке, задирание подбородка при нехватке амплитуды.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lat-pulldown', 'neutral-grip-lat-pulldown', 'single-arm-cable-pulldown']
  },
  {
    seedKey: 'dumbbell-one-arm-row',
    name: 'Тяга гантели в наклоне одной рукой',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Упритесь свободной рукой в скамью, удерживайте спину ровной. Ведите гантель по дуге назад к тазобедренному суставу, растягивая широчайшую внизу без разворота таза.',
    commonMistakes:
      'Скручивание корпуса для рывка, тяга вертикально к плечу вместо дуги к поясу.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['hammer-iso-lateral-row', 'seated-cable-row', 'chest-supported-dumbbell-row']
  },
  {
    seedKey: 'barbell-bent-over-row',
    name: 'Тяга штанги в наклоне',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Наклоните корпус под углом ~35–45°, сохраняя нейтральную поясницу. Тяните гриф вдоль бёдер к нижней части живота, сводя лопатки в верхней точке.',
    commonMistakes:
      'Сильное выпрямление корпуса во время тяги, округление поясницы, рывки ногами.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['chest-supported-tbar-row', 'seated-cable-row', 'chest-supported-dumbbell-row']
  },
  {
    seedKey: 'french-press',
    name: 'Французский жим с EZ-грифом',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'barbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Лягте на скамью, слегка отклоните плечи назад (~15° от вертикали) для постоянного натяжения длинной головки трицепса. Опускайте гриф за голову для глубокого растяжения и плавно разгибайте руки.',
    commonMistakes:
      'Сильное разведение локтей в стороны, смещение локтей к животу при подъёме.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: [
      'cable-overhead-triceps-extension',
      'dumbbell-overhead-triceps-extension',
      'cable-triceps-pushdown-v'
    ]
  },
  {
    seedKey: 'dips',
    name: 'Отжимания на брусьях',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Слегка наклоните корпус вперёд для акцента на грудные (или держите ровнее для трицепса). Опускайтесь подконтрольно до угла ~90° в локтях, сохраняя плечи опущенными.',
    commonMistakes:
      'Провал плеч к ушам в нижней точке, избыточно глубокое опускание при дискомфорте в плечевых суставах.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['hammer-chest-press', 'cable-crossover-high-to-low', 'cable-triceps-pushdown-v']
  },
  {
    seedKey: 'leg-extension-machine',
    name: 'Разгибания ног в тренажёре',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Совместите коленный сустав с осью вращения тренажёра, слегка откиньте спинку для лучшего растяжения прямой мышцы бедра. Разгибайте голени до полного пикового сокращения с короткой паузой.',
    commonMistakes:
      'Отрыв ягодиц от сиденья, слишком резкое разгибание с инерцией, неверная длина рычага под голень.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['leg-press', 'hack-squat', 'bulgarian-split-squat']
  },
  {
    seedKey: 'leg-curl-machine',
    name: 'Сгибания ног в тренажёре лёжа',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Отрегулируйте валик и упор так, чтобы ось коленного сустава совпадала с осью рычага тренажёра. При дискомфорте или несовпадении амплитуды рычага используйте сгибание ноги в нижнем блоке или тренажёр сидя.',
    commonMistakes:
      'Отрыв таза и прогиб поясницы при сгибании, несовпадение длины рычага с длиной голени.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-single-leg-curl', 'seated-leg-curl-machine', 'smith-romanian-deadlift']
  },
  {
    seedKey: 'back-extension',
    name: 'Гиперэкстензия',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Установите верхний край подушек чуть ниже сгиба тазобедренного сустава. Опускайтесь с ровной спиной (для акцента на заднюю цепь слегка округлите грудной отдел) и поднимайтесь до нейтральной линии корпуса.',
    commonMistakes:
      'Избыточный переразгиб поясницы в верхней точке, сгибание исключительно в поясничном отделе.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['smith-romanian-deadlift', 'cable-pull-through', 'cable-single-leg-curl']
  },
  {
    seedKey: 'seated-dumbbell-shoulder-press',
    name: 'Жим гантелей сидя',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Установите спинку под углом 75–85°, направьте локти немного вперёд в плоскости лопаток (~30°). Выжимайте гантели вверх без сильного прогиба в пояснице, контролируя опускание к уровню ушей.',
    commonMistakes:
      'Разведение локтей строго в стороны, сильный отрыв поясницы от спинки, неполное опускание.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['smith-overhead-press', 'barbell-overhead-press', 'lateral-raise']
  },
  {
    seedKey: 'dumbbell-biceps-curl',
    name: 'Сгибание рук с гантелями',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Сгибайте руки в локтях с плавной супинацией кисти (разворотом мизинца вверх), сохраняя плечи и локти неподвижными у корпуса.',
    commonMistakes:
      'Раскачка корпусом, сильный вынос локтей вперёд, бросание гантелей вниз.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['incline-dumbbell-biceps-curl', 'cable-biceps-curl-v', 'dumbbell-hammer-curl']
  },

  // =========================================================================
  // ГРУДНЫЕ (Chest) — биомеханические и силовые вариации
  // =========================================================================
  {
    seedKey: 'incline-barbell-press',
    name: 'Жим штанги на наклонной скамье, 30°',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Установите угол 30°. Сведите лопатки, упритесь ногами в пол. Опускайте гриф подконтрольно к верхней части груди (чуть ниже ключиц) и выжимайте вверх без отрыва таза.',
    commonMistakes:
      'Слишком крутой наклон 45°, отбив грифа от груди, увод локтей строго в стороны.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-smith-press-30', 'incline-dumbbell-press-30', 'incline-hammer-chest-press']
  },
  {
    seedKey: 'smith-flat-bench-press',
    name: 'Жим в Смите на горизонтальной скамье',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Выровняйте скамью так, чтобы гриф опускался на нижнюю треть грудных. Высокая стабильность машины Смита позволяет безопасно доходить близко к отказу (1–2 RIR).',
    commonMistakes:
      'Смещение грифа к шее/ключицам при горизонтальной скамье, отбив в нижней точке.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['barbell-bench-press', 'flat-dumbbell-press', 'hammer-chest-press']
  },
  {
    seedKey: 'incline-hammer-chest-press',
    name: 'Наклонный жим на грудь в хаммере',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Настройте сиденье так, чтобы рукояти находились на уровне верха груди. Движение по сходящейся траектории обеспечивает мощную нагрузку на верхний пучок без потери стабильности.',
    commonMistakes:
      'Отрыв лопаток от спинки в конце жима, слишком высокое положение рукоятей относительно плечевых суставов.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-smith-press-30', 'incline-dumbbell-press-30', 'hammer-chest-press']
  },
  {
    seedKey: 'cable-crossover-low-to-high',
    name: 'Сведения в кроссовере снизу вверх',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Установите ролики в нижнее положение, сделайте шаг вперёд. Слегка согните локти и сводите руки вверх и внутрь по линии волокон верхнего пучка груди, сохраняя постоянное натяжение тросов.',
    commonMistakes:
      'Сгибание рук в бицепсах вместо движения в плечевом суставе, завал корпуса вперёд с рывком.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pec-deck-fly', 'cable-crossover-high-to-low', 'dumbbell-chest-fly']
  },
  {
    seedKey: 'cable-crossover-high-to-low',
    name: 'Сведения в кроссовере сверху вниз',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Ролики выше уровня плеч. Выведите грудь вперёд, в нижней точке получайте широкое растяжение грудных и сводите рукояти перед нижней частью груди с секундной фиксацией.',
    commonMistakes:
      'Превращение сведений в жим с сильным сгибанием локтей, сведение плеч вперёд.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pec-deck-fly', 'cable-crossover-low-to-high', 'dips']
  },
  {
    seedKey: 'dumbbell-chest-fly',
    name: 'Разводка гантелей на наклонной скамье',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Угол скамьи 15–30°. Разводите руки с фиксированным лёгким углом в локтях до глубокого контролируемого растяжения внизу (без избыточного опускания ниже линии плеч), поднимайте до начала снижения гравитационной нагрузки.',
    commonMistakes:
      'Сведение гантелей вплотную друг к другу наверху, где нагрузка исчезает, или превращение разводки в жим.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pec-deck-fly', 'cable-crossover-low-to-high', 'incline-dumbbell-press-30']
  },
  {
    seedKey: 'decline-smith-press',
    name: 'Жим в Смите на скамье с обратным наклоном',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Установите скамью под небольшим обратным наклоном (-15°…-20°) и закрепите ноги в упорах. Опускайте гриф к нижней границе грудных, сохраняя локти под ~45° к корпусу.',
    commonMistakes:
      'Слишком крутой обратный наклон, увод грифа к шее, неконтролируемый отбив внизу.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['dips', 'hammer-chest-press', 'smith-flat-bench-press']
  },
  {
    seedKey: 'machine-chest-press',
    name: 'Жим от груди в блочном тренажёре сидя',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Отрегулируйте сиденье так, чтобы рукоятки находились на уровне середины груди. Прижмите лопатки и таз к спинке, выжимайте вперёд без вывода плеч вверх.',
    commonMistakes:
      'Слишком высокое сиденье с задиранием плеч к ушам, отрыв грудного отдела и лопаток в конце жима.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['hammer-chest-press', 'smith-flat-bench-press', 'flat-dumbbell-press']
  },
  {
    seedKey: 'cable-flat-chest-press',
    name: 'Жим в кроссовере на горизонтальном уровне',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Установите блоки на уровне плеч/груди и шагните в выпад для устойчивости (или используйте скамью). Выжимайте рукоятки вперёд, слегка сводя кисти вместе по дуге в конце амплитуды.',
    commonMistakes:
      'Отрыв корпуса вперёд за весом в негативной фазе, провал плеч вперёд.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['cable-crossover-low-to-high', 'machine-chest-press', 'flat-dumbbell-press']
  },
  {
    seedKey: 'single-arm-cable-chest-fly',
    name: 'Сведение одной рукой в кроссовере',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Свободной рукой держитесь за стойку тренажёра, слегка развернув корпус от рабочего блока. Сводите руку немного за среднюю линию груди для максимального сокращения грудной мышцы.',
    commonMistakes:
      'Скручивание всем корпусом вслед за рукой, сильное сгибание локтя.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pec-deck-fly', 'cable-crossover-low-to-high', 'cable-crossover-high-to-low']
  },
  {
    seedKey: 'push-ups-weighted',
    name: 'Отжимания от пола / с отягощением',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps', 'abs'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 20 },
    instructions:
      'Удерживайте жёсткую планку от макушки до пяток (пресс и ягодицы напряжены). Опускайтесь грудью почти до пола с локтями под ~45° к корпусу и мощно выталкивайте себя вверх.',
    commonMistakes:
      'Провал поясницы, поднятый вверх таз, частичная амплитуда без касания нижней точки.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['dips', 'flat-dumbbell-press', 'machine-chest-press']
  },

  // =========================================================================
  // СПИНА (Back) — широчайшие и середина спины
  // =========================================================================
  {
    seedKey: 'chest-supported-tbar-row',
    name: 'Тяга Т-грифа с упором в грудь',
    primaryMuscles: ['back'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Лягте грудью на подушку так, чтобы плечи свободно опускались вниз в растяжении. Упор грудью снимает осевую нагрузку с поясницы. Тяните локти назад и вверх, сводя лопатки.',
    commonMistakes:
      'Отрыв груди от опоры при рывке, неполное выпрямление рук и разведение лопаток внизу.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['seated-cable-row', 'hammer-iso-lateral-row', 'chest-supported-dumbbell-row']
  },
  {
    seedKey: 'hammer-iso-lateral-row',
    name: 'Горизонтальная тяга в хаммере',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Плотно упритесь грудью в подушку. Ведите локти вдоль корпуса к пояснице, удерживая плечи опущенными. Позволяет работать как двумя руками, так и поочерёдно.',
    commonMistakes:
      'Задирание плеч к ушам, скручивание позвоночника при тяге большим весом.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['seated-cable-row', 'chest-supported-tbar-row', 'dumbbell-one-arm-row']
  },
  {
    seedKey: 'neutral-grip-lat-pulldown',
    name: 'Вертикальная тяга параллельным хватом',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Используйте узкую или среднюю параллельную рукоять. Такой хват располагает плечо в естественной плоскости для максимального вовлечения широчайших мышц по всей амплитуде.',
    commonMistakes:
      'Заваливание корпуса слишком далеко назад, недоведение рук в полное растяжение наверху.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lat-pulldown', 'single-arm-cable-pulldown', 'pull-ups']
  },
  {
    seedKey: 'single-arm-cable-pulldown',
    name: 'Тяга верхнего блока одной рукой',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Сядьте боком или с колена перед верхним блоком. Начинайте тягу с максимального растяжения широчайшей над головой и ведите локоть вниз и чуть внутрь к тазовой кости.',
    commonMistakes:
      'Завал корпуса в сторону тяги, скручивание поясницы, работа предплечьем вместо плечевого сустава.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['lat-pulldown', 'neutral-grip-lat-pulldown', 'straight-arm-cable-pulldown']
  },
  {
    seedKey: 'straight-arm-cable-pulldown',
    name: 'Пуловер в верхнем блоке прямыми руками',
    primaryMuscles: ['back'],
    secondaryMuscles: ['triceps', 'abs'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Наклонитесь от блока на ~30°, зафиксируйте мягкий угол в локтях. В верхней точке позвольте рукам полностью подняться и растянуть широчайшие, затем опустите рукоять дугой к бёдрам.',
    commonMistakes:
      'Сгибание рук и дожим трицепсами, раскачка корпусом вниз при старте.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['lat-pulldown', 'single-arm-cable-pulldown', 'neutral-grip-lat-pulldown']
  },
  {
    seedKey: 'chest-supported-dumbbell-row',
    name: 'Тяга гантелей лёжа на наклонной скамье',
    primaryMuscles: ['back'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Скамья под углом 30–45°, упор грудью полностью убирает инерцию и нагрузку на поясницу. Ведите локти назад и слегка в стороны для верха спины, или прижато к корпусу — для широчайших.',
    commonMistakes:
      'Отрыв груди от скамьи, поднятие плеч к ушам, укороченная амплитуда.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['chest-supported-tbar-row', 'seated-cable-row', 'dumbbell-one-arm-row']
  },
  {
    seedKey: 'cable-face-pull',
    name: 'Тяга каната к лицу (Face Pull)',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['back', 'side_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Установите блок на уровне лица или чуть выше. Тяните канат ко лбу, одновременно разводя концы в стороны и выполняя внешнюю ротацию плеч (большие пальцы назад) с паузой 1 секунду.',
    commonMistakes:
      'Тяга с опущенными вниз локтями, наклон назад всем телом, слишком большой вес.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['reverse-cable-fly', 'reverse-pec-deck', 'incline-dumbbell-rear-delt-fly']
  },
  {
    seedKey: 'close-grip-lat-pulldown',
    name: 'Вертикальная тяга узким обратным / нейтральным хватом',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Возьмите V-рукоятку или прямую рукоять узким хватом на ширине плеч. Опустите плечи вниз и тяните локти вдоль корпуса к нижней части груди, избегая сильного отклонения назад.',
    commonMistakes:
      'Перетягивание бицепсами с задиранием плеч и округлением грудного отдела наверху.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lat-pulldown', 'neutral-grip-lat-pulldown', 'pull-ups']
  },
  {
    seedKey: 'single-arm-hammer-row',
    name: 'Тяга одной рукой в хаммере (изолатеральная)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Упритесь грудью в подушку или слегка разверните корпус, удерживаясь свободной рукой за раму. Тяните локоть назад к бедру, полностью растягивая широчайшую в передней точке.',
    commonMistakes:
      'Чрезмерное скручивание позвоночника, короткая амплитуда без растяжения лопатки.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['hammer-iso-lateral-row', 'dumbbell-one-arm-row', 'seated-cable-row']
  },
  {
    seedKey: 'wide-grip-seated-cable-row',
    name: 'Горизонтальная тяга широким хватом к груди',
    primaryMuscles: ['back'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Возьмитесь за длинную рукоять широким хватом, отводя локти примерно под 45–60° от корпуса. Тяните рукоять к нижней груди, акцентируя ромбовидные и среднюю трапецию.',
    commonMistakes:
      'Подъём плеч к ушам вместо сведения лопаток к центру спины, раскачка поясницей.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['chest-supported-tbar-row', 'chest-supported-dumbbell-row', 'seated-cable-row']
  },
  {
    seedKey: 'rack-pull',
    name: 'Частичная становая тяга с плинтов / в раме (Rack Pull)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 5, max: 10 },
    instructions:
      'Установите ограничители чуть ниже или на уровне коленей. Сведите широчайшие, зафиксируйте нейтральный позвоночник и мощно выпрямитесь за счёт таза и мышц спины.',
    commonMistakes:
      'Старт с округлённой поясницей, избыточный переразгиб спины назад в верхней точке.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['conventional-deadlift', 'barbell-bent-over-row', 'barbell-shrugs']
  },
  {
    seedKey: 'barbell-shrugs',
    name: 'Шраги со штангой стоя',
    primaryMuscles: ['back'],
    secondaryMuscles: [],
    equipment: 'barbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Держите штангу на прямых руках чуть шире бёдер. Поднимайте плечи строго вверх и немного назад (к затылку) с 1-секундной паузой на пике и подконтрольным опусканием.',
    commonMistakes:
      'Круговые вращения плечами, сгибание рук в локтях, пружинистая раскачка ногами.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-shrugs', 'cable-face-pull', 'rack-pull']
  },
  {
    seedKey: 'dumbbell-shrugs',
    name: 'Шраги с гантелями',
    primaryMuscles: ['back'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 20 },
    instructions:
      'Слегка наклоните корпус вперёд (~10°), чтобы гантели свободно висели по бокам. Поднимайте плечи вверх по направлению трапеций без вращательных движений.',
    commonMistakes:
      'Чрезмерно большой вес с микро-амплитудой и подгибом локтей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['barbell-shrugs', 'chest-supported-dumbbell-row']
  },

  // =========================================================================
  // НОГИ: КВАДРИЦЕПС, БИЦЕПС БЕДРА, ЯГОДИЦЫ
  // =========================================================================
  {
    seedKey: 'hack-squat',
    name: 'Гакк-приседания в тренажёре',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Плотно прижмите спину и таз к подушке. Поставьте стопы ближе к нижнему краю платформы для максимального сгибания колена и растяжения квадрицепса. Опускайтесь глубоко без отрыва пяток.',
    commonMistakes:
      'Отрыв пяток от платформы, отрыв поясницы в нижней точке, сведение коленей внутрь.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['leg-press', 'pendulum-squat', 'smith-squat', 'bulgarian-split-squat']
  },
  {
    seedKey: 'pendulum-squat',
    name: 'Маятниковые приседания',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Дуговая траектория тренажёра обеспечивает глубокое сгибание колен и целевую нагрузку на квадрицепсы при минимальной нагрузке на поясничный отдел.',
    commonMistakes:
      'Недосед (работа в верхней половине амплитуды), отрыв пяток.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['hack-squat', 'leg-press', 'bulgarian-split-squat']
  },
  {
    seedKey: 'smith-squat',
    name: 'Приседания в Смите',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Выведите стопы немного вперёд относительно линии грифа, чтобы корпус оставался более вертикальным и стабильным. Опускайтесь глубоко под контролем.',
    commonMistakes:
      'Постановка стоп прямо под грифом с завалом спины вперёд, подкручивание таза внизу.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['hack-squat', 'leg-press', 'barbell-back-squat']
  },
  {
    seedKey: 'barbell-back-squat',
    name: 'Приседания со штангой на спине',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Расположите гриф на верхней части спины, зафиксируйте корпус вдохом в живот. При недостатке подвижности голеностопа используйте штангетки или умеренно разверните носки.',
    commonMistakes:
      'Завал коленей внутрь, «доброе утро» (резкий подъём таза раньше груди), потеря нейтрали поясницы.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['smith-squat', 'hack-squat', 'leg-press']
  },
  {
    seedKey: 'walking-lunges-dumbbell',
    name: 'Выпады с гантелями',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 12 },
    instructions:
      'Делайте комфортный шаг вперёд (или назад в стационарных выпадах), опуская заднее колено почти до пола. Небольшой наклон корпуса вперёд усиливает работу ягодиц, вертикальный корпус — квадрицепсов.',
    commonMistakes:
      'Завал переднего колена внутрь, шаг по одной узкой линии с потерей равновесия.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['bulgarian-split-squat', 'leg-press']
  },
  {
    seedKey: 'barbell-romanian-deadlift',
    name: 'Румынская тяга со штангой',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Ведите гриф вплотную к ногам, отводя таз строго назад. При необходимости вставайте на невысокую подставку (дефицит), чтобы достичь полного растяжения задней поверхности бедра до касания дисками пола.',
    commonMistakes:
      'Отведение штанги далеко вперёд от голеней, округление поясницы, сгибание коленей как в становой тяге.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['smith-romanian-deadlift', 'dumbbell-romanian-deadlift', 'back-extension']
  },
  {
    seedKey: 'dumbbell-romanian-deadlift',
    name: 'Румынская тяга с гантелями',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Удерживайте гантели вдоль внешней стороны бёдер и голеней. С мягкими коленями отводите таз назад, сохраняя спину прямой до максимального натяжения задней поверхности бедра.',
    commonMistakes:
      'Отведение гантелей вперёд от ног, круглая спина, взгляд вверх с переразгибом шеи.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['smith-romanian-deadlift', 'barbell-romanian-deadlift', 'cable-single-leg-curl']
  },
  {
    seedKey: 'seated-leg-curl-machine',
    name: 'Сгибания ног сидя в тренажёре',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Положение сидя с согнутым тазобедренным суставом предварительно растягивает бицепс бедра, обеспечивая высокий гипертрофический отклик. Подгоните спинку и верхний прижимной валик плотно под свой рост.',
    commonMistakes:
      'Отклонение спинки далеко назад (убирает растяжение), рывок в начале движения, несовпадение оси колена с тренажёром.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-single-leg-curl', 'leg-curl-machine', 'smith-romanian-deadlift']
  },
  {
    seedKey: 'hip-thrust-machine-or-barbell',
    name: 'Ягодичный мост со штангой / в тренажёре',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Упритесь низом лопаток в скамью, подобрав высоту опоры так, чтобы голени в верхней точке были вертикальны. Выталкивайте таз вверх с подкручиванием таза и паузой наверху.',
    commonMistakes:
      'Переразгиб поясницы вместо сокращения ягодиц, скольжение по скамье, неполное выпрямление бёдер.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['cable-pull-through', 'bulgarian-split-squat', 'back-extension']
  },
  {
    seedKey: 'cable-pull-through',
    name: 'Протяжка в нижнем блоке (Pull-Through)',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Встаньте спиной к нижнему блоку, держа канат между ног. Слегка согните колени, отведите таз максимально назад с прямой спиной до растяжения бицепса бедра и мощно разогните таз вперёд.',
    commonMistakes:
      'Тяга руками вверх, превращение в приседание, переразгиб поясницы наверху.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['hip-thrust-machine-or-barbell', 'back-extension', 'smith-romanian-deadlift']
  },
  {
    seedKey: 'front-squat',
    name: 'Фронтальные приседания со штангой',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'abs', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 5, max: 10 },
    instructions:
      'Положите гриф на передние пучки дельт, высоко удерживая локти вперёд (или перекрёстный хват). Садитесь вертикально вниз с максимальным сгибанием коленей для акцента на квадрицепс.',
    commonMistakes:
      'Опускание локтей вниз с округлением грудного отдела, завал коленей внутрь, отрыв пяток.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['hack-squat', 'barbell-back-squat', 'goblet-squat']
  },
  {
    seedKey: 'goblet-squat',
    name: 'Гоблет-приседания с гантелью',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'abs'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Удерживайте гантель вертикально обеими ладонями у груди, прижав локти. Приседайте глубоко между бедёр, удерживая корпус почти вертикально и равномерную опору на всю стопу.',
    commonMistakes:
      'Отведение гантели от груди вперёд, округление поясницы в нижней точке («клевок тазом»).',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['front-squat', 'leg-press', 'smith-squat']
  },
  {
    seedKey: 'sissy-squat-bench',
    name: 'Сисси-приседания в станке / у опоры',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 18 },
    instructions:
      'Зафиксируйте голени в станке (или держитесь рукой за стойку) и выводите колени далеко вперёд, сохраняя таз и корпус в одной прямой линии для изолированного растяжения квадрицепсов.',
    commonMistakes:
      'Сгибание в тазобедренном суставе назад (превращается в обычный присед с потерей растяжения).',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['leg-extension-machine', 'hack-squat', 'pendulum-squat']
  },
  {
    seedKey: 'step-ups-dumbbell',
    name: 'Зашагивания на тумбу с гантелями',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 14 },
    instructions:
      'Поставьте рабочую ногу на устойчивую тумбу/скамью (угол в колене ~90°). Поднимайтесь строго усилием верхней ноги без отталкивания нижней ногой от пола и плавно опускайтесь за 2 секунды.',
    commonMistakes:
      'Сильный толчок задней ногой от пола, завал рабочего колена внутрь.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['bulgarian-split-squat', 'walking-lunges-dumbbell', 'leg-press']
  },
  {
    seedKey: 'single-leg-extension',
    name: 'Разгибание одной ноги в тренажёре',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 16 },
    instructions:
      'Отрегулируйте спинку и валик, прижмите таз к сиденью. Разгибайте каждую ногу по очереди, устраняя асимметрию силы и удерживая пиковое сокращение на 1 секунду вверху.',
    commonMistakes:
      'Рывки и подбросы таза вверх, слишком быстрое опускание валика.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['leg-extension-machine', 'sissy-squat-bench', 'leg-press']
  },
  {
    seedKey: 'conventional-deadlift',
    name: 'Классическая становая тяга со штангой',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['back', 'quads'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 4, max: 8 },
    instructions:
      'Стопы на ширине таза под грифом, хват чуть шире голеней. Перед съёмом создайте натяжение в спине («выберите люфт» грифа), оттолкнитесь ногами от пола и ведите штангу вплотную к телу.',
    commonMistakes:
      'Резкий рывок с округлённой поясницей, ранний подъём таза, отведение штанги далеко от голеней.',
    defaultRestSeconds: 210,
    alternativeSeedKeys: ['sumo-deadlift', 'barbell-romanian-deadlift', 'rack-pull']
  },
  {
    seedKey: 'sumo-deadlift',
    name: 'Становая тяга в стиле сумо',
    primaryMuscles: ['glutes', 'quads'],
    secondaryMuscles: ['hamstrings', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 4, max: 8 },
    instructions:
      'Широкая постановка ног с разворотом носков на ~35–45°, руки вертикально вниз. Раскройте колени в линию стоп, держите грудь высоко и выталкивайте пол ногами.',
    commonMistakes:
      'Сведение коленей внутрь, посадка с округлённой спиной и слишком вертикальный старт за счёт одних рук.',
    defaultRestSeconds: 210,
    alternativeSeedKeys: ['conventional-deadlift', 'hip-thrust-machine-or-barbell', 'barbell-romanian-deadlift']
  },
  {
    seedKey: 'single-leg-rdl-dumbbell',
    name: 'Румынская тяга на одной ноге с гантелью',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['abs', 'back'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 14 },
    instructions:
      'Опираясь на одну слегка согнутую ногу (свободная рука может слегка придерживаться за стойку для стабильности), отводите таз назад и опускайте гантель вдоль опорной голени до натяжения задней поверхности.',
    commonMistakes:
      'Разворот таза в сторону от пола (раскрытие бедра), округление поясницы.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['dumbbell-romanian-deadlift', 'smith-romanian-deadlift', 'cable-single-leg-curl']
  },
  {
    seedKey: 'hip-abduction-machine',
    name: 'Отведение бедра в тренажёре сидя',
    primaryMuscles: ['glutes'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Сядьте ровно или слегка наклоните корпус вперёд (придерживаясь за боковые ручки). Разводите бёдра в стороны усилием средних и больших ягодичных мышц, задерживаясь на 1 секунду в крайней точке.',
    commonMistakes:
      'Резкое схлопывание пластин без контроля возврата, сильные рывки корпусом.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-glute-kickback', 'hip-thrust-machine-or-barbell', 'bulgarian-split-squat']
  },
  {
    seedKey: 'cable-glute-kickback',
    name: 'Отведение ноги назад в нижнем блоке',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Закрепите манжету на щиколотке, слегка наклонитесь вперёд с опорой руками на стойку. Отводите ногу назад и немного в диагональ (~20°) исключительно за счёт ягодицы, не прогибая поясницу.',
    commonMistakes:
      'Мах поясницей с глубоким прогибом в нижней части спины, сильное сгибание-разгибание колена.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['hip-abduction-machine', 'hip-thrust-machine-or-barbell', 'cable-pull-through']
  },
  {
    seedKey: 'glute-ham-raise',
    name: 'Подъёмы корпуса в GHD / тренажёре бицепса бедра',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 12 },
    instructions:
      'Зафиксируйте стопы у пластины так, чтобы колени упирались чуть позади середины подушки. Подконтрольно опускайтесь вперёд и возвращайтесь за счёт сгибания коленей и сжатия ягодиц.',
    commonMistakes:
      'Перелом в пояснице вместо единой жёсткой линии таза и спины.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['leg-curl-machine', 'seated-leg-curl-machine', 'back-extension']
  },

  // =========================================================================
  // ПЛЕЧИ / ДЕЛЬТЫ (Shoulders)
  // =========================================================================
  {
    seedKey: 'cable-lateral-raise-behind-back',
    name: 'Отведение руки в блоке из-за спины',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Установите ролик на уровне середины голени/запястья для оптимального профиля сопротивления. Пропустите трос за спиной и отводите руку в плоскости лопатки, сохраняя нагрузку в самом низу (растянутой позиции).',
    commonMistakes:
      'Рывки корпусом, задирание плеча к уху, отведение руки строго вбок с перекрутом.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['lateral-raise', 'machine-lateral-raise']
  },
  {
    seedKey: 'machine-lateral-raise',
    name: 'Отведения рук в стороны в тренажёре',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Отрегулируйте сиденье так, чтобы плечевые суставы совпадали с осью рычагов. Толкайте подушки локтями в стороны, не поднимая плечи вверх.',
    commonMistakes:
      'Слишком высокий вес с помощью корпуса, подъём трапециями.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-lateral-raise-behind-back', 'lateral-raise']
  },
  {
    seedKey: 'smith-overhead-press',
    name: 'Жим на плечи сидя в Смите',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Спинка 75–85°, локти направлены немного вперёд. Опускайте гриф подконтрольно до уровня подбородка/верхней части груди и выжимайте вверх без выгибания поясницы.',
    commonMistakes:
      'Слишком сильный прогиб спины (превращение в наклонный жим грудью), опускание за голову с дискомфортом в плечах.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['seated-dumbbell-shoulder-press', 'barbell-overhead-press', 'incline-smith-press-30']
  },
  {
    seedKey: 'barbell-overhead-press',
    name: 'Армейский жим штанги стоя',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps', 'abs'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Напрягите ягодицы и пресс для стабилизации корпуса. Выводите локти слегка вперёд перед штангой и выжимайте гриф строго вверх, в верхней точке слегка подавая голову вперёд.',
    commonMistakes:
      'Отклонение поясницы назад с прогибом, подбивание ногами (швунг) вместо чистого жима.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['seated-dumbbell-shoulder-press', 'smith-overhead-press']
  },
  {
    seedKey: 'reverse-pec-deck',
    name: 'Обратная бабочка в тренажёре',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['back'],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Настройте сиденье так, чтобы руки были на уровне плеч. Используйте нейтральный хват или упор внешним краем ладони и отводите руки назад с чуть округлённой верхней частью спины, чтобы не перехватывали ромбовидные.',
    commonMistakes:
      'Слишком большой вес с рывком спиной, сильное сведение лопаток вместо изоляции задних дельт.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['reverse-cable-fly', 'cable-face-pull', 'incline-dumbbell-rear-delt-fly']
  },
  {
    seedKey: 'incline-dumbbell-rear-delt-fly',
    name: 'Разведения на заднюю дельту с упором в скамью',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['back'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Лягте грудью на наклонную скамью (~30°), исключая инерцию корпуса. Отводите гантели назад и в стороны по широкой дуге (~45° к линии корпуса).',
    commonMistakes:
      'Отрыв груди от скамьи, сведение лопаток и подъём трапециями.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['reverse-cable-fly', 'reverse-pec-deck', 'cable-face-pull']
  },
  {
    seedKey: 'arnold-press',
    name: 'Жим Арнольда сидя с гантелями',
    primaryMuscles: ['front_delts', 'side_delts'],
    secondaryMuscles: ['triceps'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Начните с гантелями перед грудью ладонями к себе. Во время выжимания вверх плавно разворачивайте кисти наружу и выводите локти в плоскость лопаток, не соударяя гантели наверху.',
    commonMistakes:
      'Резкий прогиб поясницы, излишне широкий разворот в самом низу амплитуды.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['seated-dumbbell-shoulder-press', 'machine-shoulder-press', 'smith-overhead-press']
  },
  {
    seedKey: 'machine-shoulder-press',
    name: 'Жим вверх в тренажёре на плечи',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 14 },
    instructions:
      'Настройте сиденье так, чтобы старт рукояток был на уровне ушей/верхней части плеч. Прижмите поясницу к спинке и жмите вверх без выключения локтей в удар.',
    commonMistakes:
      'Подъём плеч к ушам в верхней точке, отрыв спины от опоры.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['hammer-shoulder-press', 'smith-overhead-press', 'seated-dumbbell-shoulder-press']
  },
  {
    seedKey: 'hammer-shoulder-press',
    name: 'Жим вверх в хаммере на плечи',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Движение по фиксированной естественной дуге хаммера защищает плечевой сустав. Опускайте рукоятки до лёгкого касания ограничителей или уровня подбородка.',
    commonMistakes:
      'Слишком низкое сиденье, вынуждающее заламывать запястья и локти.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['machine-shoulder-press', 'smith-overhead-press', 'arnold-press']
  },
  {
    seedKey: 'front-raise-cable-or-plate',
    name: 'Подъёмы перед собой в нижнем блоке / с диском',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Стойте спиной к нижнему блоку с канатом (или держите диск перед бёдрами). Поднимайте почти прямые руки перед собой до уровня плеч или чуть выше без закидывания спины.',
    commonMistakes:
      'Сильная раскачка корпусом на старте, подъём выше горизонта за счёт трапеций.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['seated-dumbbell-shoulder-press', 'arnold-press', 'lateral-raise']
  },
  {
    seedKey: 'lean-away-cable-lateral-raise',
    name: 'Отведение руки в блоке с наклоном от опоры',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Удерживайтесь свободной рукой за раму блока и отклоните корпус в сторону рабочей руки. Отводите руку через сторону до параллели полу, сохраняя постоянное натяжение троса в нижней точке.',
    commonMistakes:
      'Тяга локтем назад вместо плоскости лопатки, подъём трапецией.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-lateral-raise-behind-back', 'machine-lateral-raise', 'lateral-raise']
  },
  {
    seedKey: 'barbell-upright-row',
    name: 'Протяжка к груди со штангой широким хватом',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Широкий хват (шире плеч) бережёт плечевые суставы и прицельно нагружает среднюю дельту. Тяните локти строго вверх до уровня плеч, удерживая гриф близко к груди.',
    commonMistakes:
      'Слишком узкий хват (риск импинджмента плеча), опускание локтей ниже кистей.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['lateral-raise', 'machine-lateral-raise', 'lean-away-cable-lateral-raise']
  },

  // =========================================================================
  // БИЦЕПС (Biceps)
  // =========================================================================
  {
    seedKey: 'incline-dumbbell-biceps-curl',
    name: 'Сгибания с гантелями на наклонной скамье',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Угол скамьи 45–60°. Руки свободно свисают за линией корпуса, максимально растягивая длинную головку бицепса внизу. Сгибайте предплечья, удерживая локти строго на месте.',
    commonMistakes:
      'Вывод локтей вперёд при подъёме гантелей, неполное выпрямление рук внизу.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['bayesian-cable-curl', 'dumbbell-biceps-curl', 'cable-biceps-curl-v']
  },
  {
    seedKey: 'bayesian-cable-curl',
    name: 'Сгибание руки в блоке из-за спины (Bayesian)',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Встаньте спиной к нижнему блоку, сделайте шаг вперёд, чтобы плечо было отведено назад (гиперэкстензия плеча). Обеспечивает мощную нагрузку в глубоко растянутой нижней точке.',
    commonMistakes:
      'Вывод локтя вперёд при сгибании, поворот корпуса к блоку.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['incline-dumbbell-biceps-curl', 'cable-biceps-curl-v', 'ez-bar-preacher-curl']
  },
  {
    seedKey: 'dumbbell-hammer-curl',
    name: '«Молотки» с гантелями',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Нейтральный хват (ладони смотрят друг на друга) смещает акцент на плечелучевую мышцу и брахиалис, добавляя толщину и объём рукам.',
    commonMistakes:
      'Раскачка спиной, слишком быстрое опускание гантелей без контроля эксцентрики.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-biceps-curl', 'cable-biceps-curl-v', 'ez-bar-preacher-curl']
  },
  {
    seedKey: 'ez-bar-preacher-curl',
    name: 'Сгибания рук на скамье Скотта (EZ-гриф)',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'barbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Зафиксируйте плечи на наклонной подушке. Опускайте гриф медленно (3 секунды) почти до полного разгибания, акцентируя нижнюю треть амплитуды с максимальной нагрузкой.',
    commonMistakes:
      'Отрыв локтей и плеч от подушки, резкое падение веса в нижней точке.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-biceps-curl-v', 'bayesian-cable-curl', 'incline-dumbbell-biceps-curl']
  },
  {
    seedKey: 'ez-bar-curl',
    name: 'Сгибания рук со штангой / EZ-грифом стоя',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'barbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Прижмите локти к бокам, напрягите пресс и ягодицы. Сгибайте руки плавно без забрасывания поясницей и опускайте штангу за 2–3 секунды до почти полного выпрямления.',
    commonMistakes:
      'Раскачка корпусом, сильный вывод локтей вперёд, бросок грифа вниз.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-biceps-curl-v', 'dumbbell-biceps-curl', 'ez-bar-preacher-curl']
  },
  {
    seedKey: 'concentration-curl',
    name: 'Концентрированное сгибание с гантелью сидя',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Сядьте на край скамьи, уприте трицепс рабочей руки во внутреннюю поверхность бедра. Сгибайте руку с супинацией мизинца к себе и короткой паузой наверху.',
    commonMistakes:
      'Помощь плечом, поворот корпуса вверх во время подъёма гантели.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['bayesian-cable-curl', 'ez-bar-preacher-curl', 'machine-preacher-curl']
  },
  {
    seedKey: 'cable-rope-hammer-curl',
    name: '«Молотки» на нижнем блоке с канатом',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Держите канат нейтральным хватом (большие пальцы вверх) и сгибайте руки без смещения локтей. Трос блока поддерживает нагрузку на брахиалис и предплечье по всей амплитуде.',
    commonMistakes:
      'Наклон корпуса назад, отведение локтей далеко в стороны.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-hammer-curl', 'cable-biceps-curl-v', 'ez-bar-curl']
  },
  {
    seedKey: 'machine-preacher-curl',
    name: 'Сгибания на бицепс в тренажёре (Скотт)',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Отрегулируйте сиденье так, чтобы подмышки плотно лежали на краю пюпитра. Разгибайте руки подконтрольно без удара стека, сохраняя постоянное напряжение в бицепсе.',
    commonMistakes:
      'Приподнимание таза с сиденья, слишком резкий старт рывком.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['ez-bar-preacher-curl', 'cable-biceps-curl-v', 'bayesian-cable-curl']
  },

  // =========================================================================
  // ТРИЦЕПС (Triceps)
  // =========================================================================
  {
    seedKey: 'cable-overhead-triceps-extension',
    name: 'Разгибания из-за головы в блоке (канат)',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Поднимите руки над головой и наклонитесь от блока. Положение плеч над головой максимально растягивает длинную головку трицепса, обеспечивая более высокий рост по сравнению с разгибаниями только вниз.',
    commonMistakes:
      'Сильное разведение локтей в стороны, прогиб в пояснице при подъёме веса.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-overhead-triceps-extension', 'french-press', 'cable-triceps-pushdown-v']
  },
  {
    seedKey: 'dumbbell-overhead-triceps-extension',
    name: 'Разгибание гантели из-за головы',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Сядьте с опорой спины, возьмите гантель двумя руками за верхний диск (или выполняйте одной рукой). Опускайте глубоко за голову, чувствуя растяжение длинной головки трицепса.',
    commonMistakes:
      'Слишком широкое разведение локтей, неполное опускание за голову.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-overhead-triceps-extension', 'french-press', 'cable-triceps-pushdown-rope']
  },
  {
    seedKey: 'smith-close-grip-bench',
    name: 'Жим узким хватом в Смите',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Хват на ширине плеч (не слишком узко, чтобы не перегружать запястья). Ведите локти ближе к корпусу и опускайте гриф к нижней части груди — базовое силовое движение для общей массы трицепсов.',
    commonMistakes:
      'Чрезмерно узкое сведение кистей с заломом запястий, разведение локтей в стороны.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['dips', 'french-press', 'cable-triceps-pushdown-v']
  },
  {
    seedKey: 'cable-triceps-pushdown-rope',
    name: 'Разгибания рук на блоке с канатом',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Держите локти прижатыми к корпусу. Разгибайте предплечья вниз, в нижней точке слегка разводя концы каната в стороны для полного пикового сокращения латеральной и медиальной головок.',
    commonMistakes:
      'Помощь плечами и корпусом, сгибание локтей слишком высоко с потерей напряжения.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-triceps-pushdown-v', 'cable-overhead-triceps-extension', 'french-press']
  },
  {
    seedKey: 'dumbbell-skullcrusher',
    name: 'Французский жим с гантелями лёжа',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Отклоните плечи немного за голову (~10–15°) от вертикали, чтобы сохранялось натяжение длинной головки трицепса. Опускайте гантели по бокам головы и разгибайте предплечья вверх.',
    commonMistakes:
      'Разведение локтей в стороны, возврат рук строго перпендикулярно полу со снятием нагрузки.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['french-press', 'cable-overhead-triceps-extension', 'dumbbell-overhead-triceps-extension']
  },
  {
    seedKey: 'single-arm-cable-pushdown',
    name: 'Разгибание одной руки на верхнем блоке',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 16 },
    instructions:
      'Возьмите D-рукоятку (или край троса без ручки) одной рукой. Прижмите локоть к корпусу и полностью разгибайте руку вниз, устраняя дисбаланс между левым и правым трицепсом.',
    commonMistakes:
      'Подъём плеча вверх, разворот корпуса при дожиме нижней точки.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-triceps-pushdown-v', 'cable-triceps-pushdown-rope', 'cable-katana-extension']
  },
  {
    seedKey: 'cable-katana-extension',
    name: 'Перекрёстные разгибания на трицепс в кроссовере (Katana)',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Возьмите оба верхних/средних троса за спиной крест-накрест (как извлечение мечей). Слегка наклонитесь вперёд и разгибайте руки вверх и в диагональ с мощным растяжением длинной головки.',
    commonMistakes:
      'Слишком большой вес, смещающий нагрузку на широчайшие и плечи.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-overhead-triceps-extension', 'dumbbell-overhead-triceps-extension', 'single-arm-cable-pushdown']
  },
  {
    seedKey: 'dip-machine',
    name: 'Жим книзу на трицепс в тренажёре (имитация брусьев)',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 14 },
    instructions:
      'Прижмите спину к спинке, выберите узкую постановку рукояток. Жмите вниз в вертикальной плоскости с локтями назад для преимущественной работы трицепсов.',
    commonMistakes:
      'Отрыв таза вверх от сиденья при лёгком весе собственного тела, уход плеч к ушам.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['dips', 'smith-close-grip-bench', 'cable-triceps-pushdown-v']
  },

  // =========================================================================
  // ПРЕСС И ИКРОНОЖНЫЕ (Abs & Calves)
  // =========================================================================
  {
    seedKey: 'cable-kneeling-crunch',
    name: 'Скручивания в верхнем блоке с канатом',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 18 },
    instructions:
      'Встаньте на колени перед блоком, удерживайте канат у висков/лба. Скручивайте позвоночник (приближая рёбра к тазу), не отводя таз назад к пяткам.',
    commonMistakes:
      'Сгибание в тазобедренных суставах вместо скручивания грудного и поясничного отделов (работа сгибателями бедра).',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['machine-crunch', 'hanging-leg-raise', 'ab-wheel-rollout']
  },
  {
    seedKey: 'hanging-leg-raise',
    name: 'Подъёмы ног в висе / в упоре',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 18 },
    instructions:
      'Чтобы работал пресс, а не только сгибатели бедра, обязательно подкручивайте таз вверх в верхней половине движения (приближая колени/стопы к груди) без раскачки.',
    commonMistakes:
      'Подъём прямых ног только до 90° без подкручивания таза, махи корпусом.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['machine-crunch', 'cable-kneeling-crunch', 'ab-wheel-rollout']
  },
  {
    seedKey: 'ab-wheel-rollout',
    name: 'Выкатывания с роликом для пресса',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['back'],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Перед стартом слегка подкрутите таз (задний наклон таза) и напрягите пресс. Выкатывайтесь вперёд с колен ровно до той точки, пока поясница не начинает проваливаться вниз.',
    commonMistakes:
      'Провал поясницы вниз в крайней точке, возврат назад только за счёт сгибания бёдер без включения пресса.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-kneeling-crunch', 'machine-crunch']
  },
  {
    seedKey: 'standing-calf-raise',
    name: 'Подъёмы на носки стоя',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 20 },
    instructions:
      'Прямые колени максимально включают икроножную мышцу. Выдерживайте 1–2 секунды в глубоком растяжении внизу, поднимайтесь на большой палец и подушечку стопы с паузой наверху.',
    commonMistakes:
      'Быстрые отскоки на сухожилии, сгибание коленей, неполное растяжение пятки вниз.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['calf-raise', 'seated-calf-raise']
  },
  {
    seedKey: 'seated-calf-raise',
    name: 'Подъёмы на носки сидя',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Согнутое колено (~90°) смещает нагрузку на камбаловидную мышцу, добавляющую толщину нижней части голени. Делайте паузу 1–2 секунды в растяжении внизу.',
    commonMistakes:
      'Подпрыгивание весом без паузы в нижней точке, сдвиг стоп назад на пятки.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['standing-calf-raise', 'calf-raise', 'leg-press-calf-raise']
  },
  {
    seedKey: 'declined-weighted-crunch',
    name: 'Скручивания на наклонной скамье / римском стуле',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 20 },
    instructions:
      'Зафиксируйте голени в валиках и удерживайте диск на груди или у подбородка. Опускайтесь с плавным сгибанием позвоночника, не плюхаясь спиной, и скручивайтесь вверх усилием прямой мышцы живота.',
    commonMistakes:
      'Подъём прямой спиной за счёт подвздошно-поясничной мышцы без скручивания грудной клетки к тазу.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['machine-crunch', 'cable-kneeling-crunch', 'hanging-leg-raise']
  },
  {
    seedKey: 'cable-woodchopper',
    name: '«Дровосек» в кроссовере (косые мышцы и кор)',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['front_delts'],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 16 },
    instructions:
      'Встаньте боком к среднему или верхнему блоку. Почти прямыми руками вращайте грудную клетку по диагонали через весь корпус, сохраняя таз стабильным.',
    commonMistakes:
      'Выполнение движения только руками без ротации корпуса и напряжения мышц кора.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pallof-press', 'cable-kneeling-crunch', 'hanging-leg-raise']
  },
  {
    seedKey: 'pallof-press',
    name: 'Жим Паллофа в блоке (антиротация кора)',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Встаньте боком к блоку на уровне груди, держите рукоятку обеими руками перед солнечным сплетением. Медленно выпрямляйте руки вперёд и удерживайте 1–2 секунды, сопротивляясь скручиванию корпуса к блоку.',
    commonMistakes:
      'Разворот плеч или бёдер к стойке тренажёра, слишком быстрое выталкивание без паузы.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['cable-woodchopper', 'ab-wheel-rollout', 'machine-crunch']
  },
  {
    seedKey: 'leg-press-calf-raise',
    name: 'Жим носками на платформе жима ногами',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'leg_press',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'plates_only',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Установите переднюю часть стоп на нижний край платформы, оставив пятки свободно свисать, а колени почти прямыми (микро-сгиб 5°). Делайте паузу 1–2 секунды в глубоком растяжении и выжимайте платформу на подушечки стоп.',
    commonMistakes:
      'Полное выключение и прогиб коленных суставов назад, пружинящая работа без паузы в нижней точке.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['calf-raise', 'standing-calf-raise', 'seated-calf-raise', 'smith-calf-raise']
  },

  // =========================================================================
  // РАСШИРЕНИЕ: ВАРИАЦИИ В ТРЕНАЖЁРАХ И СО СВОБОДНЫМИ ВЕСАМИ (47 УПРАЖНЕНИЙ)
  // =========================================================================

  // --- Грудь ---
  {
    seedKey: 'flat-dumbbell-chest-fly',
    name: 'Разводка гантелей на горизонтальной скамье',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Лягте на горизонтальную скамью, сведите лопатки. Слегка согните локти (около 15–20°) и разведите гантели по широкой дуге до комфортного растяжения грудных мышц, затем сведите руки обратно без удара гантелей.',
    commonMistakes:
      'Опускание плеч ниже уровня скамьи до боли в суставе, превращение движения в жим за счёт сильного сгибания локтей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['pec-deck-fly', 'dumbbell-chest-fly', 'cable-flat-chest-press']
  },
  {
    seedKey: 'decline-dumbbell-press',
    name: 'Жим гантелей на скамье с обратным наклоном',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Зафиксируйте ноги в валиках скамьи с углом −15…−25°. Опускайте гантели к нижней границе грудных с предплечьями строго вертикально, выжимайте по лёгкой дуге внутрь.',
    commonMistakes:
      'Слишком крутой наклон головы вниз, увод локтей перпендикулярно корпусу, отбив гантелей внизу.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['decline-barbell-press', 'decline-smith-press', 'decline-hammer-chest-press', 'dips']
  },
  {
    seedKey: 'decline-barbell-press',
    name: 'Жим штанги на скамье с обратным наклоном',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Закрепите голени под упорами, сведите лопатки и снимите штангу со стоек. Плавно опускайте гриф к нижнему краю груди и выжимайте вверх без отрыва таза.',
    commonMistakes:
      'Работа без страхующего или ограничителей с большим весом, увод грифа слишком высоко к ключицам.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['decline-smith-press', 'decline-dumbbell-press', 'decline-hammer-chest-press']
  },
  {
    seedKey: 'dumbbell-pullover',
    name: 'Пуловер с гантелью лёжа',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['back', 'triceps'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Лягте на скамью вдоль или поперёк верхом спины, удерживая одну гантель обеими ладонями за верхний диск. С чуть согнутыми локтями опустите гантель за голову на глубоком вдохе и подконтрольно верните к линии груди.',
    commonMistakes:
      'Чрезмерный прогиб поясницы при опускании гантели, сильное сгибание локтей в стиле французского жима.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['machine-pullover', 'straight-arm-cable-pulldown', 'pec-deck-fly']
  },
  {
    seedKey: 'decline-hammer-chest-press',
    name: 'Жим вниз на нижнюю часть груди в хаммере',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Отрегулируйте сиденье так, чтобы рукоятки находились на уровне нижней трети грудных. Сведите лопатки, прижмите спину к подушке и выжимайте рычаги вперёд-вниз, не выводя плечи из-за спинки.',
    commonMistakes:
      'Подъём плеч к ушам, округление грудного отдела и отрыв спины от опоры в конце подхода.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['decline-smith-press', 'dips', 'cable-crossover-high-to-low']
  },
  {
    seedKey: 'assisted-dips-machine',
    name: 'Отжимания на брусьях в гравитроне',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'front_delts'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Установите вес противовеса на стеке (чем меньше число, тем тяжелее подход). Встаньте коленями или стопами на платформу, слегка наклоните корпус вперёд и опускайтесь до угла ~90° в локтях без провала плеч.',
    commonMistakes:
      'Резкий старт вверх с рывком, укороченная амплитуда, провисание в плечевых суставах внизу.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['dips', 'dip-machine', 'decline-hammer-chest-press']
  },
  {
    seedKey: 'incline-cable-chest-press',
    name: 'Жим в кроссовере сидя на наклонной скамье, 30°',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['front_delts', 'triceps'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Поставьте наклонную скамью (30°) по центру кроссовера, установите блоки внизу. Выжимайте D-рукоятки вверх и слегка внутрь на уровне верхней груди, удерживая постоянное натяжение тросов.',
    commonMistakes:
      'Неравномерная настройка блоков справа и слева, разведение локтей выше линии плеч.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['incline-dumbbell-press-30', 'incline-smith-press-30', 'cable-crossover-low-to-high']
  },

  // --- Спина ---
  {
    seedKey: 'chin-ups',
    name: 'Подтягивания обратным хватом',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 12 },
    instructions:
      'Возьмитесь за перекладину ладонями к себе на ширине плеч. Опустите лопатки, ведите локти вниз к рёбрам и тяните верх груди к турнику, сохраняя плавный спуск до полного выпрямления рук.',
    commonMistakes:
      'Укороченная амплитуда без выпрямления рук внизу, замах коленями и скругление плеч наверху.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['pull-ups', 'close-grip-lat-pulldown', 'assisted-pull-ups-machine']
  },
  {
    seedKey: 'assisted-pull-ups-machine',
    name: 'Подтягивания в гравитроне',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Выберите вес противовеса (уменьшайте его по мере роста силы). Из полного виса опустите плечи и тяните грудь вверх к перекладине, сводя лопатки к центру спины.',
    commonMistakes:
      'Отталкивание от платформы ногами в нижней точке, раскачка тазом, неполный спуск.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['pull-ups', 'lat-pulldown', 'hammer-lat-pulldown']
  },
  {
    seedKey: 'landmine-tbar-row',
    name: 'Тяга Т-грифа в наклоне (штанга в упоре / Landmine)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Уприте один конец грифа в угол или стакан-ландмайн, зацепите V-рукоятку под втулкой. Наклонитесь в тазобедренном суставе с ровной поясницей (~35–45°) и тяните блины к низу груди.',
    commonMistakes:
      'Округление поясницы, подброс веса разгибанием спины вверх.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['chest-supported-tbar-row', 'barbell-bent-over-row', 'hammer-iso-lateral-row']
  },
  {
    seedKey: 'pendlay-row',
    name: 'Тяга штанги с пола (Pendlay Row)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 5, max: 10 },
    instructions:
      'Установите корпус почти параллельно полу, штанга на полу в каждом повторении. Мощно протяните гриф к низу груди или солнечному сплетению с паузой и опустите обратно на пол до полной остановки.',
    commonMistakes:
      'Подъём угла корпуса вверх, отсутствие паузы на полу, тяга только руками без приведения лопаток.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['barbell-bent-over-row', 'chest-supported-tbar-row', 'smith-bent-over-row']
  },
  {
    seedKey: 'smith-bent-over-row',
    name: 'Тяга штанги в наклоне в тренажёре Смита',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Наклоните корпус примерно под 40–45°, сохраняя прогиб в пояснице. По вертикальной траектории направляющих тяните гриф к нижней части живота и плавно опускайте до растяжения широчайших.',
    commonMistakes:
      'Слишком близкая или далёкая стойка относительно грифа, поддёргивание трапециями вверх.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['barbell-bent-over-row', 'seated-cable-row', 'chest-supported-tbar-row']
  },
  {
    seedKey: 'hammer-lat-pulldown',
    name: 'Вертикальная тяга в хаммере (рычажная)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'hammer',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Отрегулируйте сиденье и прижмите бёдра под валик. Потяните рычаги сверху вниз по сходящейся дуге, направляя локти к бокам корпуса и фиксируя сокращение широчайших.',
    commonMistakes:
      'Отклон корпуса сильно назад, укороченное разгибание рук в верхней точке.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lat-pulldown', 'neutral-grip-lat-pulldown', 'pull-ups']
  },
  {
    seedKey: 'single-arm-cable-row',
    name: 'Горизонтальная тяга одной рукой в блоке',
    primaryMuscles: ['back'],
    secondaryMuscles: ['biceps', 'rear_delts'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Сядьте или встаньте в полувыпад напротив нижнего/среднего блока с D-рукояткой. Позвольте лопатке мягко податься вперёд в конце фазы опускания, затем тяните локоть назад к поясу без скручивания корпуса.',
    commonMistakes:
      'Сильный разворот плеча за рукой вперёд или рывок корпусом назад.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['single-arm-hammer-row', 'dumbbell-one-arm-row', 'seated-cable-row']
  },
  {
    seedKey: 'inverted-row',
    name: 'Австралийские подтягивания (горизонтальные к перекладине)',
    primaryMuscles: ['back'],
    secondaryMuscles: ['rear_delts', 'biceps'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Установите гриф на уровне таза или груди, повисните снизу, вытянув тело в прямую линию от пяток до макушки. Подтягивайте грудь к грифу за счёт сведения лопаток (для усложнения ставьте ноги на скамью или надевайте жилет).',
    commonMistakes:
      'Провисание таза вниз, выдвижение головы вперёд к грифу вместо грудной клетки.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['seated-cable-row', 'chest-supported-tbar-row', 'wide-grip-seated-cable-row']
  },
  {
    seedKey: 'machine-pullover',
    name: 'Пуловер в рычажном / блочном тренажёре',
    primaryMuscles: ['back'],
    secondaryMuscles: ['chest', 'triceps'],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Отрегулируйте кресло так, чтобы ось вращения тренажёра совпадала с плечевыми суставами. Прижмите спину, упритесь предплечьями в подушки или возьмитесь за дугу и тяните рычаг вниз до уровня бёдер дугой без рывка.',
    commonMistakes:
      'Смещение плеч вверх в фазе растяжения, толчок прессом вместо тяги широчайшими.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['straight-arm-cable-pulldown', 'dumbbell-pullover', 'lat-pulldown']
  },

  // --- Ноги и ягодицы ---
  {
    seedKey: 'single-leg-press',
    name: 'Жим одной ногой в платформе (45°)',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'leg_press',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'plates_only',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Свободную ногу поставьте рядом на пол или держите на весу, рабочую стопу разместите ближе к центру выбранной половины платформы. Плотно прижмите таз и опускайте платформу максимально глубоко без отрыва крестца.',
    commonMistakes:
      'Перекос таза на сиденье, завал рабочего колена внутрь к центру платформы.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['leg-press', 'bulgarian-split-squat', 'step-ups-dumbbell']
  },
  {
    seedKey: 'seated-machine-leg-press',
    name: 'Горизонтальный жим ногами в блочном тренажёре сидя',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Выставьте положение сиденья или упорной плиты под комфортный угол сгиба в коленях (~100–110° в старте). Жмите полной стопой, не допуская отрыва поясницы и полного выпрямления коленей в замок.',
    commonMistakes:
      'Недостаточная глубина амплитуды, отрыв пяток от плиты.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['leg-press', 'hack-squat', 'barbell-back-squat']
  },
  {
    seedKey: 'v-squat-machine',
    name: 'Приседания в V-тренажёре (V-Squat / Power Squat)',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Встаньте лицом к спинке (или спиной — в зависимости от модели и задачи), упритесь плечами в подушки. Опускайтесь в глубокий присед с устойчивой постановкой всей стопы и мощно выжимайтесь вверх.',
    commonMistakes:
      'Отрыв пяток при узкой и низкой постановке стоп, подкручивание таза внизу.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['hack-squat', 'pendulum-squat', 'barbell-back-squat']
  },
  {
    seedKey: 'smith-split-squat',
    name: 'Болгарские / сплит-приседания в тренажёре Смита',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'smith',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Поставьте скамью позади грифа для опоры задней ноги или просто сделайте широкий разноимённый шаг назад. Опускайтесь вертикально вниз, нагружая переднее бедро, и жмите пяткой передней стопы вверх.',
    commonMistakes:
      'Заваливание переднего колена внутрь, слишком короткий шаг, мешающий глубокой посадке.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['bulgarian-split-squat', 'walking-lunges-dumbbell', 'barbell-lunges']
  },
  {
    seedKey: 'barbell-lunges',
    name: 'Выпады со штангой на плечах',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Положите штангу на верх спины, сделайте контролируемый шаг вперёд или назад (обратные выпады устойчивее для коленей). Опустите заднее колено почти до пола и оттолкнитесь ведущей ногой.',
    commonMistakes:
      'Ходьба «по канату» на одной линии (потеря баланса), удар коленом в пол.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['walking-lunges-dumbbell', 'bulgarian-split-squat', 'smith-split-squat']
  },
  {
    seedKey: 'machine-hip-thrust',
    name: 'Ягодичный мост в тренажёре (Hip Thrust)',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings', 'quads'],
    equipment: 'machine',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 8, max: 15 },
    instructions:
      'Зафиксируйте тазовый ремень или подушку, упритесь верхом спины в валик и поставьте голени вертикально в верхней точке. Выталкивайте таз вверх с паузой 1–2 секунды без переразгибания поясницы.',
    commonMistakes:
      'Прогиб поясницы вместо заднего наклона таза в верхней точке, постановка стоп слишком близко или далеко.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['hip-thrust-machine-or-barbell', 'cable-pull-through', 'glute-ham-raise']
  },
  {
    seedKey: 'hip-adduction-machine',
    name: 'Сведение ног в тренажёре сидя (аддуктор)',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['quads', 'hamstrings'],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Сядьте вплотную к спинке, упритесь внутренней стороной бёдер и коленей в подушки. Плавно сведите бёдра до касания и медленно разведите их до комфортного растяжения приводящих мышц.',
    commonMistakes:
      'Стук плитками стека внизу, подпрыгивание тазом и чрезмерно быстрая работа по инерции.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['sumo-goblet-squat', 'hip-abduction-machine', 'leg-press']
  },
  {
    seedKey: 'standing-leg-curl-machine',
    name: 'Сгибание одной ноги стоя в тренажёре',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Настройте валик чуть выше пятки и плотно прижмите переднюю поверхность бедра к опорной подушке. Сгибайте ногу в колене до пикового сокращения без отведения бедра назад или прогиба поясницы.',
    commonMistakes:
      'Рывок тазом назад при тяжёлом весе, отрыв бедра от передней опоры.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-single-leg-curl', 'seated-leg-curl-machine', 'leg-curl-machine']
  },
  {
    seedKey: 'good-morning',
    name: 'Наклоны со штангой на плечах («Доброе утро»)',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['glutes', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Разместите штангу как при приседаниях, чуть согните колени (~10–15°). Отводите таз назад, опуская ровный корпус почти до параллели с чувством натяжения задней поверхности бедра, затем мощно верните таз вперёд.',
    commonMistakes:
      'Округление поясницы, сваливание веса на носки, излишне глубокий наклон с потерей нейтральной спины.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['barbell-romanian-deadlift', 'back-extension', 'glute-ham-raise']
  },
  {
    seedKey: 'trap-bar-deadlift',
    name: 'Становая тяга с трэп-грифом (рамкой)',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['quads', 'glutes', 'back'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 5,
    recommendedRepRange: { min: 5, max: 8 },
    instructions:
      'Встаньте в центр трэп-грифа со стопами на ширине таза, возьмитесь за боковые рукоятки. Зафиксируйте нейтральную спину, нажмите ногами в пол и выпрямитесь, не поддёргивая плечи вверх.',
    commonMistakes:
      'Приседание вперёд с отрывом пяток, скругление поясницы на старте с пола.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['conventional-deadlift', 'sumo-deadlift', 'rack-pull']
  },
  {
    seedKey: 'sumo-goblet-squat',
    name: 'Приседания плие / сумо с гантелью или гирей',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Поставьте ноги широко с разворотом стоп на ~35–45°, держите тяжёлую гантель вертикально в опущенных руках. Опускайтесь с прямой спиной вниз, разводя колени строго по направлению носков.',
    commonMistakes:
      'Заваливание коленей внутрь, сильный наклон корпуса вперёд, отрыв внешних краёв стоп.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['goblet-squat', 'hip-adduction-machine', 'sumo-deadlift']
  },

  // --- Плечи ---
  {
    seedKey: 'seated-barbell-overhead-press',
    name: 'Жим штанги сидя с груди на плечи',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Спинка скамьи установлена под ~80–85°. Снимите гриф со стоек в раме, опускайте подконтрольно к ключицам (чуть отведя подбородок) и выжимайте вверх над центром головы.',
    commonMistakes:
      'Сильный прогиб в пояснице и сползание таза вперёд (превращение жима в наклонный грудной), широкое разведение локтей назад.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['smith-overhead-press', 'barbell-overhead-press', 'seated-dumbbell-shoulder-press']
  },
  {
    seedKey: 'standing-dumbbell-overhead-press',
    name: 'Жим гантелей стоя (армейский с гантелями)',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts', 'triceps', 'abs'],
    equipment: 'dumbbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Напрягите пресс и ягодицы для стабилизации корпуса. Выжимайте гантели от уровня плеч строго вверх без толчка ногами, слегка выводя локти под углом ~30° кпереди.',
    commonMistakes:
      'Запрокидывание поясницы назад, сведение гантелей с соударением вверху, помощь коленями (швунг).',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['seated-dumbbell-shoulder-press', 'barbell-overhead-press', 'arnold-press']
  },
  {
    seedKey: 'dumbbell-front-raise',
    name: 'Подъёмы гантелей перед собой',
    primaryMuscles: ['front_delts'],
    secondaryMuscles: ['side_delts'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Держите гантели перед бёдрами нейтральным или прямым хватом. Поднимайте руки по очереди или одновременно чуть выше уровня плеч без закидывания корпуса назад.',
    commonMistakes:
      'Раскачка корпусом при подъёме тяжёлого веса, подброс плеч к ушам.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['front-raise-cable-or-plate', 'arnold-press', 'seated-dumbbell-shoulder-press']
  },
  {
    seedKey: 'seated-dumbbell-lateral-raise',
    name: 'Отведения гантелей в стороны сидя',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['front_delts'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Сядьте на край скамьи без раскачки ногами, слегка наклоните корпус на 10° вперёд. Отводите гантели через стороны в плоскости лопаток до горизонтали, контролируя спуск.',
    commonMistakes:
      'Разгон весов ногами и поясницей, подъём выше параллели с работой верхних трапеций.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['lateral-raise', 'machine-lateral-raise', 'cable-lateral-raise-behind-back']
  },
  {
    seedKey: 'bent-over-dumbbell-rear-delt-fly',
    name: 'Махи гантелями в наклоне стоя на заднюю дельту',
    primaryMuscles: ['rear_delts'],
    secondaryMuscles: ['back'],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Отведите таз назад и наклоните корпус почти до параллели с полом, удерживая поясницу нейтрально. Отводите слегка согнутые руки в стороны чуть вперёд, стараясь не сводить лопатки чрезмерно сильно.',
    commonMistakes:
      'Подъём корпуса вверх во время подхода, движение через сведение трапеций и ромбовидных.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['incline-dumbbell-rear-delt-fly', 'reverse-pec-deck', 'reverse-cable-fly']
  },
  {
    seedKey: 'cable-upright-row',
    name: 'Протяжка к подбородку на нижнем блоке',
    primaryMuscles: ['side_delts'],
    secondaryMuscles: ['front_delts', 'back'],
    equipment: 'cable',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Прикрепите широкую прямую рукоятку или канат к нижнему блоку. Ведите локти широко вверх и в стороны до уровня груди/подбородка, не заворачивая кисти выше локтей.',
    commonMistakes:
      'Слишком узкий хват на прямой рукоятке, вызывающий дискомфорт в плечах.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['barbell-upright-row', 'lateral-raise', 'machine-lateral-raise']
  },

  // --- Бицепс ---
  {
    seedKey: 'hammer-preacher-curl',
    name: 'Сгибания на бицепс в хаммере (рычажный Скотт)',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'hammer',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 8, max: 12 },
    instructions:
      'Установите сиденье так, чтобы подмышки плотно лежали на верхнем крае пюпитра. Разгибайте руки подконтрольно без удара сустава и плавно сгибайте на бицепс без отрыва плеч.',
    commonMistakes:
      'Отрыв локтей от пюпитра при подъёме веса, закидывание корпуса назад.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['machine-preacher-curl', 'ez-bar-preacher-curl', 'dumbbell-preacher-curl']
  },
  {
    seedKey: 'dumbbell-preacher-curl',
    name: 'Сгибание одной руки с гантелью на скамье Скотта',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Плотно уприте заднюю часть плеча в наклонную подушку скамьи Скотта. Опускайте гантель до почти полного выпрямления без резкого сброса внизу и поднимайте на бицепс до пиковой точки.',
    commonMistakes:
      'Разворот корпуса в сторону рабочей руки, слишком резкое разгибание локтя в нижней точке.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['ez-bar-preacher-curl', 'machine-preacher-curl', 'concentration-curl']
  },
  {
    seedKey: 'spider-curl',
    name: 'Паучьи сгибания с гантелями / EZ-грифом на скамье',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Лягте животом на наклонную скамью (45°), свободно свесив руки вертикально вниз перед ней. Сгибайте руки в локтях, не уводя плечи назад и делая короткую паузу в верхней точке пика.',
    commonMistakes:
      'Отрыв груди от спинки скамьи и отведение локтей назад за линию корпуса.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['ez-bar-preacher-curl', 'incline-dumbbell-biceps-curl', 'bayesian-cable-curl']
  },
  {
    seedKey: 'reverse-barbell-curl',
    name: 'Сгибания рук со штангой / EZ-грифом обратным хватом',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'barbell',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Возьмитесь за гриф хватом сверху (ладонями вниз) на ширине плеч. Прижмите локти по бокам корпуса и поднимайте вес вверх, нагружая брахиалис, предплечья и бицепс.',
    commonMistakes:
      'Излом кистей вниз, уход локтей далеко вперёд, раскачка поясницей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-hammer-curl', 'cable-rope-hammer-curl', 'ez-bar-curl']
  },
  {
    seedKey: 'high-cable-biceps-curl',
    name: 'Сгибания рук в верхнем кроссовере («Двойной бицепс»)',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Встаньте точно по центру кроссовера, возьмите верхние D-рукоятки хватом снизу на вытянутых в стороны руках параллельно полу. Фиксируя локти на высоте плеч, сгибайте предплечья к вискам и фиксируйте пик.',
    commonMistakes:
      'Опускание локтей вниз к рёбрам, рывки плечами и скручивание корпуса.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['bayesian-cable-curl', 'cable-biceps-curl-v', 'dumbbell-biceps-curl']
  },

  // --- Трицепс ---
  {
    seedKey: 'close-grip-barbell-bench-press',
    name: 'Жим штанги лёжа узким хватом',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: 'barbell',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 6, max: 10 },
    instructions:
      'Возьмите гриф хватом на ширине плеч или чуть уже (не слишком узко, чтобы не перегружать запястья). Ведите локти вдоль корпуса и опускайте штангу к нижней части груди, мощно выжимайте вверх за счёт трицепсов.',
    commonMistakes:
      'Хват вплотную кулак к кулаку, разведение локтей широко в стороны как при обычном жиме.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['smith-close-grip-bench', 'dip-machine', 'dips']
  },
  {
    seedKey: 'machine-triceps-extension',
    name: 'Разгибания рук на трицепс в тренажёре сидя',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'machine',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 15 },
    instructions:
      'Прижмите спину к опоре и зафиксируйте плечи/локти в подушках или вдоль оси тренажёра. Плавно разгибайте руки до полного сокращения трицепсов и медленно возвращайте рычаги обратно.',
    commonMistakes:
      'Отрыв локтей и помощь весом всего корпуса с наклоном вперёд.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dip-machine', 'cable-triceps-pushdown-v', 'french-press']
  },
  {
    seedKey: 'dumbbell-triceps-kickback',
    name: 'Разгибание руки с гантелью в наклоне (Kickback)',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 1,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Наклоните корпус с упором свободной рукой в скамью, прижмите рабочее плечо параллельно полу. Не двигая плечевой костью, разгибайте предплечье назад до полного выпрямления руки и паузы в пике.',
    commonMistakes:
      'Опускание локтя вниз и раскачка гантели маятником как бицепс-махом.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['single-arm-cable-pushdown', 'cable-triceps-pushdown-rope', 'dumbbell-overhead-triceps-extension']
  },
  {
    seedKey: 'reverse-grip-cable-pushdown',
    name: 'Разгибания на блоке обратным хватом',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
    equipment: 'cable',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 15 },
    instructions:
      'Возьмитесь за прямую перекладину верхнего блока хватом снизу (ладонями к себе) на ширине плеч. Удерживая локти у рёбер, выпрямляйте руки вниз до полного напряжения трицепсов.',
    commonMistakes:
      'Залом кистей назад и уход локтей далеко вперёд.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-triceps-pushdown-v', 'single-arm-cable-pushdown', 'cable-triceps-pushdown-rope']
  },
  {
    seedKey: 'bench-dips',
    name: 'Обратные отжимания на трицепс от скамьи',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['chest', 'front_delts'],
    equipment: 'bodyweight',
    movementType: 'compound',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 10, max: 20 },
    instructions:
      'Упритесь ладонями в край скамьи позади себя, ноги поставьте на пол или на вторую скамью (блин при желании кладут на бёдра). Ведите таз строго вдоль края скамьи вниз до угла ~90° в локтях без завала плеч вперёд.',
    commonMistakes:
      'Слишком глубокое опускание с выворотом передних пучков плеч, отведение таза далеко от скамьи.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dip-machine', 'dips', 'close-grip-barbell-bench-press']
  },

  // --- Икры и пресс ---
  {
    seedKey: 'smith-calf-raise',
    name: 'Подъёмы на носки в тренажёре Смита (с подставкой)',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'smith',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Поставьте устойчивую платформу или степ под гриф Смита. Поместите переднюю часть стоп на край опоры, опускайтесь до паузы 1–2 секунды в глубоком растяжении ахилла и максимально высоко поднимайтесь на носки.',
    commonMistakes:
      'Отбив внизу без паузы, сгибание коленей для облегчения подъёма.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['standing-calf-raise', 'calf-raise', 'leg-press-calf-raise']
  },
  {
    seedKey: 'single-leg-dumbbell-calf-raise',
    name: 'Подъём на носок одной ноги с гантелью',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    equipment: 'dumbbell',
    movementType: 'isolation',
    unilateral: true,
    weightMode: 'standard',
    equipmentBaseWeight: 0,
    weightIncrement: 2,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Встаньте носком рабочей ноги на подставку или ступеньку, в одноимённой руке держите гантель, второй придерживайтесь за стойку для баланса. Работайте по полной амплитуде с паузой в растяжении и на пике.',
    commonMistakes:
      'Торопливое пружинящее движение без задержки внизу, перенос веса на свободную ногу.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['standing-calf-raise', 'smith-calf-raise', 'leg-press-calf-raise']
  },
  {
    seedKey: 'reverse-crunch',
    name: 'Обратные скручивания лёжа / на наклонной скамье',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 1.25,
    recommendedRepRange: { min: 12, max: 20 },
    instructions:
      'Лягте на коврик или наклонную скамью головой вверх и возьмитесь за опору. Согните колени и за счёт подкручивания таза отрывайте крестец к рёбрам, медленно раскатывая спину обратно.',
    commonMistakes:
      'Опускание прямых ног с прогибом поясницы вместо скручивания таза вверх.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['hanging-leg-raise', 'machine-crunch', 'declined-weighted-crunch']
  },
  {
    seedKey: 'weighted-plank',
    name: 'Планка (классическая / с отягощением)',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['front_delts'],
    equipment: 'bodyweight',
    movementType: 'isolation',
    unilateral: false,
    weightMode: 'bodyweight_plus_added',
    equipmentBaseWeight: 0,
    weightIncrement: 2.5,
    recommendedRepRange: { min: 30, max: 90 },
    instructions:
      'Встаньте в упор на предплечья под плечевыми суставами, вытянув корпус в струну. Напрягите пресс, ягодицы и подкрутите таз так, чтобы поясница оставалась нейтральной (ориентир повторений можно использовать как секунды удержания).',
    commonMistakes:
      'Провал поясницы вниз или задирание таза «домиком» вверх.',
    defaultRestSeconds: 60,
    alternativeSeedKeys: ['pallof-press', 'ab-wheel-rollout', 'machine-crunch']
  }
];
