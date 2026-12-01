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
      'Установите скамью под углом около 30°. Сведите лопатки, прижмите ягодицы и стопы к опоре. Опускайте гриф к верхней части груди подконтрольно за 2–3 секунды, выжимайте без отбива.',
    commonMistakes:
      'Чрезмерный угол наклона скамьи (перегрузка передних дельт), разведение локтей под 90°, отрыв таза или отбив грифа от груди.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-dumbbell-press-30', 'hammer-chest-press', 'barbell-bench-press']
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
      'Плотно прижмите поясницу и таз к спинке сиденья. Поставьте стопы на ширине плеч или чуть ниже центра платформы для акцента на квадрицепс. Опускайте платформу до максимального сгибания колен без отрыва таза.',
    commonMistakes:
      'Отрыв поясницы и подкручивание таза в нижней точке, полное выключение коленных суставов наверху, сведение коленей внутрь.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['bulgarian-split-squat', 'leg-extension-machine']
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
      'Держите корпус нейтрально, не заваливайтесь далеко назад. Начинайте тягу с приведения лопаток и ведите локти к нижней части живота с короткой паузой в пиковой точке.',
    commonMistakes:
      'Раскачка корпусом, подъем плеч к ушам, тяга исключительно руками без работы лопаток.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['dumbbell-one-arm-row', 'barbell-bent-over-row', 'lat-pulldown']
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
      'Закрепите манжету на лодыжке, встаньте устойчиво, придерживаясь за стойку. Слегка отведите бедро вперёд или держите колени на одной линии и сгибайте голень плавно до пикового сокращения бицепса бедра.',
    commonMistakes:
      'Рывки корпусом и тазом, смещение колена назад при подъёме веса, резкое бросание веса в негативной фазе.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['smith-romanian-deadlift', 'leg-curl-machine', 'back-extension']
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
      'Слегка наклоните корпус вперёд, отведите руки в плоскости лопаток (на ~20–30° впереди фронтальной плоскости) до уровня плеч. Ведите движение локтями, избегая подъёма трапеций.',
    commonMistakes:
      'Использование слишком большого веса с инерцией, задирание плеч к ушам, разворот кистей вверх большими пальцами.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['reverse-cable-fly']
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
      'Зафиксируйте локти по бокам корпуса и слегка наклонитесь к блоку. Полностью выпрямляйте предплечья вниз за счёт трицепса, контролируя обратное сгибание выше 90°.',
    commonMistakes:
      'Гуляющие вперёд-назад локти, навал всем телом на рукоятку, неполное разгибание.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['french-press', 'dips']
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
      'Отрегулируйте сиденье под свой рост. Скручивайте грудную клетку к тазу за счёт мышц живота на выдохе, фиксируя пиковое сокращение на 1 секунду.',
    commonMistakes:
      'Сгибание только в тазобедренном суставе при прямой спине, тяга руками или инерция шеей.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: []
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
      'Выполняйте в полной амплитуде: опускайте пятки с паузой 1–2 секунды в растяжении и поднимайтесь максимально высоко на носки без пружинистого отскока.',
    commonMistakes:
      'Короткая быстрая пружинистая амплитуда без паузы в нижней точке, сгибание коленей для помощи.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: []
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
      'Встаньте так, чтобы гриф двигался вдоль бёдер и голеней. С лёгким мягким углом в коленях отводите таз назад, сохраняя нейтральную поясницу до глубокого растяжения задней поверхности бедра.',
    commonMistakes:
      'Округление поясницы, избыточное сгибание коленей (превращение в присед), опускание ниже уровня растяжения задней поверхности бедра.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['cable-single-leg-curl', 'back-extension']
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
      'Зафиксируйте бёдра валиком. Опустите плечи вниз, начните движение с опускания лопаток и тяните рукоять к верхней части груди, сохраняя умеренный наклон корпуса назад.',
    commonMistakes:
      'Сильное отклонение назад с раскачкой, недоведение лопаток вверх в верхней точке, завал плеч вперёд внизу.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['pull-ups', 'seated-cable-row']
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
      'Настройте высоту сиденья так, чтобы рукояти находились на уровне середины или нижней трети груди. Сведите лопатки к спинке и выжимайте по дуге без отрыва плеч.',
    commonMistakes:
      'Слишком высокое положение сиденья, выведение плеч вперёд в конце жима, потеря контакта спины со спинкой.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-smith-press-30', 'flat-dumbbell-press', 'barbell-bench-press']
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
      'Поставьте тыльную сторону стопы задней ноги на скамью невысоко. Опускайтесь вниз за счёт сгибания переднего колена и лёгкого отведения таза, контролируя стабильность колена по линии стопы.',
    commonMistakes:
      'Слишком узкая постановка ног «в одну линию», завал переднего колена внутрь, чрезмерная опора на заднюю ногу.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['leg-press', 'leg-extension-machine']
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
      'Возьмите перекрёстные тросы верхних блоков без рукояток или за петли. Слегка наклонитесь или стойте ровно и отводите прямые (с мягким локтем) руки назад и в стороны по диагонали.',
    commonMistakes:
      'Сильное сведение лопаток вместо акцента на заднюю дельту, сгибание рук в локтях и работа трицепсом.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['lateral-raise']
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
      'Держите локти прижатыми к корпусу или чуть выведенными вперёд. Сгибайте руки плавно без раскачки, полностью разгибая локти внизу для сохранения натяжения троса.',
    commonMistakes:
      'Закидывание веса поясницей, увод локтей назад, неполная амплитуда в нижней точке.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['dumbbell-biceps-curl']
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
      'Лягте на горизонтальную скамью, сведите лопатки. Опускайте гантели под углом 45–60° между плечом и корпусом до уровня груди, затем сводите по дуге вверх.',
    commonMistakes:
      'Разведение локтей на 90°, соударение гантелей наверху, провал плеч вперёд.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-dumbbell-press-30', 'barbell-bench-press', 'hammer-chest-press']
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
      'Установите угол 30°. Держите предплечья вертикально, опускайте гантели глубоко к верхней части груди, сохраняя контроль и напряжение грудных.',
    commonMistakes:
      'Слишком крутой наклон скамьи (45°+), проваливание кистей назад.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['incline-smith-press-30', 'hammer-chest-press']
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
      'Возьмитесь чуть шире плеч, упритесь ногами в пол, создайте умеренный прогиб и сведите лопатки. Опускайте гриф к нижней трети груди с лёгким касанием и выжимайте вверх.',
    commonMistakes:
      'Отбив от груди, отрыв ягодиц от скамьи, разведение локтей в стороны.',
    defaultRestSeconds: 180,
    alternativeSeedKeys: ['flat-dumbbell-press', 'incline-smith-press-30', 'hammer-chest-press']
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
      'Настройте высоту так, чтобы руки двигались на уровне середины груди. Сводите руки полукругом, сохраняя плечи опущенными и отведёнными назад.',
    commonMistakes:
      'Переразгибание плечевых суставов слишком далеко назад, скругление плеч вперёд при сведении.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['hammer-chest-press', 'flat-dumbbell-press']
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
      'Возьмитесь прямым хватом чуть шире плеч. Из полного виса опустите лопатки и тяните грудь к перекладине без рывков ногами. При использовании пояса записывайте добавленный вес.',
    commonMistakes:
      'Раскачка и киппинг, неполное выпрямление рук внизу, задирание подбородка при нехватке амплитуды.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lat-pulldown', 'seated-cable-row']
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
      'Упритесь рукой в скамью, удерживайте спину ровной. Ведите гантель по дуге к поясу, растягивая широчайшую мышцу в нижней точке без разворота таза.',
    commonMistakes:
      'Скручивание позвоночника для помощи рывком, подъём только бицепсом к груди.',
    defaultRestSeconds: 120,
    alternativeSeedKeys: ['seated-cable-row', 'barbell-bent-over-row']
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
      'Наклоните корпус примерно на 45°, сохраняя прогиб в пояснице. Тяните штангу к нижней части живота и контролируйте опускание.',
    commonMistakes:
      'Сильное выпрямление корпуса во время тяги, округление поясницы.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['seated-cable-row', 'dumbbell-one-arm-row']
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
      'Лягте на скамью, слегка отведите плечи назад (~15° от вертикали) для постоянного натяжения длинной головки трицепса. Опускайте гриф за голову и плавно выпрямляйте руки.',
    commonMistakes:
      'Сильное разведение локтей в стороны, смещение локтей к животу при подъёме.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-triceps-pushdown-v', 'dips']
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
      'Слегка наклоните корпус вперёд, опускайтесь подконтрольно до угла около 90° в локтях, сохраняя плечи опущенными. Записывайте добавленное отягощение на поясе.',
    commonMistakes:
      'Провал плеч к ушам в нижней точке, избыточно глубокий спуск при дискомфорте в плечах.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['hammer-chest-press', 'cable-triceps-pushdown-v']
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
      'Совместите ось коленного сустава с осью вращения рычага тренажёра. Разгибайте голени до полного выпрямления с короткой паузой наверху.',
    commonMistakes:
      'Отрыв ягодиц от сиденья, слишком резкое разгибание с инерцией, неправильная регулировка валика.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['leg-press', 'bulgarian-split-squat']
  },
  {
    seedKey: 'leg-curl-machine',
    name: 'Сгибания ног в тренажёре',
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
      'Отрегулируйте упор под свой рост так, чтобы колени совпадали с осью рычага. При высоком росте и несовпадении рычага тренажёра используйте альтернативу — сгибание ноги в нижнем блоке.',
    commonMistakes:
      'Отрыв таза от скамьи при сгибании, несовпадение длины рычага с антропометрией.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-single-leg-curl', 'smith-romanian-deadlift']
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
      'Установите верхний край подушек чуть ниже сгиба тазобедренного сустава. Опускайтесь с ровной спиной и поднимайтесь до нейтральной линии корпуса, сжимая ягодицы и заднюю поверхность бедра.',
    commonMistakes:
      'Избыточный переразгиб поясницы в верхней точке, скругление спины вместо движения в тазу.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['smith-romanian-deadlift', 'cable-single-leg-curl']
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
      'Установите спинку под углом 75–85°, направьте локти немного вперёд в плоскости лопаток. Выжимайте гантели вверх без сильного прогиба в пояснице.',
    commonMistakes:
      'Разведение локтей точно в стороны, сильный отрыв поясницы от спинки.',
    defaultRestSeconds: 150,
    alternativeSeedKeys: ['lateral-raise', 'incline-smith-press-30']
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
      'Сгибайте руки в локтях с плавной супинацией кисти, сохраняя плечи неподвижными у корпуса.',
    commonMistakes:
      'Раскачка корпусом, выведение локтей далеко вперёд.',
    defaultRestSeconds: 90,
    alternativeSeedKeys: ['cable-biceps-curl-v']
  }
];
