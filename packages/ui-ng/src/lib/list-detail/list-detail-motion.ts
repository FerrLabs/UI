export interface ListDetailResize {
  readonly first: number | null;
  readonly last: number | null;
  readonly listHidden: boolean;
  readonly reducedMotion: boolean;
}

export interface ListDetailMotion {
  readonly list: Keyframe[] | null;
  readonly aside: Keyframe[];
  readonly options: KeyframeAnimationOptions;
}

const FADE_FRAMES: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const FADE: ListDetailMotion = {
  list: FADE_FRAMES,
  aside: FADE_FRAMES,
  options: { duration: 120, easing: 'linear' },
};

export function resizeMotion(resize: ListDetailResize): ListDetailMotion | null {
  const { first, last } = resize;
  if (first === null || last === null) return FADE;
  if (first === last) return null;
  if (resize.reducedMotion) return FADE;
  const underneath: Keyframe = {
    display: 'flex',
    position: 'absolute',
    insetBlock: '0',
    insetInlineStart: '0',
    width: `${Math.abs(first - last)}px`,
  };
  return {
    list: resize.listHidden ? [underneath, underneath] : null,
    aside: [
      { transform: `translateX(${first - last}px)`, zIndex: 2 },
      { transform: 'none', zIndex: 2 },
    ],
    options: { duration: 240, easing: 'ease-out' },
  };
}
