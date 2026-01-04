<template>
  <div class="container py-12">
    <div class="flex justify-between items-center mb-8">
      <div>
        <h1 class="text-2xl font-bold">작성한 글</h1>
        <p class="text-sub">내가 작성한 핫플레이스 게시글을 확인하세요.</p>
      </div>
    </div>

    <!-- 카드 영역 -->
    <div class="grid grid-cols-3 gap-8">
      <!-- 로딩 -->
      <template v-if="loading">
        <p class="col-span-3 text-sub text-sm">불러오는 중입니다...</p>
      </template>

      <!-- 에러 -->
      <template v-else-if="error">
        <p class="col-span-3 text-red-700 text-sm">{{ error }}</p>
      </template>

      <!-- 데이터 없음 -->
      <template v-else-if="myPosts.length === 0">
        <p class="col-span-3 text-sub text-sm">작성한 게시글이 없습니다.</p>
      </template>

      <!-- 실제 데이터 카드 -->
      <template v-else>
        <HotPlaceCard
          v-for="place in myPosts"
          :key="place.id"
          :title="place.title"
          :description="place.content"
          :image-url="place.imageUrls && place.imageUrls[0] ? place.imageUrls[0] : ''"
          :author="place.userName"
          :date="formatDate(place.createdAt)"
          :place-name="place.attractionName"
          @click="openDetail(place)"
        />
      </template>
    </div>

    <!-- 페이지네이션 -->
    <div class="pagination-wrapper flex justify-center items-center gap-3" v-if="pageCount > 1">
      <!-- 항상 '처음' 버튼만 -->
      <button class="pagination-nav" :disabled="!hasFirst" @click="goFirst">&lt;&lt; 처음</button>

      <!-- 왼쪽 ... -->
      <span v-if="showLeftEllipsis" class="pagination-ellipsis">...</span>

      <!-- 번호 버튼 -->
      <button
        v-for="pageIndex in visiblePageIndices"
        :key="pageIndex"
        @click="goToPage(pageIndex)"
        :class="[
          'pagination-link',
          pageIndex === currentPageIndex ? 'pagination-link--active' : '',
        ]"
      >
        {{ pageIndex + 1 }}
      </button>

      <!-- 오른쪽 ... -->
      <span v-if="showRightEllipsis" class="pagination-ellipsis">...</span>

      <!-- 다음 버튼 -->
      <button class="pagination-nav" :disabled="!hasNextPage" @click="goNext">다음 &gt;</button>
    </div>

    <!-- Detail Modal -->
    <MyPostDetailModal
      v-if="selectedHotPlace"
      :hot-place="selectedHotPlace"
      @close="closeDetail"
      @edit="handleEditFromDetail"
      @delete="handleDeleteFromDetail"
    />

    <!-- Edit/Write Modal (여기서는 수정용으로만 쓰임) -->
    <HotPlaceWriteModal
      v-if="showEditModal"
      :post-to-edit="postToEdit"
      @close="closeEditModal"
      @submit="onPostSaved"
    />

    <!-- Delete Confirm Modal -->
    <ConfirmModal
      v-model:show="showDeleteModal"
      type="danger"
      title="게시글 삭제"
      message="정말 삭제하시겠습니까? 삭제된 게시글은 복구할 수 없습니다."
      confirm-text="삭제하기"
      cancel-text="취소"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import HotPlaceCard from '../components/HotPlaceCard.vue'
import MyPostDetailModal from '../components/MyPostDetailModal.vue'
import HotPlaceWriteModal from '../components/HotPlaceWriteModal.vue'
import ConfirmModal from '../components/ConfirmModal.vue'
import { getMyPosts, deletePost } from '@/api/hotplace'

const PREFETCH_MAX_PAGES = 5 // 처음에 최대 5페이지까지 표시
const PAGE_SIZE = 6 // 한 페이지에 6개 (2 x 3)

// 페이지 단위 상태
const myPostsByPage = ref([]) // Array<Array<PostDto>>
const pageStartCursors = ref([null]) // 각 페이지 시작 cursorId (0페이지는 null)
const hasNextByPage = ref([])

// 현재 페이지 인덱스 (0 = 1페이지)
const currentPageIndex = ref(0)

// 로딩/에러 상태
const loading = ref(false)
const error = ref('')

// 수정/삭제 관련
const showEditModal = ref(false)
const postToEdit = ref(null)

const showDeleteModal = ref(false)
const postToDelete = ref(null)
const deleteLoading = ref(false)

// 모달 관련
const selectedHotPlace = ref(null)

// 현재 페이지에서 보여줄 데이터
const myPosts = computed(() => myPostsByPage.value[currentPageIndex.value] || [])

// 전체 "알고 있는" 페이지 수
const pageCount = computed(() => pageStartCursors.value.length)

// 날짜 포맷
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('ko-KR')
}

// 첫 페이지 + 커서 프리페치
const loadFirstPageWithPrefetch = async () => {
  loading.value = true
  error.value = ''

  try {
    const { content, hasNext, nextCursor } = await getMyPosts(null, PAGE_SIZE)

    myPostsByPage.value[0] = content
    hasNextByPage.value[0] = hasNext
    currentPageIndex.value = 0
    pageStartCursors.value = [null]

    if (hasNext && nextCursor) {
      pageStartCursors.value.push(nextCursor)
      prefetchNextPages(nextCursor, PREFETCH_MAX_PAGES - 1)
    }
  } catch (e) {
    console.error('Failed to load my posts:', e)
    error.value = '게시글을 불러오는데 실패했습니다.'
  } finally {
    loading.value = false
  }
}

// 다음 페이지 커서만 미리 구해두는 함수
const prefetchNextPages = async (startCursorId, maxAdditionalPages) => {
  let currentCursor = startCursorId
  let added = 0

  while (currentCursor && added < maxAdditionalPages) {
    try {
      const { hasNext, nextCursor } = await getMyPosts(currentCursor, PAGE_SIZE)

      if (!hasNext || !nextCursor) {
        break
      }

      pageStartCursors.value.push(nextCursor)

      currentCursor = nextCursor
      added += 1
    } catch (e) {
      console.error('Prefetch failed:', e)
      break
    }
  }
}

// 특정 페이지 로딩 (0-based index)
const loadPage = async (pageIndex) => {
  loading.value = true
  error.value = ''

  try {
    const cursorId = pageStartCursors.value[pageIndex] ?? null
    const { content, hasNext, nextCursor } = await getMyPosts(cursorId, PAGE_SIZE)

    myPostsByPage.value[pageIndex] = content
    hasNextByPage.value[pageIndex] = hasNext

    if (hasNext && nextCursor && pageStartCursors.value.length === pageIndex + 1) {
      pageStartCursors.value.push(nextCursor)
    }

    currentPageIndex.value = pageIndex
  } catch (e) {
    console.error('Failed to load my posts:', e)
    error.value = '게시글을 불러오는데 실패했습니다.'
  } finally {
    loading.value = false
  }
}

// 페이지 버튼 클릭
const goToPage = (index) => {
  if (index === currentPageIndex.value) return
  if (index < 0 || index >= pageStartCursors.value.length) return

  if (myPostsByPage.value[index]) {
    currentPageIndex.value = index
    return
  }

  loadPage(index)
}

// First / Next
const hasFirst = computed(() => currentPageIndex.value > 0)
const hasNextPage = computed(() => currentPageIndex.value < pageCount.value - 1)

const goFirst = () => {
  if (!hasFirst.value) return
  goToPage(0)
}

const goNext = () => {
  if (!hasNextPage.value) return
  goToPage(currentPageIndex.value + 1)
}

// 페이지네이션 표시용 인덱스
const visiblePageIndices = computed(() => {
  const total = pageCount.value
  const current = currentPageIndex.value
  const maxVisible = 5

  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i)
  }

  let start = current - 2
  let end = current + 2

  if (start < 0) {
    start = 0
    end = start + maxVisible - 1
  }

  if (end > total - 1) {
    end = total - 1
    start = end - maxVisible + 1
  }

  const result = []
  for (let i = start; i <= end; i += 1) {
    result.push(i)
  }
  return result
})

const showLeftEllipsis = computed(() => {
  return visiblePageIndices.value.length > 0 && visiblePageIndices.value[0] > 0
})

const showRightEllipsis = computed(() => {
  if (visiblePageIndices.value.length === 0) return false
  const last = visiblePageIndices.value[visiblePageIndices.value.length - 1]
  return last < pageCount.value - 1
})

// 상세 모달 열기/닫기
const openDetail = (place) => {
  selectedHotPlace.value = place
}

const closeDetail = () => {
  selectedHotPlace.value = null
}

// 수정/삭제 핸들러 (상세 모달에서 호출됨)
const handleEditFromDetail = () => {
  if (!selectedHotPlace.value) return
  postToEdit.value = selectedHotPlace.value // 현재 보고 있는 상세 게시글 정보를 넘김
  showEditModal.value = true
  closeDetail() // 상세 모달은 닫음 (선택 사항하지만 겹치는 것보다 나을 수 있음)
}

const handleDeleteFromDetail = () => {
  if (!selectedHotPlace.value) return
  postToDelete.value = selectedHotPlace.value
  showDeleteModal.value = true
  // 상세 모달은 유지할지 닫을지 결정 -> 삭제 확인 모달이 위에 뜨므로 유지해도 됨.
  // 하지만 삭제 성공하면 상세 모달도 닫아야 함.
}

const closeEditModal = () => {
  showEditModal.value = false
  postToEdit.value = null
}

const onPostSaved = () => {
  // 수정 완료 후 목록 갱신
  // 현재 페이지 다시 로드
  loadPage(currentPageIndex.value)
}

const confirmDelete = async () => {
  if (!postToDelete.value) return

  deleteLoading.value = true
  try {
    await deletePost(postToDelete.value.id)
    alert('게시글이 삭제되었습니다.')

    // 상세 모달 닫기 (만약 열려있다면)
    closeDetail()

    // 목록 갱신
    loadPage(currentPageIndex.value)
  } catch (e) {
    console.error('Failed to delete post:', e)
    alert('게시글 삭제에 실패했습니다.')
  } finally {
    deleteLoading.value = false
    postToDelete.value = null
  }
}

// 초기 로딩
onMounted(() => {
  loadFirstPageWithPrefetch()
})
</script>

<style scoped>
/* 카드와 페이지네이션 간격 */
.pagination-wrapper {
  margin-top: 60px;
  gap: 12px;
}

/* 페이지네이션: 기본 회색, hover 시 검은색, 현재 페이지는 검은색 + 볼드 */
.pagination-link,
.pagination-nav {
  border: none;
  background: transparent;
  padding: 0;
  font-size: 0.875rem;
  color: #9ca3af;
  cursor: pointer;
}

.pagination-link:hover,
.pagination-nav:hover {
  color: #111827;
}

.pagination-link--active {
  color: #111827;
  font-weight: 600;
}

.pagination-nav[disabled] {
  cursor: default;
  opacity: 0.4;
}

.pagination-ellipsis {
  font-size: 0.875rem;
  color: #9ca3af;
}
</style>
