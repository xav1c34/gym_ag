import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/data/labels';
import type { EquipmentType, Exercise, MuscleGroup } from '@/types';

/**
 * Rich built-in aliases / gym slang / English terms keyed by exercise seedKey.
 * Enables finding exercises by alternative names without altering canonical display names.
 */
export const SEED_EXERCISE_SYNONYMS: Record<string, string[]> = {
  'incline-smith-press-30': ['жим в смите', 'наклонный жим смит', 'верх груди смит', 'incline smith press'],
  'leg-press': ['жим ногами', 'жим платформы', 'платформа', 'лег пресс', 'leg press'],
  'seated-cable-row': ['горизонтальная тяга', 'тяга нижнего блока', 'тяга к поясу', 'гребля', 'seated row', 'cable row'],
  'cable-single-leg-curl': ['сгибание ноги в блоке', 'сгибание голени блок', 'бицепс бедра блок'],
  'lateral-raise': ['махи в стороны', 'махи на плечи', 'разведения гантелей стоя', 'средняя дельта', 'отведения гантелей', 'lateral raise'],
  'cable-triceps-pushdown-v': ['разгибания на блоке', 'трицепс блок', 'пушдаун', 'французский на блоке', 'v-рукоятка', 'pushdown'],
  'machine-crunch': ['скручивания в тренажере', 'пресс тренажер', 'верхний пресс', 'crunch'],
  'calf-raise': ['икры', 'подъем на носки', 'подъемы на икры', 'голень', 'calf raise'],
  'smith-romanian-deadlift': ['румынка в смите', 'рдл смит', 'мертвая тяга смит', 'rdl'],
  'lat-pulldown': ['тяга верхнего блока', 'вертикальная тяга', 'тяга к груди', 'пулдаун', 'lat pulldown'],
  'hammer-chest-press': ['хаммер на грудь', 'жим в хаммере', 'рычажный жим грудь', 'hammer strength'],
  'bulgarian-split-squat': ['болгарские выпады', 'болгарский присед', 'сплит-присед', 'выпады на одной ноге'],
  'reverse-cable-fly': ['обратная бабочка в блоке', 'задняя дельта в кроссовере', 'махи в блоке назад', 'разведения в блоке на заднюю дельту'],
  'cable-biceps-curl-v': ['бицепс в нижнем блоке', 'сгибания на блоке', 'подъем на бицепс в блоке'],
  'flat-dumbbell-press': ['жим гантелей горизонтально', 'жим гантелей на прямой скамье', 'грудь гантели'],
  'incline-dumbbell-press-30': ['жим гантелей под углом', 'наклонный жим с гантелями', 'верх груди гантели'],
  'barbell-bench-press': ['жим лежа', 'классический жим', 'жим штанги от груди', 'бенч пресс', 'bench press'],
  'pec-deck-fly': ['бабочка', 'пек дек', 'пекдек', 'сведение рук в тренажере', 'баттерфляй', 'pec deck'],
  'pull-ups': ['подтягивания на турнике', 'турник', 'перекладина', 'pullups', 'pull ups'],
  'dumbbell-one-arm-row': ['тяга гантели одной рукой', 'тяга гантели к поясу', 'тяга гантели с упором', 'db row'],
  'barbell-bent-over-row': ['тяга штанги в наклоне к поясу', 'тяга ятса', 'тяга штанги к животу', 'bent over row'],
  'french-press': ['французский жим лежа', 'скалка', 'skullcrusher', 'ез-гриф трицепс', 'ez трицепс'],
  dips: ['отжимания на брусьях', 'брусья', 'dips'],
  'leg-extension-machine': ['разгибание ног сидя', 'квадрицепс тренажер', 'разгибания голени', 'leg extension'],
  'leg-curl-machine': ['сгибания ног лежа', 'бицепс бедра лежа', 'сгибатель бедра', 'lying leg curl'],
  'back-extension': ['гиперэкстензия', 'разгибание спины', 'лодочка', 'римский стул', 'hyperextension'],
  'seated-dumbbell-shoulder-press': ['жим гантелей вверх', 'плечи гантели сидя', 'жим на дельты'],
  'dumbbell-biceps-curl': ['сгибания с гантелями стоя', 'подъем гантелей на бицепс', 'супинация'],
  'incline-barbell-press': ['наклонный жим штанги', 'жим штанги вверх головой', 'верх груди штанга'],
  'smith-flat-bench-press': ['жим лежа в смите', 'горизонтальный жим смит'],
  'incline-hammer-chest-press': ['наклонный хаммер', 'верх груди хаммер', 'рычажный наклонный жим'],
  'cable-crossover-low-to-high': ['кроссовер снизу вверх', 'нижний кроссовер на верх груди', 'сведения снизу'],
  'cable-crossover-high-to-low': ['кроссовер сверху вниз', 'верхний кроссовер на низ груди', 'сведения сверху'],
  'dumbbell-chest-fly': ['разведение гантелей лежа', 'разводка с гантелями', 'растяжка грудных гантелями'],
  'chest-supported-tbar-row': ['т-гриф', 'т гриф', 'тяга т-грифа', 't-bar row', 'тяга с упором в грудь'],
  'hammer-iso-lateral-row': ['тяга в хаммере', 'рычажная тяга на спину', 'изолатеральная тяга'],
  'neutral-grip-lat-pulldown': ['тяга верхнего блока параллельным хватом', 'узкая вертикальная тяга'],
  'single-arm-cable-pulldown': ['тяга одной рукой сверху', 'односторонняя вертикальная тяга'],
  'straight-arm-cable-pulldown': ['пуловер в блоке стоя', 'пуловер прямыми руками', 'тяга прямыми руками'],
  'chest-supported-dumbbell-row': ['тяга гантелей на наклонной скамье', 'паучья тяга с гантелями', 'spider row'],
  'cable-face-pull': ['фейс пул', 'фейспул', 'тяга к лицу', 'face pull', 'задняя дельта канат'],
  'hack-squat': ['гакк приседания', 'гакк-присед', 'гак присед', 'hack squat', 'тренажер гакка'],
  'pendulum-squat': ['маятниковый присед', 'пендулум', 'pendulum squat'],
  'smith-squat': ['присед в смите', 'приседания смит'],
  'barbell-back-squat': ['присед со штангой', 'классические приседания', 'приседания на спине', 'back squat'],
  'walking-lunges-dumbbell': ['выпады в движении', 'шагающие выпады', 'проходка с выпадами', 'lunges'],
  'barbell-romanian-deadlift': ['румынка со штангой', 'рдл штанга', 'rdl barbell'],
  'dumbbell-romanian-deadlift': ['румынка с гантелями', 'рдл с гантелями', 'мертвая тяга гантели'],
  'seated-leg-curl-machine': ['сгибание ног сидя в тренажере', 'seated leg curl', 'бицепс бедра сидя'],
  'hip-thrust-machine-or-barbell': ['ягодичный мост', 'хип траст', 'подъем таза со штангой', 'hip thrust'],
  'cable-pull-through': ['пул тру', 'протяжка между ног', 'pull through'],
  'cable-lateral-raise-behind-back': ['отведение в блоке из-за спины', 'махи в нижнем блоке', 'средняя дельта в блоке'],
  'machine-lateral-raise': ['махи в тренажере', 'отведения на среднюю дельту в тренажере'],
  'smith-overhead-press': ['жим вверх в смите', 'плечи в смите сидя'],
  'barbell-overhead-press': ['армейский жим', 'жим штанги стоя', 'охп', 'ohp', 'военный жим', 'overhead press'],
  'reverse-pec-deck': ['обратная бабочка', 'разведения назад в тренажере', 'задняя дельта бабочка', 'reverse pec deck'],
  'incline-dumbbell-rear-delt-fly': ['махи в наклоне на скамье', 'разводка на заднюю дельту'],
  'incline-dumbbell-biceps-curl': ['бицепс на наклонной скамье', 'сгибания сидя под углом'],
  'bayesian-cable-curl': ['баесиан', 'бейесиан', 'bayesian curl', 'бицепс в кроссовере из-за спины'],
  'dumbbell-hammer-curl': ['молотки', 'молотковые сгибания', 'hammer curl'],
  'ez-bar-preacher-curl': ['скамья скотта', 'парта скотта', 'скотт с ез грифом', 'preacher curl'],
  'cable-overhead-triceps-extension': ['французский жим в блоке из-за головы', 'канат из-за головы', 'overhead extension'],
  'dumbbell-overhead-triceps-extension': ['французский жим с гантелью сидя', 'гантель из-за головы'],
  'smith-close-grip-bench': ['жим узким хватом смит', 'узкий жим в смите'],
  'cable-triceps-pushdown-rope': ['разгибания с канатом на трицепс', 'веревка трицепс', 'rope pushdown'],
  'cable-kneeling-crunch': ['молитва на пресс', 'скручивания на коленях в блоке', 'prayer crunch'],
  'hanging-leg-raise': ['подъем ног на турнике', 'уголок на турнике', 'leg raise', 'нижний пресс'],
  'ab-wheel-rollout': ['ролик для пресса', 'колесо для пресса', 'ab wheel'],
  'standing-calf-raise': ['икры стоя', 'подъемы на носки стоя'],
  'seated-calf-raise': ['икры сидя', 'камбаловидная мышца', 'подъем на носки сидя'],
  'decline-smith-press': ['жим вниз головой смит', 'обратный наклон смит'],
  'machine-chest-press': ['жим от груди сидя в тренажере', 'chest press machine'],
  'cable-flat-chest-press': ['жим в кроссовере', 'жим тросов от груди'],
  'single-arm-cable-chest-fly': ['сведение одной рукой в блоке', 'кроссовер одной рукой'],
  'push-ups-weighted': ['отжимания', 'отжимания с блином', 'push ups'],
  'close-grip-lat-pulldown': ['тяга блока узким обратным хватом', 'обратный хват спина'],
  'single-arm-hammer-row': ['тяга в хаммере одной рукой', 'односторонняя рычажная тяга'],
  'wide-grip-seated-cable-row': ['широкая горизонтальная тяга к груди', 'верх спины блок'],
  'rack-pull': ['рэк пул', 'тяга с плинтов', 'rack pull', 'тяга с колен'],
  'barbell-shrugs': ['шраги со штангой', 'трапеция штанга', 'shrugs'],
  'dumbbell-shrugs': ['шраги с гантелями', 'трапеция гантели'],
  'front-squat': ['фронтальный присед', 'приседания со штангой на груди', 'front squat'],
  'goblet-squat': ['гоблет присед', 'кубковые приседания', 'присед с гантелью у груди', 'goblet squat'],
  'sissy-squat-bench': ['сисси присед', 'sissy squat'],
  'step-ups-dumbbell': ['зашагивания', 'подъем на тумбу', 'step ups'],
  'single-leg-extension': ['разгибание одной ноги'],
  'conventional-deadlift': ['классическая становая', 'становая тяга', 'deadlift'],
  'sumo-deadlift': ['становая сумо', 'тяга сумо', 'sumo deadlift'],
  'single-leg-rdl-dumbbell': ['румынка на одной ноге', 'пистолетик рдл', 'ласточка с гантелью'],
  'hip-abduction-machine': ['разведение ног в тренажере', 'отведение бедра', 'абдуктор', 'abduction'],
  'cable-glute-kickback': ['махи ногой назад в блоке', 'отведение ноги в кроссовере', 'kickback'],
  'glute-ham-raise': ['гхд', 'ghd', 'глат хэм рейз'],
  'arnold-press': ['жим арнольда', 'arnold press'],
  'machine-shoulder-press': ['жим в тренажере на плечи', 'жим сидя в тренажере дельты'],
  'hammer-shoulder-press': ['жим на плечи в хаммере', 'рычажный жим вверх'],
  'front-raise-cable-or-plate': ['подъем перед собой', 'махи перед собой', 'передняя дельта'],
  'lean-away-cable-lateral-raise': ['махи в сторону в блоке с наклоном', 'отведение в кроссовере'],
  'barbell-upright-row': ['тяга штанги к подбородку', 'протяжка', 'upright row'],
  'ez-bar-curl': ['подъем штанги на бицепс', 'пшнб', 'бицепс со штангой', 'ез гриф бицепс'],
  'concentration-curl': ['концентрированный подъем', 'концентрированные сгибания на бицепс'],
  'cable-rope-hammer-curl': ['молотки в блоке с канатом', 'молот на нижнем блоке'],
  'machine-preacher-curl': ['бицепс в тренажере скотта', 'тренажер скотта'],
  'dumbbell-skullcrusher': ['французский жим гантелями лежа'],
  'single-arm-cable-pushdown': ['разгибание трицепса одной рукой в блоке'],
  'cable-katana-extension': ['катана', 'katana extension', 'перекрестные разгибания'],
  'dip-machine': ['тренажер брусья', 'жим книзу на трицепс'],
  'declined-weighted-crunch': ['пресс на наклонной скамье', 'римский стул пресс'],
  'cable-woodchopper': ['дровосек', 'woodchopper', 'косые мышцы в блоке'],
  'pallof-press': ['жим паллофа', 'палоф', 'антиротация', 'pallof'],
  'leg-press-calf-raise': ['жим носками в платформе', 'икры в жиме ногами'],
  'flat-dumbbell-chest-fly': ['разводка гантелей лежа', 'сведения гантелей горизонтально', 'dumbbell fly'],
  'decline-dumbbell-press': ['жим гантелей вниз головой', 'низ груди гантели', 'decline dumbbell press'],
  'decline-barbell-press': ['жим штанги вниз головой', 'жим в обратном наклоне штанга', 'decline bench press'],
  'dumbbell-pullover': ['пуловер с гантелью', 'пуловер лежа', 'pullover'],
  'decline-hammer-chest-press': ['хаммер на низ груди', 'жим вниз в хаммере', 'decline hammer'],
  'assisted-dips-machine': ['брусья в гравитроне', 'гравитрон брусья', 'отжимания с противовесом'],
  'incline-cable-chest-press': ['жим в кроссовере под углом', 'наклонный жим в блоке', 'incline cable press'],
  'chin-ups': ['подтягивания обратным хватом', 'подтягивания на бицепс', 'chin ups', 'chinups'],
  'assisted-pull-ups-machine': ['подтягивания в гравитроне', 'гравитрон подтягивания', 'assisted pull ups'],
  'landmine-tbar-row': ['т-гриф штанга', 'т гриф свободный вес', 'ландмайн тяга', 'landmine row', 't-bar'],
  'pendlay-row': ['тяга пендли', 'пендли роу', 'тяга штанги с пола', 'pendlay row'],
  'smith-bent-over-row': ['тяга в смите в наклоне', 'тяга штанги в смите', 'smith row'],
  'hammer-lat-pulldown': ['вертикальная тяга в хаммере', 'пулдаун хаммер', 'рычажная тяга сверху', 'hammer pulldown'],
  'single-arm-cable-row': ['тяга блока одной рукой', 'горизонтальная тяга одной рукой', 'single arm cable row'],
  'inverted-row': ['австралийские подтягивания', 'горизонтальные подтягивания', 'inverted row'],
  'machine-pullover': ['пуловер в тренажере', 'наутилус пуловер', 'machine pullover'],
  'single-leg-press': ['жим одной ногой', 'жим платформы одной ногой', 'single leg press'],
  'seated-machine-leg-press': ['горизонтальный жим ногами', 'жим ногами сидя тренажер', 'seated leg press'],
  'v-squat-machine': ['v-скват', 'в-скват', 'пауэр скват', 'v squat', 'power squat'],
  'smith-split-squat': ['выпады в смите', 'болгарские в смите', 'сплит присед смит', 'smith split squat'],
  'barbell-lunges': ['выпады со штангой', 'выпады назад штанга', 'barbell lunges'],
  'machine-hip-thrust': ['ягодичный мост в тренажере', 'хип траст тренажер', 'machine hip thrust'],
  'hip-adduction-machine': ['сведение ног в тренажере', 'аддуктор', 'приводящие бедра', 'adduction'],
  'standing-leg-curl-machine': ['сгибание ноги стоя в тренажере', 'бицепс бедра стоя', 'standing leg curl'],
  'good-morning': ['доброе утро', 'гуд морнинг', 'наклоны со штангой', 'good morning'],
  'trap-bar-deadlift': ['трэп гриф', 'треп гриф', 'становая в рамке', 'trap bar deadlift', 'гексагональный гриф'],
  'sumo-goblet-squat': ['приседания плие', 'плие с гантелью', 'сумо присед гантель', 'sumo goblet squat'],
  'seated-barbell-overhead-press': ['жим штанги сидя', 'жим с груди сидя', 'seated overhead press'],
  'standing-dumbbell-overhead-press': ['армейский жим гантелей', 'жим гантелей стоя', 'standing shoulder press'],
  'dumbbell-front-raise': ['подъемы гантелей перед собой', 'махи перед собой гантели', 'front raise'],
  'seated-dumbbell-lateral-raise': ['махи сидя с гантелями', 'отведения сидя плечи', 'seated lateral raise'],
  'bent-over-dumbbell-rear-delt-fly': ['махи в наклоне стоя', 'задняя дельта гантели стоя', 'rear delt fly'],
  'cable-upright-row': ['протяжка в блоке', 'тяга к подбородку в блоке', 'cable upright row'],
  'hammer-preacher-curl': ['бицепс в хаммере', 'скотт в хаммере', 'рычажный скотт', 'hammer curl machine'],
  'dumbbell-preacher-curl': ['скотт с гантелью', 'бицепс на скамье скотта одной рукой', 'dumbbell preacher curl'],
  'spider-curl': ['паучьи сгибания', 'спайдер керл', 'spider curl'],
  'reverse-barbell-curl': ['сгибания обратным хватом', 'предплечья штанга', 'брахиалис штанга', 'reverse curl'],
  'high-cable-biceps-curl': ['двойной бицепс в кроссовере', 'верхний блок бицепс', 'high cable curl'],
  'close-grip-barbell-bench-press': ['жим узким хватом штанга', 'узкий жим лежа', 'close grip bench press'],
  'machine-triceps-extension': ['разгибания на трицепс в тренажере', 'трицепс машина', 'triceps extension machine'],
  'dumbbell-triceps-kickback': ['кикбэк', 'разгибания с гантелью в наклоне', 'отведение назад трицепс', 'kickback'],
  'reverse-grip-cable-pushdown': ['разгибания обратным хватом на блоке', 'обратный пушдаун', 'reverse pushdown'],
  'bench-dips': ['обратные отжимания от скамьи', 'отжимания от лавки на трицепс', 'bench dips'],
  'smith-calf-raise': ['икры в смите', 'подъем на носки в смите', 'smith calf raise'],
  'single-leg-dumbbell-calf-raise': ['икры на одной ноге с гантелью', 'голень гантель', 'single leg calf raise'],
  'reverse-crunch': ['обратные скручивания', 'нижний пресс лежа', 'подъем таза', 'reverse crunch'],
  'weighted-plank': ['планка', 'планка с блином', 'plank']
};

/**
 * Bidirectional token equivalence groups so queries work even for custom user exercises.
 */
const QUERY_TOKEN_GROUPS: string[][] = [
  ['жим', 'press', 'бенч'],
  ['лежа', 'горизонт', 'flat', 'bench'],
  ['наклон', 'верх', 'incline', '30'],
  ['обратн', 'вниз', 'decline'],
  ['тяга', 'row', 'гребля'],
  ['верхнего', 'вертикальн', 'к груди', 'пулдаун', 'pulldown'],
  ['нижнего', 'горизонтальн', 'к поясу'],
  ['турник', 'подтягиван', 'перекладин'],
  ['гравитрон', 'противовес', 'ассист', 'assisted'],
  ['пуловер', 'pullover'],
  ['брусья', 'брусьев', 'dips'],
  ['присед', 'приседан', 'скват', 'squat'],
  ['выпад', 'сплит', 'болгарск', 'lunge'],
  ['румынк', 'румынск', 'рдл', 'rdl', 'мертв'],
  ['станов', 'deadlift', 'дедлифт'],
  ['икр', 'носк', 'голен', 'камбаловид', 'calf'],
  ['пресс', 'живот', 'скручиван', 'косые', 'кор', 'планк', 'crunch', 'abs', 'plank'],
  ['груд', 'грудь', 'грудн', 'chest', 'пек', 'бабочк'],
  ['спин', 'широча', 'трапец', 'ромб', 'back', 'lat'],
  ['квадр', 'квадрицепс', 'ноги', 'бедр', 'quads'],
  ['задняя', 'бицепс бедра', 'hamstrings', 'ягодиц', 'поп', 'glutes', 'мост', 'аддуктор'],
  ['плеч', 'дельт', 'махи', 'отведен', 'delts', 'shoulder'],
  ['бицепс', 'руки', 'молотк', 'скотт', 'пауч', 'biceps', 'curl'],
  ['трицепс', 'руки', 'французск', 'скалк', 'пушдаун', 'кикбэк', 'triceps', 'kickback'],
  ['смит', 'smith'],
  ['блок', 'кроссовер', 'трос', 'канат', 'cable'],
  ['гантел', 'dumbbell'],
  ['штанг', 'гриф', 'ез', 'ez', 'трэп', 'ландмайн', 'barbell'],
  ['хаммер', 'рычажн', 'hammer'],
  ['тренажер', 'машин', 'machine']
];

export type MuscleFilterOption = MuscleGroup | 'all' | 'shoulders_all' | 'legs_all' | 'arms_all';

export interface ExerciseFilterOptions {
  query?: string;
  muscle?: MuscleFilterOption;
  equipment?: EquipmentType | 'all';
  onlyCustom?: boolean;
  includeArchived?: boolean;
  prioritizeIds?: Set<string>;
}

export interface ExerciseSearchMatch {
  exercise: Exercise;
  matchedViaAlias: string | null;
  score: number;
}

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`()[\]{},.;:!?°/+\\—–-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesMuscleFilter(ex: Exercise, filter: MuscleFilterOption): boolean {
  if (filter === 'all') return true;
  const allMuscles = new Set<MuscleGroup>([...ex.primaryMuscles, ...ex.secondaryMuscles]);

  if (filter === 'shoulders_all') {
    return (
      allMuscles.has('front_delts') ||
      allMuscles.has('side_delts') ||
      allMuscles.has('rear_delts')
    );
  }
  if (filter === 'legs_all') {
    return (
      allMuscles.has('quads') ||
      allMuscles.has('hamstrings') ||
      allMuscles.has('glutes') ||
      allMuscles.has('calves')
    );
  }
  if (filter === 'arms_all') {
    return allMuscles.has('biceps') || allMuscles.has('triceps');
  }
  return allMuscles.has(filter);
}

function getAllAliasesForExercise(ex: Exercise): string[] {
  const customAliases = ex.aliases ?? [];
  const seedAliases = ex.seedKey ? SEED_EXERCISE_SYNONYMS[ex.seedKey] ?? [] : [];
  return [...customAliases, ...seedAliases];
}

function expandTokenVariants(token: string): string[] {
  const variants = new Set<string>([token]);
  for (const group of QUERY_TOKEN_GROUPS) {
    if (group.some((item) => token.includes(item) || item.includes(token))) {
      for (const item of group) {
        variants.add(item);
      }
    }
  }
  return Array.from(variants);
}

/**
 * Filters and ranks exercises using:
 * 1) Muscle & equipment & custom filters
 * 2) Multi-word token matching across canonical name, user-defined aliases, built-in gym synonyms,
 *    muscle group names, equipment labels, and bidirectional synonym token expansion.
 */
export function filterAndRankExercises(
  exercises: Exercise[],
  options: ExerciseFilterOptions
): ExerciseSearchMatch[] {
  const muscle = options.muscle ?? 'all';
  const equipment = options.equipment ?? 'all';
  const onlyCustom = options.onlyCustom ?? false;
  const includeArchived = options.includeArchived ?? false;
  const normalizedQuery = normalizeSearchText(options.query ?? '');
  const queryTokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];

  const results: ExerciseSearchMatch[] = [];

  for (const ex of exercises) {
    if (!includeArchived && ex.archived) continue;
    if (onlyCustom && !ex.isCustom) continue;
    if (!matchesMuscleFilter(ex, muscle)) continue;
    if (equipment !== 'all' && ex.equipment !== equipment) continue;

    const isPrioritized = options.prioritizeIds?.has(ex.id) ?? false;

    if (queryTokens.length === 0) {
      results.push({
        exercise: ex,
        matchedViaAlias: null,
        score: isPrioritized ? 1000 : 0
      });
      continue;
    }

    const normName = normalizeSearchText(ex.name);
    const aliases = getAllAliasesForExercise(ex);
    const normAliases = aliases.map((a) => ({ raw: a, norm: normalizeSearchText(a) }));
    const musclesText = normalizeSearchText(
      [...ex.primaryMuscles, ...ex.secondaryMuscles].map((m) => MUSCLE_LABELS[m]).join(' ')
    );
    const equipText = normalizeSearchText(EQUIPMENT_LABELS[ex.equipment]);
    const combinedCorpus = `${normName} ${normAliases.map((a) => a.norm).join(' ')} ${musclesText} ${equipText}`;

    // Every token must match either directly or via bidirectional synonym expansion
    let allTokensMatched = true;
    let directTokenHits = 0;
    let expandedTokenHits = 0;
    let matchedAliasLabel: string | null = null;

    for (const token of queryTokens) {
      if (combinedCorpus.includes(token)) {
        directTokenHits += 1;
        if (!normName.includes(token)) {
          const aliasMatch = normAliases.find((a) => a.norm.includes(token));
          if (aliasMatch && !matchedAliasLabel) {
            matchedAliasLabel = aliasMatch.raw;
          }
        }
        continue;
      }

      const variants = expandTokenVariants(token);
      if (variants.some((v) => combinedCorpus.includes(v))) {
        expandedTokenHits += 1;
      } else {
        allTokensMatched = false;
        break;
      }
    }

    if (!allTokensMatched) continue;

    let score = isPrioritized ? 500 : 0;
    if (normName === normalizedQuery) {
      score += 300;
    } else if (normName.startsWith(normalizedQuery)) {
      score += 220;
    } else if (normName.includes(normalizedQuery)) {
      score += 150;
    } else if (normAliases.some((a) => a.norm.includes(normalizedQuery))) {
      score += 120;
    }

    score += directTokenHits * 25 + expandedTokenHits * 10;

    // Only show "Найдено по тегу" hint if the canonical name itself didn't match the raw phrase directly
    const showAliasHint =
      matchedAliasLabel && !normName.includes(normalizedQuery) ? matchedAliasLabel : null;

    results.push({
      exercise: ex,
      matchedViaAlias: showAliasHint,
      score
    });
  }

  return results.toSorted((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.exercise.name.localeCompare(b.exercise.name, 'ru');
  });
}
