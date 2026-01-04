import axios from './axios'

/**
 * AI 채팅 분석 및 attraction 추천 (Spring Boot 프록시)
 * @param {number} planId - Plan ID
 * @param {number} maxResults - 최대 추천 개수 (기본 15)
 * @returns {Promise} AI 추천 결과
 */
export const getAiRecommendations = async (planId, maxResults = 15) => {
    // Spring Boot를 통해 호출 (인증 자동 처리)
    const response = await axios.get(`/api/v1/plans/${planId}/ai-recommendations`, {
        params: {
            maxResults,
            _t: Date.now()  // 캐시 방지용 타임스탬프
        },
    })
    return response.data.result
}
