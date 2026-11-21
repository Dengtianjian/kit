import type { InjectionKey, MaybeRef } from 'vue';
import type { KAvatarShape, KAvatarSize } from './types';

export interface KAvatarGroupContext {
  size?: MaybeRef<KAvatarSize | undefined>;
  shape?: MaybeRef<KAvatarShape | undefined>;
  bordered?: MaybeRef<boolean | undefined>;
}

export const AVATAR_GROUP_KEY: InjectionKey<KAvatarGroupContext> = Symbol('k-avatar-group');