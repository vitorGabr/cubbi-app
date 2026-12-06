import Backpack from 'lucide-react-native/icons/backpack';
import Bath from 'lucide-react-native/icons/bath';
import BatteryFull from 'lucide-react-native/icons/battery-full';
import Bell from 'lucide-react-native/icons/bell';
import BedDouble from 'lucide-react-native/icons/bed-double';
import BookOpen from 'lucide-react-native/icons/book-open';
import Camera from 'lucide-react-native/icons/camera';
import Car from 'lucide-react-native/icons/car';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import FileText from 'lucide-react-native/icons/file-text';
import Flashlight from 'lucide-react-native/icons/flashlight';
import Footprints from 'lucide-react-native/icons/footprints';
import Glasses from 'lucide-react-native/icons/glasses';
import Headphones from 'lucide-react-native/icons/headphones';
import Images from 'lucide-react-native/icons/images';
import Key from 'lucide-react-native/icons/key';
import Luggage from 'lucide-react-native/icons/luggage';
import MapPin from 'lucide-react-native/icons/map-pin';
import NotebookPen from 'lucide-react-native/icons/notebook-pen';
import PackageOpen from 'lucide-react-native/icons/package-open';
import PackageSearch from 'lucide-react-native/icons/package-search';
import Pencil from 'lucide-react-native/icons/pencil';
import Pill from 'lucide-react-native/icons/pill';
import PlugZap from 'lucide-react-native/icons/plug-zap';
import Scissors from 'lucide-react-native/icons/scissors';
import Sofa from 'lucide-react-native/icons/sofa';
import Spool from 'lucide-react-native/icons/spool';
import Tag from 'lucide-react-native/icons/tag';
import Toolbox from 'lucide-react-native/icons/toolbox';
import Trash from 'lucide-react-native/icons/trash';
import TvMinimal from 'lucide-react-native/icons/tv-minimal';
import Umbrella from 'lucide-react-native/icons/umbrella';
import Wrench from 'lucide-react-native/icons/wrench';

import type { GlyphName } from '@/shared/components/ui/glyph/glyph.catalog';
import type { GlyphIcon } from '@/shared/components/ui/glyph/glyph.types';
import { HangerIcon } from '@/shared/components/ui/glyph/hanger-icon';

export const glyphIcons: Record<GlyphName, GlyphIcon> = {
  pilhas: BatteryFull,
  'controle-remoto': TvMinimal,
  'guarda-chuva': Umbrella,
  mochila: Backpack,
  tenis: Footprints,
  tesoura: Scissors,
  lanterna: Flashlight,
  'kit-de-costura': Spool,
  remedios: Pill,
  documentos: FileText,
  carregador: PlugZap,
  oculos: Glasses,
  banheiro: Bath,
  'bloco-de-notas': NotebookPen,
  cabide: HangerIcon,
  'caixa-aberta': PackageOpen,
  'caixa-com-lupa': PackageSearch,
  'caixa-de-ferramentas': Toolbox,
  cama: BedDouble,
  camera: Camera,
  carro: Car,
  'chave-de-boca': Wrench,
  chave: Key,
  confirmacao: CircleCheck,
  etiqueta: Tag,
  'fone-de-ouvido': Headphones,
  'galeria-de-imagens': Images,
  lapis: Pencil,
  lixeira: Trash,
  livro: BookOpen,
  localizacao: MapPin,
  'mala-de-viagem': Luggage,
  panela: CookingPot,
  sofa: Sofa,
  lembrete: Bell,
  'resumo-da-casa': ChartPie,
};
