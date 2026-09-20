import * as v from 'valibot';

const positive = (message: string) => v.pipe(v.number(), v.gtValue(0, message));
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
      'Informe ao menos uma medida.',
    ),
  ),
  v.object({
    type: v.literal('weight'),
    amount: positive('Informe o peso.'),
    unit: v.picklist(['g', 'kg']),
  }),
  v.object({ type: v.literal('money'), amountCents: positive('Informe o valor.') }),
  v.object({
    type: v.literal('text'),
    text: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, 'Preencha o detalhe.'),
      v.maxLength(120, 'Use no máximo 120 caracteres.'),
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
    options: v.pipe(v.array(v.string()), v.minLength(1, 'Adicione ao menos uma opção.')),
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
    label: v.pipe(v.string(), v.trim(), v.maxLength(40, 'Use no máximo 40 caracteres.')),
    value: propertyValueSchema,
  }),
  v.forward(
    v.partialCheck(
      [['kind'], ['label']],
      (input) => input.kind !== 'custom' || input.label.length > 0,
      'Dê um nome ao detalhe.',
    ),
    ['label'],
  ),
);

export type PropertyFormValues = v.InferOutput<typeof propertyFormSchema>;
