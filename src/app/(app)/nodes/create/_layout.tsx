import { ModalStack } from '@/shared/components/modal-stack';

export default function CreateNodeLayout() {
  // O wizard tem os botões fixos no rodapé, então o conteúdo começa abaixo do header.
  return <ModalStack solidHeader />;
}
