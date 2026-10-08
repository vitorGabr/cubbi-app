import Svg, { Circle, Path } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';

type ShareTabIconProps = {
  focused: boolean;
};

const WIDTH = 28;
const HEIGHT = 22;
const BACK_PERSON_OPACITY = 0.5;

export function ShareTabIcon({ focused }: ShareTabIconProps) {
  const [primary, muted] = useCSSVariable(['--color-primary', '--color-muted-foreground']) as [
    string,
    string,
  ];
  const color = focused ? primary : muted;

  return (
    <Svg height={HEIGHT} viewBox="0 0 28 22" width={WIDTH}>
      <Circle cx={10} cy={6} fill={color} r={4.6} />
      <Path d="M1.5 21c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5z" fill={color} />
      <Circle cx={20} cy={7.5} fill={color} opacity={BACK_PERSON_OPACITY} r={3.6} />
      <Path
        d="M19 21c0-2.8-1-5.3-2.7-7 1-.5 2.2-.8 3.5-.8 3.9 0 7 3.5 7 7.8z"
        fill={color}
        opacity={BACK_PERSON_OPACITY}
      />
    </Svg>
  );
}
