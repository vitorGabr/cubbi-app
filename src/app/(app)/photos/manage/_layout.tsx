import { ModalStack } from '@/shared/components/modal-stack';

export default function PhotoManagerLayout() {
  // A grade tem os botões de câmera e galeria fixos no rodapé, então o conteúdo começa abaixo do
  // header.
  return <ModalStack solidHeader />;
}
