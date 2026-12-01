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
  // БАЗОВЫЕ УПРАЖНЕНИЯ ПРОГРАММЫ A/B/C (28 стартовых + новые альтернативы)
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
    equipmentBaseWeight: 46,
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
      'Используйте высокую подставку для глубокого растяжения длинного ахиллова сухожилия. Опускайте пятки с паузой 1–2 секунды внизу, чтобы убрать инерцию отскока, затем максимально высоко поднимайтесь на носки.',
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
      'Отрегулируйте валик и упор под свой рост так, чтобы колени совпадали с осью рычага. При высоком росте, если тренажёр не подходит по антропометрии, используйте сгибание ноги в нижнем блоке или сидячий тренажёр.',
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
      'Лягте грудью на подушку так, чтобы плечи свободно опускались вниз в растяжении. Снимает осевую нагрузку с поясницы (особенно важно при высоком росте). Тяните локти назад и вверх, сводя лопатки.',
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
      'Оптимальный тренажёр для гипертрофии квадрицепсов при высоком росте: дуговая траектория обеспечивает глубочайшее сгибание колен при минимальной нагрузке на поясничный отдел.',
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
      'Выведите стопы немного вперёд относительно линии грифа, чтобы корпус оставался более вертикальным (особенно актуально при длинных бёдрах). Опускайтесь глубоко под контролем.',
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
      'Расположите гриф на верхней части спины, зафиксируйте корпус вдохом в живот. При высоком росте используйте подкладки под пятки или штангетки и чуть более широкую стойку с разворотом носков.',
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
      'Упритесь низом лопаток в скамью (при высоком росте подбирайте высоту опоры так, чтобы голени вверху были вертикальны). Выталкивайте таз вверх с подкручиванием таза и паузой наверху.',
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
    alternativeSeedKeys: ['standing-calf-raise', 'calf-raise']
  }
];
