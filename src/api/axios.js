// src/api/axios.js
import axios from 'axios'

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  timeout: 180000, // 180초 (3분 - AI 분석 + LLM Re-ranking 충분한 여유)
})

// 🔹 이 함수에서 SecurityConfig 기준으로 "토큰 안 붙여도 되는 공개 API"를 판별
const isPublicEndpoint = (config) => {
  const method = (config.method || 'get').toLowerCase()
  const url = config.url || ''

  // baseURL 에 /api 가 이미 포함되어 있을 수도 있고, 아닐 수도 있으니
  // prefix(/api...) 여부와 상관없이 부분 문자열 기준으로 체크
  // ex) '/api/v1/auth/login', '/v1/auth/login' 둘 다 걸리게
  const has = (path) => url.includes(path)

  // 1. GET /api/v*/posts/*  (게시글 단건 조회는 공개)
  const isGetPostDetail = method === 'get' && /\/posts\/\d+/.test(url)

  // 2. /api/v*/auth/**  (로그인/회원가입 등)
  const isAuthApi = has('/auth/')

  // 3. /api/v*/attractions... (관광지 정보/검색은 공개, 하지만 plandays 하위의 attractions는 인증 필요)
  // url에 '/plandays'가 포함되어 있으면 공개 API가 아님
  const isAttractionApi = has('/attractions') && !has('/plandays')

  // 4. /api/v*/posts/recent  (최근 게시글 목록)
  const isRecentPostsApi = has('/posts/recent')

  return isGetPostDetail || isAuthApi || isAttractionApi || isRecentPostsApi
}

/**
 * 요청 인터셉터
 */
instance.interceptors.request.use(
  (config) => {
    // 필요 없는 엔드포인트면 바로 리턴
    if (isPublicEndpoint(config)) {
      return config
    }

    // 그 외 나머지는 인증 필요 → Authorization 헤더 붙이기
    const token = localStorage.getItem('accessToken')
    if (token) {
      // 이미 수동으로 Authorization 넣은 경우 덮어쓰지 않음
      if (!config.headers) config.headers = {}
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }

    return config
  },
  (error) => Promise.reject(error),
)

/**
 * 응답 인터셉터 (에러 처리 + 토큰 갱신)
 */
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // 403 에러는 권한 문제이므로 그냥 에러 반환 (로그아웃 X)
    if (error.response?.status === 403) {
      console.error('권한이 없습니다:', error)
      return Promise.reject(error)
    }

    // 401 에러이고, 아직 재시도하지 않은 요청이며, refresh 요청이 아닌 경우
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/refresh')
    ) {
      if (isRefreshing) {
        // 이미 토큰 갱신 중이면 대기열에 추가
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return instance(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        // Refresh 토큰으로 새 Access Token 요청
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL}/api/v1/auth/refresh`,
          {},
          { withCredentials: true },
        )
        const newAccessToken = response.data.result.accessToken

        // 새 토큰 저장
        localStorage.setItem('accessToken', newAccessToken)

        // 대기 중인 요청들 처리
        processQueue(null, newAccessToken)

        // 원래 요청 재시도
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return instance(originalRequest)
      } catch (refreshError) {
        // Refresh 실패 시 로그아웃 처리
        processQueue(refreshError, null)
        localStorage.removeItem('accessToken')
        localStorage.removeItem('user')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    console.error('API Error:', error)
    return Promise.reject(error)
  },
)

export default instance
