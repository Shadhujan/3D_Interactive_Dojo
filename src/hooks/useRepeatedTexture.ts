import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import { RepeatWrapping } from 'three';

// Give each material its own repeat settings without mutating Drei's shared cache.
export function useRepeatedTexture(url: string, repeatX = 1, repeatY = 1) {
  const source = useTexture(url);
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.wrapS = copy.wrapT = RepeatWrapping;
    copy.repeat.set(repeatX, repeatY);
    return copy;
  }, [source, repeatX, repeatY]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}
