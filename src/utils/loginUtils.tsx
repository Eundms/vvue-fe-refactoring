import type {useRouter} from "next/navigation";
type AppRouterInstance = ReturnType<typeof useRouter>;

export type LoginStatusType = 'init' | 'logged' | 'authed' | 'coded' | 'complete';
export const loadingActions: Record<LoginStatusType, (router: AppRouterInstance) => void> = {
  init: (router) => router.replace('/auth'),
  logged: (router) => router.replace('/user/profile'),
  authed: (router) => router.replace('/main'),
  coded: (router) => router.replace('/main'),
  complete: (router) => router.replace('/main'),
};
