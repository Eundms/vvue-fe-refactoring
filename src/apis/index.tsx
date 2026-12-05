import Axios from 'axios';
// Axios의 'create' 메서드를 사용하여 Axios 인스턴스 생성
const axios = Axios.create({
  baseURL: '/back/api',
  // validateStatus: (status) => status < 500,
  withCredentials: true,
});

axios.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('refreshToken');
      const jwtToken = localStorage.getItem('accessToken');
      if (jwtToken) {
        config.headers['Authorization'] = jwtToken;
      }
    }

    return config;
  },
  (err) => {
    return Promise.reject(err);
  }
);

let refreshing: { token: string; result: Promise<boolean> } | undefined;

function renew(token: string) {
  if (refreshing?.token === token) return refreshing.result;
  const result = Axios.get('/api/auth/session').then(({data: session}) => {
    const data = session?.vvue;
    if (localStorage.getItem('accessToken') !== token || !data?.accessToken || data.accessToken === token) return false;
    localStorage.setItem('accessToken', data.accessToken);
    return true;
  }).catch(() => false).finally(() => {
    if (refreshing?.token === token) refreshing = undefined;
  });
  refreshing = {token, result};
  return result;
}

axios.interceptors.response.use(response => response, async err => {
  const config = err.config;
  if (typeof window !== 'undefined' && err.response?.status === 401 && config && !config.retried) {
    config.retried = true;
    const token = config.headers?.Authorization;
    if (token && await renew(token)) return axios.request(config);
  }
  return err.response || err;
});

// query라는 인터페이스를 정의
// 이 인터페이스는 쿼리 파라미터를 나타냄
// 문자열 키와 임의의 값(any)을 가질 수 있음
export interface query {
  [key: string]: any;
}

// secondArgsFetcher 함수는 함수(func)를 입력으로 받아 새로운 함수를 반환하는 함수
// 반환된 함수는 두 개의 인자를 받으며,
// 첫 번째 인자(url)는 무시되고, 두 번째 인자(args)는 입력으로 받은 함수(func)에 전달
export function secondArgsFetcher<T, TT>(func: (a: T) => TT) {
  return (url: any, args: T) => func(args);
}

export default axios;
