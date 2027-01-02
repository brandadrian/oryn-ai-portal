// The lettering of buses and trains: its size depends on the device (FR-089)
import { SignTexture } from '../../../world/vehicles/sign-texture';
import { parts } from '../parts';

export const createSignTexture = (): SignTexture =>
  new SignTexture({
    share: parts.levels.DETAIL.lettering,
    upload: (texture) => {
      parts.renderer.R.initTexture(texture);
    },
  });
