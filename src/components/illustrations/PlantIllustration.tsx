import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import type { VisualArchetype } from '@/types/models';

interface Props {
  archetype: VisualArchetype;
  potColor?: string;
  bloomColor?: string;
  size?: number;
  isYellowing?: boolean;
  isDrooping?: boolean;
  hasSpots?: boolean;
  hasWebs?: boolean;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function PlantIllustration({
  archetype,
  potColor = '#C86D51',
  bloomColor = '#E88EB5',
  size = 86,
  isYellowing = false,
  isDrooping = false,
  hasSpots = false,
  hasWebs = false,
}: Props) {
  const potDark = shadeHex(potColor, 0.85);
  const rimLight = shadeHex(potColor, 1.04);
  const leafDark = '#24523A';
  const leafMid = '#3B7553';
  const leafSoft = '#5F9370';
  const yellowLeaf = '#D5A73B';
  const stemRotate = isDrooping ? 'rotate(9 50 70)' : 'rotate(0 50 70)';

  const renderFoliage = () => {
    switch (archetype) {
      case 'monstera':
        return (
          <G>
            <Path d="M50 66 Q44 48 34 32" stroke={leafDark} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <Path d="M50 66 Q52 46 54 27" stroke={leafDark} strokeWidth={2.4} fill="none" strokeLinecap="round" />
            <Path d="M50 66 Q60 50 70 36" stroke={isYellowing ? '#B58B2B' : leafDark} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            {/* Left fenestrated leaf */}
            <Ellipse cx={33} cy={29} rx={11} ry={13} transform="rotate(-24 33 29)" fill={leafMid} />
            <Line x1={24} y1={26} x2={31} y2={28} stroke="#FAF8F3" strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={26} y1={32} x2={32} y2={33} stroke="#FAF8F3" strokeWidth={1.6} strokeLinecap="round" />
            {/* Center leaf */}
            <Ellipse cx={53} cy={24} rx={10} ry={12} fill={leafDark} />
            {/* Right leaf (yellowing when thirsty/overdue/demo) */}
            <Ellipse cx={70} cy={35} rx={10} ry={12} transform="rotate(26 70 35)" fill={isYellowing ? yellowLeaf : leafSoft} />
          </G>
        );
      case 'snake':
        return (
          <G>
            <Path d="M40 66 Q37 42 35 18 Q41 38 45 66 Z" fill={leafDark} />
            <Path d="M48 66 Q49 34 50 10 Q55 34 56 66 Z" fill={leafMid} />
            <Path d="M55 66 Q61 40 64 21 Q64 42 61 66 Z" fill={leafSoft} />
            <Path d="M36 22 Q40 42 42 64" stroke="#B7C96B" strokeWidth={1.6} fill="none" />
            <Path d="M50 14 Q53 38 53 64" stroke="#B7C96B" strokeWidth={1.6} fill="none" />
            <Path d="M63 25 Q60 44 58 64" stroke="#B7C96B" strokeWidth={1.6} fill="none" />
          </G>
        );
      case 'trailing':
        return (
          <G>
            <Ellipse cx={50} cy={52} rx={17} ry={11} fill={leafDark} />
            <Ellipse cx={42} cy={46} rx={10} ry={8} fill={leafMid} />
            <Ellipse cx={58} cy={47} rx={10} ry={8} fill={leafSoft} />
            <Path d="M38 55 Q31 68 35 84" stroke={leafDark} strokeWidth={2} fill="none" strokeLinecap="round" />
            <Path d="M62 56 Q71 70 66 86" stroke={leafDark} strokeWidth={2} fill="none" strokeLinecap="round" />
            <Circle cx={33} cy={66} r={4} fill={leafMid} />
            <Circle cx={34} cy={76} r={3.6} fill={leafSoft} />
            <Circle cx={67} cy={68} r={4.2} fill={leafMid} />
            <Circle cx={66} cy={79} r={3.5} fill={leafSoft} />
          </G>
        );
      case 'peace_lily':
        return (
          <G>
            <Path d="M50 66 Q38 48 28 32 Q42 42 50 66 Z" fill={leafDark} />
            <Path d="M50 66 Q62 48 72 32 Q58 42 50 66 Z" fill={leafDark} />
            <Path d="M50 66 Q42 40 43 22" stroke={leafMid} strokeWidth={2} fill="none" />
            <Path d="M50 66 Q58 40 60 24" stroke={leafMid} strokeWidth={2} fill="none" />
            <Ellipse cx={42} cy={22} rx={5.5} ry={9.5} transform="rotate(-14 42 22)" fill={bloomColor || '#FAF8F3'} stroke="#E5DFD2" strokeWidth={1} />
            <Line x1={42} y1={24} x2={42} y2={16} stroke="#E4B84D" strokeWidth={2} strokeLinecap="round" />
            <Ellipse cx={60} cy={24} rx={5} ry={8.8} transform="rotate(14 60 24)" fill={bloomColor || '#FAF8F3'} stroke="#E5DFD2" strokeWidth={1} />
            <Line x1={60} y1={26} x2={60} y2={18} stroke="#E4B84D" strokeWidth={2} strokeLinecap="round" />
          </G>
        );
      case 'orchid':
        return (
          <G>
            <Ellipse cx={41} cy={60} rx={11} ry={5} transform="rotate(-18 41 60)" fill={leafDark} />
            <Ellipse cx={59} cy={60} rx={11} ry={5} transform="rotate(18 59 60)" fill={leafMid} />
            <Path d="M50 64 Q51 42 58 26" stroke={leafDark} strokeWidth={2.2} fill="none" />
            <Circle cx={51} cy={28} r={6.5} fill={bloomColor} />
            <Circle cx={51} cy={28} r={2.2} fill="#C8527D" />
            <Circle cx={61} cy={22} r={7} fill={bloomColor} />
            <Circle cx={61} cy={22} r={2.4} fill="#C8527D" />
            <Circle cx={62} cy={35} r={6} fill={shadeHex(bloomColor, 1.08)} />
            <Circle cx={62} cy={35} r={2.1} fill="#C8527D" />
          </G>
        );
      case 'succulent':
        return (
          <G>
            <Ellipse cx={38} cy={55} rx={10} ry={6} transform="rotate(-24 38 55)" fill="#5E9578" />
            <Ellipse cx={62} cy={55} rx={10} ry={6} transform="rotate(24 62 55)" fill="#5E9578" />
            <Ellipse cx={43} cy={49} rx={9} ry={6} transform="rotate(-12 43 49)" fill="#77B091" />
            <Ellipse cx={57} cy={49} rx={9} ry={6} transform="rotate(12 57 49)" fill="#77B091" />
            <Ellipse cx={50} cy={44} rx={8} ry={7} fill="#91C3A7" />
          </G>
        );
      case 'cactus':
        return (
          <G>
            <Rect x={42} y={24} width={16} height={42} rx={8} fill={leafMid} />
            <Rect x={28} y={34} width={11} height={20} rx={5.5} fill={leafSoft} />
            <Path d="M33 48 Q38 48 43 45" stroke={leafMid} strokeWidth={5} fill="none" strokeLinecap="round" />
            <Rect x={61} y={30} width={11} height={21} rx={5.5} fill={leafSoft} />
            <Path d="M66 44 Q61 45 57 42" stroke={leafMid} strokeWidth={5} fill="none" strokeLinecap="round" />
            <Line x1={50} y1={28} x2={50} y2={62} stroke={leafDark} strokeWidth={1.2} opacity={0.35} />
          </G>
        );
      case 'palm':
      case 'fern':
        return (
          <G>
            <Path d="M50 66 Q36 44 20 34" stroke={leafDark} strokeWidth={2.3} fill="none" strokeLinecap="round" />
            <Path d="M50 66 Q44 38 35 18" stroke={leafMid} strokeWidth={2.3} fill="none" strokeLinecap="round" />
            <Path d="M50 66 Q56 38 66 20" stroke={leafMid} strokeWidth={2.3} fill="none" strokeLinecap="round" />
            <Path d="M50 66 Q65 44 80 35" stroke={leafSoft} strokeWidth={2.3} fill="none" strokeLinecap="round" />
            <Ellipse cx={26} cy={38} rx={9} ry={3.5} transform="rotate(30 26 38)" fill={leafMid} />
            <Ellipse cx={39} cy={27} rx={9} ry={3.5} transform="rotate(62 39 27)" fill={leafDark} />
            <Ellipse cx={61} cy={28} rx={9} ry={3.5} transform="rotate(-60 61 28)" fill={leafMid} />
            <Ellipse cx={74} cy={39} rx={9} ry={3.5} transform="rotate(-28 74 39)" fill={leafSoft} />
          </G>
        );
      case 'calathea':
        return (
          <G>
            <Path d="M50 66 Q41 48 33 34" stroke={leafDark} strokeWidth={2.2} fill="none" />
            <Path d="M50 66 Q50 44 50 24" stroke={leafDark} strokeWidth={2.2} fill="none" />
            <Path d="M50 66 Q59 48 67 34" stroke={leafDark} strokeWidth={2.2} fill="none" />
            <Ellipse cx={32} cy={32} rx={10} ry={13} transform="rotate(-25 32 32)" fill={leafMid} />
            <Ellipse cx={50} cy={23} rx={10} ry={13} fill={leafDark} />
            <Ellipse cx={68} cy={32} rx={10} ry={13} transform="rotate(25 68 32)" fill={isYellowing ? yellowLeaf : leafSoft} />
            <Ellipse cx={50} cy={23} rx={5.5} ry={8.5} fill="#8FB59B" opacity={0.45} />
          </G>
        );
      case 'lavender':
        return (
          <G>
            <Path d="M50 66 L36 28" stroke={leafMid} strokeWidth={2} />
            <Path d="M50 66 L50 18" stroke={leafDark} strokeWidth={2} />
            <Path d="M50 66 L64 28" stroke={leafMid} strokeWidth={2} />
            {[24, 30, 36].map((y) => (
              <React.Fragment key={y}>
                <Circle cx={50} cy={y - 6} r={4.2} fill={bloomColor} />
                <Circle cx={38 + (y - 24) * 0.25} cy={y + 4} r={3.6} fill={shadeHex(bloomColor, 1.05)} />
                <Circle cx={62 - (y - 24) * 0.25} cy={y + 4} r={3.6} fill={shadeHex(bloomColor, 0.96)} />
              </React.Fragment>
            ))}
          </G>
        );
      case 'tulip':
        return (
          <G>
            <Path d="M50 66 Q41 48 39 29" stroke={leafMid} strokeWidth={2.2} fill="none" />
            <Path d="M50 66 Q58 48 61 29" stroke={leafMid} strokeWidth={2.2} fill="none" />
            <Ellipse cx={38} cy={52} rx={6} ry={15} transform="rotate(-18 38 52)" fill={leafDark} />
            <Ellipse cx={62} cy={52} rx={6} ry={15} transform="rotate(18 62 52)" fill={leafSoft} />
            <Path d="M31 28 Q39 14 47 28 Q39 36 31 28 Z" fill={bloomColor} />
            <Path d="M53 28 Q61 14 69 28 Q61 36 53 28 Z" fill={shadeHex(bloomColor, 0.92)} />
          </G>
        );
      case 'rose':
      case 'hydrangea':
      case 'bloom_bush':
        return (
          <G>
            <Circle cx={36} cy={47} r={11} fill={leafDark} />
            <Circle cx={64} cy={47} r={11} fill={leafMid} />
            <Circle cx={50} cy={40} r={14} fill={leafMid} />
            <Circle cx={38} cy={35} r={8.5} fill={bloomColor} />
            <Circle cx={61} cy={34} r={8.5} fill={shadeHex(bloomColor, 1.07)} />
            <Circle cx={50} cy={25} r={9.5} fill={shadeHex(bloomColor, 0.94)} />
            <Circle cx={50} cy={25} r={3.2} fill="#FAF0C7" />
          </G>
        );
      case 'upright_leaf':
      default:
        return (
          <G>
            <Path d="M50 66 L50 26" stroke={leafDark} strokeWidth={2.6} strokeLinecap="round" />
            <Ellipse cx={36} cy={42} rx={11} ry={7} transform="rotate(-14 36 42)" fill={leafDark} />
            <Ellipse cx={64} cy={42} rx={11} ry={7} transform="rotate(14 64 42)" fill={isYellowing ? yellowLeaf : leafMid} />
            <Ellipse cx={50} cy={25} rx={12} ry={8} fill={leafSoft} />
          </G>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <G transform={stemRotate}>
        {renderFoliage()}
        {hasSpots && (
          <G>
            <Circle cx={34} cy={31} r={2.3} fill="#7B4B28" opacity={0.85} />
            <Circle cx={55} cy={24} r={2} fill="#7B4B28" opacity={0.8} />
            <Circle cx={68} cy={36} r={2.2} fill="#7B4B28" opacity={0.85} />
          </G>
        )}
        {hasWebs && (
          <G opacity={0.7}>
            <Path d="M36 30 Q46 36 56 26" stroke="#FFFFFF" strokeWidth={1.1} fill="none" />
            <Path d="M40 36 Q52 40 62 31" stroke="#FFFFFF" strokeWidth={1.0} fill="none" />
            <Path d="M46 28 L52 38" stroke="#FFFFFF" strokeWidth={0.8} fill="none" />
          </G>
        )}
      </G>

      {/* Terracotta / Ceramic Pot */}
      <Polygon points="32,68 68,68 63,92 37,92" fill={potColor} />
      <Polygon points="54,68 68,68 63,92 52,92" fill={potDark} opacity={0.28} />
      <Rect x={29} y={62} width={42} height={7} rx={2.5} fill={rimLight} />
      <Rect x={29} y={68} width={42} height={2} fill={potDark} opacity={0.2} />
    </Svg>
  );
}
