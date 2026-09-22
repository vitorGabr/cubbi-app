import * as v from 'valibot';

import { t } from '@/shared/i18n/translate';

const positive = (message: () => string) => v.pipe(v.number(), v.gtValue(0, message));
const side = v.nullable(v.number());

const propertyValueSchema = v.variant('type', [
  v.object({
    type: v.literal('quantity'),
    amount: v.pipe(v.number(), v.integer(), v.minValue(0)),
    unit: v.string(),
  }),
  v.pipe(
    v.object({
      type: v.literal('dimensions'),
      width: side,
      height: side,
      depth: side,
      unit: v.picklist(['mm', 'cm', 'm']),
    }),
    v.check(
      (value) => [value.width, value.height, value.depth].some((current) => current !== null),
      () => t('properties:schema.atLeastOneDimension'),
    ),
  ),
  v.object({
    type: v.literal('weight'),
    amount: positive(() => t('properties:schema.weightRequired')),
    unit: v.picklist(['g', 'kg']),
  }),
  v.object({
    type: v.literal('money'),
    amountCents: positive(() => t('properties:schema.priceRequired')),
  }),
  v.object({
    type: v.literal('text'),
    text: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, () => t('properties:schema.textRequired')),
      v.maxLength(120, () => t('properties:schema.textMaxLength')),
    ),
  }),
  v.object({ type: v.literal('number'), number: v.number() }),
  v.object({ type: v.literal('date'), date: v.pipe(v.string(), v.isoDate()) }),
  v.object({ type: v.literal('boolean'), checked: v.boolean() }),
  v.object({
    type: v.literal('condition'),
    condition: v.picklist(['new', 'excellent', 'good', 'used', 'damaged']),
  }),
  v.object({
    type: v.literal('list'),
    options: v.pipe(
      v.array(v.string()),
      v.minLength(1, () => t('properties:schema.optionsRequired')),
    ),
    selected: v.nullable(v.string()),
  }),
]);

export const propertyFormSchema = v.pipe(
  v.object({
    kind: v.picklist([
      'quantity',
      'dimensions',
      'weight',
      'price',
      'brand',
      'model',
      'purchase-date',
      'warranty',
      'expiry',
      'color',
      'condition',
      'custom',
    ]),
    label: v.pipe(
      v.string(),
      v.trim(),
      v.maxLength(40, () => t('properties:schema.labelMaxLength')),
    ),
    value: propertyValueSchema,
  }),
  v.forward(
    v.partialCheck(
      [['kind'], ['label']],
      (input) => input.kind !== 'custom' || input.label.length > 0,
      () => t('properties:schema.labelRequired'),
    ),
    ['label'],
  ),
);

export type PropertyFormValues = v.InferOutput<typeof propertyFormSchema>;
