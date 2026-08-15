import { formOptions } from '@tanstack/react-form';

import type { LocalNodeImage } from '@/features/nodes/types/node.types';

export const nodeCreateFormOptions = formOptions({
  defaultValues: {
    identification: { title: '' },
    photo: { image: null as LocalNodeImage | null },
    location: { description: '', parentId: '' },
  },
});
