import type { EquipmentType, MuscleGroup, SetSide, SetType, TechniqueRating, WeightMode } from '@/types';

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Грудные',
  back: 'Спина',
  quads: 'Квадрицепс',
  hamstrings: 'Задняя поверхность бедра',
  side_delts: 'Средняя дельта',
  rear_delts: 'Задняя дельта',
  front_delts: 'Передняя дельта',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  abs: 'Пресс',
  calves: 'Икроножные',
  glutes: 'Ягодицы'
};

export const WEEKLY_TARGET_MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'quads',
  'hamstrings',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'abs',
  'calves'
];

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  smith: 'Смит',
  leg_press: 'Жим ногами',
  cable: 'Блок / кроссовер',
  machine: 'Тренажёр',
  hammer: 'Хаммер',
  dumbbell: 'Гантели',
  barbell: 'Штанга',
  bodyweight: 'Собственный вес',
  other: 'Другое'
};

export const WEIGHT_MODE_LABELS: Record<WeightMode, string> = {
  standard: 'Стандартный вес',
  plates_only: 'Только вес блинов',
  total_with_platform: 'Блины + платформа',
  bodyweight_plus_added: 'Доп. отягощение к СВ'
};

export const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Разминка',
  working: 'Рабочий',
  dropset: 'Дроп-сет'
};

export const SET_SIDE_LABELS: Record<SetSide, string> = {
  bilateral: 'Обе стороны',
  left: 'Левая (Л)',
  right: 'Правая (П)'
};

export const TECHNIQUE_LABELS: Record<TechniqueRating, string> = {
  good: 'Чистая',
  fair: 'Допустимая',
  poor: 'Нарушена'
};

export const WEEKDAY_SHORT_LABELS: Record<number, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  7: 'Вс'
};

export const WEEKDAY_FULL_LABELS: Record<number, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  7: 'Воскресенье'
};

export const DEFAULT_WEIGHT_INCREMENTS: Record<EquipmentType, number> = {
  smith: 2.5,
  barbell: 2.5,
  leg_press: 5,
  cable: 2.5,
  dumbbell: 2,
  hammer: 2.5,
  machine: 2.5,
  bodyweight: 2.5,
  other: 2.5
};
