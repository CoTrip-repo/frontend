import axios from './axios'

/**
 * 특정 Plan의 모든 날짜 조회
 */
export const getPlanDays = async (planId) => {
    const response = await axios.get(`/api/v1/plans/${planId}/plandays`)
    return response.data.result
}
