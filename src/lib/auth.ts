import type { NextAuthOptions } from 'next-auth';
import KeycloakProvider from 'next-auth/providers/keycloak';

const issuer = process.env.KEYCLOAK_ISSUER || 'http://localhost:18080/identity/realms/vvue';
const publicOidc = issuer + '/protocol/openid-connect';
const privateOidc = (process.env.KEYCLOAK_INTERNAL_ISSUER || issuer) + '/protocol/openid-connect';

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
      if (!account) return token;
      const response = await fetch((process.env.VVUE_INTERNAL_API || 'http://localhost:8080/back/api') + '/auth', {
        method: 'POST', headers: { Authorization: 'Bearer ' + account.access_token }, cache: 'no-store',
      });
      if (!response.ok) throw new Error('VVUE 계정 연결 실패');
      token.vvue = await response.json();
      return token;
    },
    async session({ session, token }) {
      return { ...session, vvue: token.vvue };
    },
  },
};
export default authOptions;
