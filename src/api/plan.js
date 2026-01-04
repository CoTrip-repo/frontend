// src/api/plan.js
import axios from '@/api/axios'

/**
 * 새 여행 일정 생성
 * @param {Object} planData - { title, startDate, endDate }
 * @returns {Promise} - { planId, inviteCode }
 */
export const createPlan = async (planData) => {
    const res = await axios.post('/api/v1/plans', planData)
    return res.data.result
}

/**
 * 내 여행 일정 목록 조회 (페이지네이션)
 * @param {Number} cursorId - 마지막으로 본 planId (선택)
 * @param {Number} size - 한 페이지당 항목 수 (기본 6)
 * @returns {Promise} - { content: [...], hasNext: boolean, nextCursor: number }
 */
export const getPlans = async (cursorId = null, size = 6) => {
    try {
        console.log('getPlans API 호출 시작', { cursorId, size })
        const params = { size }
        if (cursorId) {
            params.cursorId = cursorId
        }
        const res = await axios.get('/api/v1/plans', { params })
        console.log('getPlans 전체 응답:', res)
        console.log('getPlans res.data:', res.data)
        console.log('getPlans res.data.result:', res.data.result)
        return res.data.result
    } catch (error) {
        console.error('getPlans API 에러:', error)
        console.error('에러 응답:', error.response)
        throw error
    }
}

/**
 * 특정 여행 일정 상세 조회
 * @param {Number} planId
 * @returns {Promise} - 일정 상세 정보
 */
export const getPlan = async (planId) => {
    const res = await axios.get(`/api/v1/plans/${planId}`)
    return res.data.result
}

/**
 * 여행 일정 수정 (리더만 가능)
 * @param {Number} planId
 * @param {Object} planData - { title, startDate, endDate }
 */
export const updatePlan = async (planId, planData) => {
    console.log('updatePlan 호출:', { planId, planData })
    console.log('localStorage token:', localStorage.getItem('accessToken'))
    const res = await axios.patch(`/api/v1/plans/${planId}`, planData)
    return res.data.result
}

/**
 * 여행 일정 삭제 (리더만 가능)
 * @param {Number} planId
 */
export const deletePlan = async (planId) => {
    console.log('deletePlan 호출:', { planId })
    console.log('localStorage token:', localStorage.getItem('accessToken'))
    const res = await axios.delete(`/api/v1/plans/${planId}`)
    return res.data.result
}

/**
 * 초대 코드로 여행 일정 참여
 * @param {String} inviteCode - 초대 코드
 * @returns {Promise} - { planId }
 */
export const joinPlan = async (inviteCode) => {
    const res = await axios.post('/api/v1/plans/code', { code: inviteCode })
    return res.data.result
}

/**
 * 여행 일정 나가기 (참여자만)
 * @param {Number} planId
 * @param {Number} userId
 */
export const leavePlan = async (planId, userId) => {
    const res = await axios.delete(`/api/v1/plans/${planId}/users/${userId}`)
    return res.data.result
}
