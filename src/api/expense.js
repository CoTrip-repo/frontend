import axios from '@/api/axios'

/**
 * 지출 내역 생성
 * @param {Number} planId
 * @param {Object} expenseData - { plandayId, amount, category, description, targetUserIds }
 */
export const createExpense = async (planId, expenseData) => {
  const res = await axios.post(`/api/v1/plans/${planId}/expenses`, expenseData)
  return res.data
}

/**
 * 지출 내역 목록 조회 (페이지네이션)
 * @param {Number} planId
 * @param {String} cursor - 마지막으로 본 date (또는 서버에서 정의한 cursor 값)
 * @param {Number} size - 페이지당 개수 (기본 5)
 */
export const getExpenseList = async (planId, cursor, size = 5) => {
  const params = { size }
  if (cursor) params.cursor = cursor

  const res = await axios.get(`/api/v1/plans/${planId}/expenses`, { params })
  return res.data.result // SliceResponse<ExpenseListResponse, String>
}

/**
 * 정산 결과 조회
 * @param {Number} planId
 */
export const getExpenseResult = async (planId) => {
  const res = await axios.get(`/api/v1/plans/${planId}/expenses/result`)
  return res.data.result
}

/**
 * 지출 내역 삭제
 * @param {Number} planId
 * @param {String} groupId
 */
export const deleteExpense = async (planId, groupId) => {
  const res = await axios.delete(`/api/v1/plans/${planId}/expenses/${groupId}`)
  return res.data
}
