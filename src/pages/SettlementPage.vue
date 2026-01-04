<template>
  <div class="container py-12">
    <div class="flex items-center gap-4 mb-8">
      <RouterLink :to="`/plan/${planId}`" class="btn btn-ghost">← 일정으로</RouterLink>
      <h1 class="font-bold text-lg">정산하기</h1>
    </div>

    <div class="flex gap-8 items-start">
      <div style="flex: 2">
        <div class="card mb-8">
          <div class="card-body">
            <h2 class="text-lg font-bold mb-4">지출 내역 추가</h2>

            <div class="grid grid-cols-2 gap-4 mb-4">
              <div class="form-group mb-0">
                <label class="form-label">날짜</label>
                <select v-model="form.plandayId" class="form-input">
                  <option disabled value="">날짜 선택</option>
                  <option v-for="(day, index) in planDays" :key="day.id" :value="day.id">
                    {{ index + 1 }}일차 ({{ day.date }})
                  </option>
                </select>
              </div>
              <div class="form-group mb-0">
                <label class="form-label">카테고리</label>
                <select v-model="form.category" class="form-input">
                  <option disabled value="">카테고리 선택</option>
                  <option v-for="(label, key) in categories" :key="key" :value="key">
                    {{ label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4 mb-4">
              <div class="form-group mb-0">
                <label class="form-label">금액</label>
                <input
                  v-model.number="form.amount"
                  type="number"
                  class="form-input"
                  placeholder="0"
                  min="0"
                />
              </div>
              <div class="form-group mb-0">
                <label class="form-label">내용 (최대 20자)</label>
                <input
                  v-model="form.description"
                  type="text"
                  class="form-input"
                  placeholder="예: 점심 (흑돼지)"
                  maxlength="20"
                />
              </div>
            </div>

            <div class="form-group mb-6">
              <label class="form-label">나누기 방식</label>
              <div class="split-option">
                <button class="split-btn" :class="{ active: splitType === 'n' }" @click="setSplitN">
                  1/N 나누기
                </button>
                <button
                  class="split-btn"
                  :class="{ active: splitType === 'custom' }"
                  @click="splitType = 'custom'"
                >
                  직접 선택
                </button>
              </div>

              <div v-show="splitType === 'custom'" class="user-select">
                <div
                  v-for="user in participants"
                  :key="user.userId"
                  class="user-chip"
                  :class="{ selected: form.targetUserIds.includes(user.userId) }"
                  @click="toggleUser(user.userId)"
                >
                  {{ user.nickname }}
                </div>
              </div>
            </div>

            <button
              class="btn btn-primary"
              style="width: 100%; padding: 0.875rem; font-size: 1rem"
              @click="handleSubmit"
              :disabled="isSubmitting"
            >
              {{ isSubmitting ? '저장 중...' : '+ 지출 내역 추가하기' }}
            </button>
          </div>
        </div>

        <div class="card">
          <div class="card-body">
            <h2 class="text-lg font-bold mb-8">지출 목록</h2>

            <table style="width: 100%; border-collapse: collapse; table-layout: fixed">
              <thead>
                <tr style="border-bottom: 1px solid var(--border); text-align: left">
                  <th class="py-2 text-sub font-medium" style="width: 90px">날짜</th>
                  <th class="py-2 text-sub font-medium" style="width: 70px">카테고리</th>
                  <th class="py-2 text-sub font-medium">내용</th>
                  <th class="py-2 text-sub font-medium" style="width: 100px">대상</th>
                  <th class="py-2 text-sub font-medium text-right" style="width: 100px">금액</th>
                  <th class="py-2" style="width: 60px"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="expenses.length === 0">
                  <td colspan="6" class="text-center text-sub" style="padding: 30px 0">
                    등록된 지출 내역이 없습니다.
                  </td>
                </tr>
                <tr
                  v-for="expense in expenses"
                  :key="expense.groupId"
                  style="border-bottom: 1px solid #f1f5f9"
                >
                  <td class="py-3 text-sm" style="white-space: nowrap">{{ expense.date }}</td>
                  <td class="py-3" style="white-space: nowrap">
                    <span class="badge badge-primary">{{
                      categories[expense.category] || expense.category
                    }}</span>
                  </td>
                  <td
                    class="py-3"
                    style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis"
                    :title="expense.description"
                  >
                    {{ expense.description }}
                  </td>
                  <td class="py-3">
                    <span class="text-sm text-sub">
                      {{ formatTargets(expense.targetNicknames) }}
                    </span>
                  </td>
                  <td class="py-3 text-right" style="white-space: nowrap">
                    {{ expense.expense.toLocaleString() }}원
                  </td>
                  <td class="py-3 text-right" style="white-space: nowrap">
                    <button
                      class="btn btn-ghost text-sm text-secondary"
                      @click="handleDelete(expense.groupId)"
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>

            <div v-if="hasNext" class="text-center mt-4">
              <button class="btn btn-outline btn-sm" @click="loadMore" :disabled="isLoadingMore">
                {{ isLoadingMore ? '로딩 중...' : '더 보기' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Result -->
      <div style="flex: 1">
        <div class="card" style="background: var(--primary); color: white">
          <div class="card-body" v-if="settlementResult">
            <h2 class="text-lg font-bold mb-4" style="color: white">정산 결과</h2>
            <div class="mb-6">
              <p class="text-sm mb-1" style="color: rgba(255, 255, 255, 0.8)">총 지출 금액</p>
              <p class="text-2xl font-bold">
                {{ settlementResult.totalAmount.toLocaleString() }}원
              </p>
            </div>

            <div class="bg-white text-main rounded-lg p-4 shadow-sm">
              <p class="font-bold mb-3 text-sm text-sub">개인별 부담금</p>
              <div
                v-for="share in settlementResult.shares"
                :key="share.userId"
                class="flex justify-between items-center mb-2 text-sm"
              >
                <span>{{ share.nickname }}</span>
                <span class="font-bold">{{ share.burdenAmount.toLocaleString() }}원</span>
              </div>
            </div>

            <div class="mt-4 text-center">
              <p class="text-sm" style="color: rgba(255, 255, 255, 0.8)">* 10원 단위 절삭</p>
            </div>
          </div>
          <div class="card-body text-center" v-else>
            <p style="color: rgba(255, 255, 255, 0.8)">정산 정보를 불러오는 중...</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getPlan } from '@/api/plan'
import { getPlanDays } from '@/api/planDay'
import { createExpense, getExpenseList, getExpenseResult, deleteExpense } from '@/api/expense'

const route = useRoute()
const planId = route.params.planId

// Data
const planDays = ref([])
const participants = ref([])
const expenses = ref([])
const settlementResult = ref(null)

const categories = {
  FOOD: '식비',
  TRANSPORT: '교통',
  ACCOMMODATION: '숙박',
  TOUR: '관광',
  ETC: '기타',
}

// Form
const splitType = ref('custom') // 'n' | 'custom'
const form = ref({
  plandayId: '',
  category: '',
  amount: null,
  description: '',
  targetUserIds: [],
})

// Pagination
const cursor = ref(null)
const hasNext = ref(false)
const isLoadingMore = ref(false)
const isSubmitting = ref(false)

// Init
onMounted(async () => {
  if (!planId) {
    alert('잘못된 접근입니다.')
    return
  }
  await Promise.all([fetchPlanInfo(), fetchExpenses(true), fetchResult()])
})

const fetchPlanInfo = async () => {
  try {
    const days = await getPlanDays(planId)
    planDays.value = days.sort((a, b) => new Date(a.date) - new Date(b.date))

    const plan = await getPlan(planId)
    if (plan.users) {
      participants.value = plan.users
      form.value.targetUserIds = []
    } else {
      console.warn('User list not found in plan details', plan)
    }
  } catch (e) {
    console.error('Failed to fetch plan info', e)
  }
}

const fetchExpenses = async (reset = false) => {
  if (reset) {
    cursor.value = null
    expenses.value = []
  }

  try {
    const res = await getExpenseList(planId, cursor.value, 5) // size 5
    const newExpenses = res.content
    if (reset) {
      expenses.value = newExpenses
    } else {
      expenses.value = [...expenses.value, ...newExpenses]
    }

    hasNext.value = res.hasNext
    if (res.nextCursor) {
      cursor.value = res.nextCursor
    } else if (newExpenses.length > 0) {
    }
  } catch (e) {
    console.error('Failed to fetch expenses', e)
  }
}

const loadMore = async () => {
  if (!hasNext.value) return
  isLoadingMore.value = true
  await fetchExpenses(false)
  isLoadingMore.value = false
}

const fetchResult = async () => {
  try {
    const res = await getExpenseResult(planId)
    settlementResult.value = res
  } catch (e) {
    console.error('Failed to fetch results', e)
  }
}

const setSplitN = () => {
  splitType.value = 'n'
  form.value.targetUserIds = participants.value.map((u) => u.userId)
}

const toggleUser = (userId) => {
  const list = form.value.targetUserIds
  if (list.includes(userId)) {
    form.value.targetUserIds = list.filter((id) => id !== userId)
  } else {
    form.value.targetUserIds.push(userId)
  }
}

const handleSubmit = async () => {
  if (!validateForm()) return

  isSubmitting.value = true
  try {
    await createExpense(planId, form.value)
    const currentDay = form.value.plandayId
    form.value = {
      plandayId: currentDay,
      category: '',
      amount: null,
      description: '',
      targetUserIds: [],
    }
    splitType.value = 'custom'

    // Refresh
    await fetchExpenses(true)
    await fetchResult()
  } catch {
    alert('지출 등록에 실패했습니다.')
  } finally {
    isSubmitting.value = false
  }
}

const handleDelete = async (groupId) => {
  if (!confirm('정말 삭제하시겠습니까?')) return
  try {
    await deleteExpense(planId, groupId)
    await fetchExpenses(true) // Reload list
    await fetchResult()
  } catch {
    alert('삭제 실패')
  }
}

const validateForm = () => {
  if (!form.value.plandayId) {
    alert('날짜를 선택해주세요.')
    return false
  }
  if (!form.value.category) {
    alert('카테고리를 선택해주세요.')
    return false
  }
  if (!form.value.amount || form.value.amount <= 0) {
    alert('유효한 금액을 입력해주세요.')
    return false
  }
  if (!form.value.description) {
    alert('내용을 입력해주세요.')
    return false
  }
  if (form.value.targetUserIds.length === 0) {
    alert('최소 1명의 대상이 필요합니다.')
    return false
  }
  return true
}

const formatTargets = (nicknames) => {
  if (!nicknames || nicknames.length === 0) return '-'
  if (nicknames.length === participants.value.length && participants.value.length > 0) {
    return '전원'
  }
  return nicknames.join(', ')
}

// Watchers
// Ensure 1/N is maintained if participants load late
watch(participants, (newVal) => {
  if (splitType.value === 'n' && newVal.length > 0) {
    form.value.targetUserIds = newVal.map((u) => u.userId)
  }
})
</script>

<style scoped>
.split-option {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.split-btn {
  flex: 1;
  padding: 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: white;
  color: var(--text-sub);
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.split-btn.active {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

.user-select {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
  flex-wrap: wrap;
}

.user-chip {
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  font-size: 0.875rem;
  cursor: pointer;
  background: white;
  transition: all 0.2s;
}

.user-chip.selected {
  background: var(--primary-light);
  color: white;
  border-color: var(--primary-light);
}

</style>
