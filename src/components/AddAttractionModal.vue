<template>
  <Teleport to="body">
    <div v-if="show" class="modal-overlay" @click.self="$emit('close')">
      <div class="modal-content">
        <div class="modal-header">
          <h3 class="modal-title">일정 추가</h3>
          <button @click="$emit('close')" class="btn-close">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <!-- Day Selection -->
          <div v-if="planDays && planDays.length > 0" class="form-section">
            <label class="form-label">날짜 선택</label>
            <select v-model="selectedDayId" class="form-select w-full">
              <option v-for="day in planDays" :key="day.id" :value="day.id">
                {{ day.dayNumber }}일차 ({{ day.date }})
              </option>
            </select>
          </div>

          <!-- Preselected Attraction Display -->
          <div v-if="preselectedAttraction" class="form-section">
            <label class="form-label">선택된 장소</label>
            <div class="selected-card">
              <div class="selected-card-title">{{ preselectedAttraction.name }}</div>
              <div class="selected-card-desc">{{ preselectedAttraction.address }}</div>
            </div>
          </div>

          <!-- Search (only if no preselected) -->
          <div v-else>
            <div class="form-section">
              <label class="form-label">장소 검색</label>
              <div class="search-wrapper">
                <input
                  v-model="searchQuery"
                  @input="handleSearch"
                  type="text"
                  placeholder="장소 이름을 입력하세요"
                  class="form-input search-input"
                />
                <div v-if="isSearching" class="search-spinner"></div>
              </div>
            </div>

            <!-- Search Results -->
            <div v-if="searchResults.length > 0" class="search-results">
              <div
                v-for="result in searchResults"
                :key="result.id"
                :class="['result-card', selectedAttraction?.id === result.id ? 'selected' : '']"
                @click="selectedAttraction = result"
              >
                <div class="result-info">
                  <div class="result-name">{{ result.placeName }}</div>
                  <div class="result-addr">{{ result.addressName }}</div>
                </div>
                <div v-if="selectedAttraction?.id === result.id" class="check-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              </div>
            </div>

            <div
              v-else-if="searchQuery && !isSearching && searchResults.length === 0"
              class="no-results"
            >
              검색 결과가 없습니다.
            </div>
          </div>

          <!-- Time Selection -->
          <div class="form-section">
            <label class="form-label">시간</label>
            <div class="time-picker-grid">
              <div
                v-for="time in timeOptions"
                :key="time"
                :class="['time-option', selectedTime === time ? 'selected' : '']"
                @click="selectedTime = time"
              >
                {{ time }}
              </div>
            </div>
          </div>

          <!-- Content -->
          <div class="form-section">
            <label class="form-label"
              >메모 <span class="text-xs text-sub font-normal">(선택)</span></label
            >
            <textarea
              v-model="content"
              placeholder="메모를 입력하세요"
              class="form-textarea"
              rows="3"
            ></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="$emit('close')" class="btn btn-ghost">취소</button>
          <button @click="handleAdd" :disabled="!canAdd" class="btn btn-primary">일정 추가</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { searchKakaoPlaces } from '@/api/kakao'

const props = defineProps({
  show: Boolean,
  planDayId: Number,
  planDays: Array,
  preselectedAttraction: Object,
})

const emit = defineEmits(['close', 'add'])

const searchQuery = ref('')
const searchResults = ref([])
const selectedAttraction = ref(null)
const selectedDayId = ref(null)
const selectedTime = ref('09:00')
const content = ref('')
const isSearching = ref(false)

const canAdd = computed(() => {
  return props.preselectedAttraction || selectedAttraction.value
})

watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      selectedDayId.value = props.planDayId
      if (!props.preselectedAttraction) {
        searchQuery.value = ''
        searchResults.value = []
        selectedAttraction.value = null
      }
      selectedTime.value = '09:00'
      content.value = ''
    }
  },
)

const timeOptions = computed(() => {
  const options = []
  for (let hour = 0; hour < 24; hour++) {
    for (let min of [0, 30]) {
      const h = String(hour).padStart(2, '0')
      const m = String(min).padStart(2, '0')
      options.push(`${h}:${m}`)
    }
  }
  return options
})

let searchTimeout = null
const handleSearch = async () => {
  if (searchTimeout) clearTimeout(searchTimeout)

  if (!searchQuery.value || searchQuery.value.length < 2) {
    searchResults.value = []
    return
  }

  searchTimeout = setTimeout(async () => {
    try {
      isSearching.value = true
      const results = await searchKakaoPlaces(searchQuery.value)
      searchResults.value = results
    } catch (error) {
      console.error('카카오 검색 실패:', error)
      searchResults.value = []
    } finally {
      isSearching.value = false
    }
  }, 300)
}

const handleAdd = () => {
  if (!canAdd.value) return

  const dayId = selectedDayId.value || props.planDayId

  if (props.preselectedAttraction) {
    emit('add', {
      planDayId: dayId,
      attractionId: props.preselectedAttraction.attraction_id,
      kakaoPlaceData: null,
      time: selectedTime.value,
      content: content.value || null,
    })
  } else if (selectedAttraction.value) {
    emit('add', {
      planDayId: dayId,
      attractionId: null,
      kakaoPlaceData: selectedAttraction.value,
      time: selectedTime.value,
      content: content.value || null,
    })
  }

  // Reset handled by watch(show) mostly, but good to clean up
  searchQuery.value = ''
  searchResults.value = []
  selectedAttraction.value = null
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 23, 42, 0.5); /* Modern dark overlay */
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  transition: opacity 0.3s ease;
}

.modal-content {
  background: #ffffff;
  border-radius: 24px;
  width: 90%;
  max-width: 480px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  overflow: hidden;
}

@keyframes modalSlideUp {
  from {
    transform: translateY(40px) scale(0.95);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

.modal-header {
  padding: 1.5rem 1.5rem 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border);
  background: #ffffff;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-main);
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-sub);
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 50%;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  background-color: #f1f5f9;
  color: var(--text-main);
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-section {
  margin-bottom: 0;
}

.form-section:last-child {
  margin-bottom: 0;
}

.form-label {
  display: block;
  font-size: 0.925rem;
  font-weight: 600;
  color: var(--text-main);
  margin-bottom: 0.5rem;
}

.form-input,
.form-select,
.form-textarea {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: 12px;
  font-size: 1rem;
  background-color: #f8fafc;
  transition: all 0.2s;
  color: var(--text-main);
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--primary);
  background-color: #ffffff;
  box-shadow: 0 0 0 4px rgba(15, 118, 110, 0.1);
}

.form-textarea {
  resize: none;
  line-height: 1.5;
}

/* Custom Time Picker Grid */
.time-picker-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.375rem;
  max-height: 180px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 0.5rem;
  background: #f8fafc;
  border: 1px solid var(--border);
  border-radius: 12px;
}

.time-option {
  padding: 0.4rem 0.25rem;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-main);
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;
  min-width: 0;
}

.time-option:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.time-option.selected {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
  font-weight: 600;
}

/* Search Results Cards */
.search-wrapper {
  position: relative;
}

.search-results {
  margin-bottom: 0;
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: #ffffff;
}

.result-card {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  transition: background-color 0.2s;
}

.result-card:last-child {
  border-bottom: none;
}

.result-card:hover {
  background-color: #f8fafc;
}

.result-card.selected {
  background-color: rgba(15, 118, 110, 0.05);
  border-left: 3px solid var(--primary);
}

.result-info {
  flex: 1;
  min-width: 0; /* Text truncation support */
}

.result-name {
  font-weight: 600;
  color: var(--text-main);
  font-size: 0.95rem;
  margin-bottom: 0.125rem;
}

.result-addr {
  color: var(--text-sub);
  font-size: 0.8rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.check-icon {
  color: var(--primary);
  margin-left: 0.75rem;
}

.no-results {
  text-align: center;
  padding: 2rem;
  color: var(--text-sub);
  font-size: 0.9rem;
  background: #f8fafc;
  border-radius: 12px;
  margin-top: 0.5rem;
}

/* Preselected Card */
.selected-card {
  background: rgba(15, 118, 110, 0.05);
  border: 1px dashed var(--primary);
  border-radius: 12px;
  padding: 1rem;
}

.selected-card-title {
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 0.25rem;
}

.selected-card-desc {
  font-size: 0.875rem;
  color: var(--text-sub);
}

.modal-footer {
  padding: 1.25rem 1.5rem;
  background: #ffffff;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-ghost {
  background: transparent;
  color: var(--text-sub);
  border: none;
}

.btn-ghost:hover {
  background: #f1f5f9;
  color: var(--text-main);
}

.btn-primary {
  background: var(--primary);
  color: white;
  border: none;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-light);
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
