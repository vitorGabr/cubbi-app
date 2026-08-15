import { NodeCameraCapture } from '@/features/nodes/components/node-camera-capture';
import { nodeCreateFormOptions } from '@/features/nodes/forms/node-create-form-options';
import { nodePhotoStepSchema } from '@/features/nodes/schemas/node.schema';
import { withForm } from '@/shared/components/form';

export const NodePhotoStep = withForm({
  ...nodeCreateFormOptions,
  props: {
    onContinue: (() => undefined) as () => void,
  },
  render: function Render({ form, onContinue }) {
    return (
      <form.FormGroup
        name="photo"
        validators={{ onDynamic: nodePhotoStepSchema }}
        onGroupSubmit={onContinue}>
        {(formGroup) => (
          <form.Subscribe
            selector={(state) =>
              [state.values.identification.title, state.values.photo.image] as const
            }>
            {([title, image]) => (
              <NodeCameraCapture
                title={title}
                value={image ?? undefined}
                onComplete={(nextImage) => {
                  form.setFieldValue('photo.image', nextImage);
                  void formGroup.handleSubmit();
                }}
                onSkip={() => {
                  form.setFieldValue('photo.image', null);
                  void formGroup.handleSubmit();
                }}
              />
            )}
          </form.Subscribe>
        )}
      </form.FormGroup>
    );
  },
});
