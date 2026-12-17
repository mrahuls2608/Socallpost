import { View } from 'react-native';
import { FontAwesome6 } from '@expo/vector-icons';
import { PLATFORM_INFO, type Platform } from '@/lib/platforms';

export function PlatformIcon({ platform, size = 18, color }: { platform: Platform; size?: number; color?: string }) {
  const info = PLATFORM_INFO[platform];
  return <FontAwesome6 name={info.icon as never} brand size={size} color={color ?? info.color} />;
}

export function PlatformBubble({ platform, size = 40, muted }: { platform: Platform; size?: number; muted?: boolean }) {
  const info = PLATFORM_INFO[platform];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: muted ? '#2A2A3C' : info.color + (platform === 'x' ? '22' : '26'),
      }}
    >
      <PlatformIcon platform={platform} size={size * 0.48} color={muted ? '#6B6B80' : undefined} />
    </View>
  );
}
