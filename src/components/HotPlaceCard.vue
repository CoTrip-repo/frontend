<template>
  <article class="card cursor-pointer hover:shadow-lg transition-shadow" @click="handleClick">
    <div style="position: relative">
      <img
        :src="displayImage"
        @error="setDefaultImage"
        alt="hot place image"
        class="hotplace-img"
      />
    </div>
    <div class="card-body hotplace-body">
      <h3 class="card-title text-lg">{{ title }}</h3>
      <p class="card-desc text-sm text-sub line-clamp-2">
        {{ shortDescription }}
      </p>

      <div
        v-if="placeName"
        class="text-xs text-primary font-bold bg-primary-light inline-block px-2 py-1 rounded"
      >
        {{ placeName }}
      </div>

      <div class="card-footer">
        <div class="author-info">
          <span class="author-icon">👤</span>
          <span class="author-name">{{ author }}</span>
        </div>
        <span class="post-date">{{ date }}</span>
      </div>
    </div>
  </article>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getImageUrl, getDefaultImageUrl } from '@/utils/imageUtils'

const props = defineProps({
  id: Number,
  title: String,
  description: String,
  imageUrl: String,
  author: String,
  date: String,
  placeName: String,
})

const router = useRouter()

// 이벤트 emit 정의
const emit = defineEmits(['click'])

// 클릭 핸들러
const handleClick = () => {
  // 부모 컴포넌트에 이벤트 전달
  emit('click', props.id)
  
  // 부모가 @click 핸들러를 제공하지 않은 경우에만 라우터로 이동
  // (HomePage에서 사용할 때)
  // HotPlacePage에서는 @click="openDetail"을 제공하므로 라우터 이동 안 함
}

// 10자 제한 & 말줄임표 처리
const shortDescription = computed(() => {
  if (!props.description) return ''
  return props.description.length > 20
    ? props.description.slice(0, 20) + '  ...'
    : props.description
})

// 이미지 URL (비동기 로드)
const displayImage = ref(getDefaultImageUrl())

// 이미지 로드 함수
const loadImage = async (imageKey) => {
  if (!imageKey) {
    displayImage.value = getDefaultImageUrl()
    return
  }

  try {
    const imageUrl = await getImageUrl(imageKey)
    displayImage.value = imageUrl
  } catch (error) {
    console.error('이미지 로드 실패:', error)
    displayImage.value = getDefaultImageUrl()
  }
}

// 초기 로드
onMounted(() => {
  loadImage(props.imageUrl)
})

// imageUrl이 변경될 때마다 재로드
watch(
  () => props.imageUrl,
  (newVal) => {
    loadImage(newVal)
  },
)

const setDefaultImage = () => {
  displayImage.value = getDefaultImageUrl()
}
</script>

<style scoped>
.hotplace-img {
  width: 100%;
  height: 250px;
  object-fit: cover;
  border-radius: var(--radius-md);
}

.hotplace-body {
  display: flex;
  flex-direction: column;
  gap: 10px; /* tailwind의 gap-3와 동일 (12px) */
}

.hotplace-body > *:not(:last-child) {
  margin-bottom: 0;
}

/* Card Footer - Author & Date */
.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-sub);
}

.author-info {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-width: 0; /* flex 자식이 줄어들 수 있도록 */
  flex: 1;
}

.author-icon {
  flex-shrink: 0; /* 아이콘은 고정 크기 */
}

.author-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 120px; /* 최대 너비 제한 */
}

.post-date {
  flex-shrink: 0; /* 날짜는 항상 표시 */
  white-space: nowrap;
}
</style>
