import axios from './axios'

/**
 * 특정 날짜의 일정 목록 조회 (시간 순 정렬)
 */
export const getAttractionsByPlanDay = async (planDayId) => {
    const response = await axios.get(`/api/v1/plandays/${planDayId}/attractions`)
    return response.data.result
}
