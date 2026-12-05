import type { NextAuthOptions } from 'next-auth';
import KeycloakProvider from 'next-auth/providers/keycloak';

const issuer = process.env.KEYCLOAK_ISSUER || 'http://localhost:18080/identity/realms/vvue';
const publicOidc = issuer + '/protocol/openid-connect';
const privateOidc = (process.env.KEYCLOAK_INTERNAL_ISSUER || issuer) + '/protocol/openid-connect';

type PublicSession = { userId: number; stage: string; accessToken: string };
type ServerSession = { vvue: PublicSession; validUntil: number; providerRefresh: string };

class SessionEnded extends Error {}

async function exchange(access: string, refresh: string, userId?: number): Promise<ServerSession> {
  const response = await fetch((process.env.VVUE_INTERNAL_API || 'http://localhost:8080/back/api') + (userId === undefined ? '/auth' : '/auth/session/' + userId), {
    method: 'POST', headers: { Authorization: 'Bearer ' + access }, cache: 'no-store',
  });
  if (response.status === 401 && userId !== undefined) throw new SessionEnded();
  if (!response.ok) throw new Error('VVUE 계정 연결 실패');
  const {userId: accountId, stage, accessToken} = await response.json();
  const {exp} = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString());
  return {vvue: {userId: accountId, stage, accessToken}, validUntil: exp * 1000, providerRefresh: refresh};
}

async function renew(refresh: string, userId: number) {
  const r = await fetch(privateOidc + '/token', {
    method: 'POST', cache: 'no-store',
    body: new URLSearchParams({client_id:'vvue-web', grant_type:'refresh_token', refresh_token:refresh}),
  });
  if (!r.ok) {
    if (r.status === 400 && (await r.json()).error === 'invalid_grant') return null;
    throw new Error('인증 서버에 연결하지 못했습니다.');
  }
  const next = await r.json();
  try {
    return await exchange(next.access_token, next.refresh_token || refresh, userId);
  } catch (error) {
    if (error instanceof SessionEnded) return null;
    throw error;
  }
}

const pending = new Map<string, ReturnType<typeof renew>>();
const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [KeycloakProvider({
    issuer,
    clientId: 'vvue-web',
    clientSecret: '',
    client: { token_endpoint_auth_method: 'none' },
    wellKnown: '',
    authorization: { url: publicOidc + '/auth', params: { scope: 'openid profile email' } },
    token: privateOidc + '/token',
    userinfo: privateOidc + '/userinfo',
    jwks_endpoint: privateOidc + '/certs',
    checks: ['pkce', 'state', 'nonce'],
  })],
  callbacks: {
    async jwt({ token, account }) {
      if (account?.access_token && account.refresh_token)
        return {...token, ...(await exchange(account.access_token, account.refresh_token))};
      if (typeof token.providerRefresh !== 'string') return {};
      if (Number(token.validUntil) > Date.now() + 30000) return token;
      const refresh = token.providerRefresh;
      let task = pending.get(refresh);
      if (!task) {
        const userId = (token.vvue as PublicSession | undefined)?.userId;
        if (!userId) return {};
        task = renew(refresh, userId).finally(() => pending.delete(refresh));
        pending.set(refresh, task);
      }
      const updated = await task;
      return updated ? {...token, ...updated} : {};
    },
    async session({ session, token }) {
      return {...session, vvue: token.vvue};
    },
  },
  events: {
    async signOut({token}) {
      if (typeof token?.providerRefresh === 'string') {
        const result = await fetch(privateOidc + '/logout', {method:'POST', cache:'no-store',
          body:new URLSearchParams({client_id:'vvue-web', refresh_token:token.providerRefresh})});
        if (!result.ok && result.status !== 400) throw new Error('로그아웃 요청에 실패했습니다.');
      }
    },
  },
};
export default authOptions;
