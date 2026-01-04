// src/api/attraction.js
import axios from '@/api/axios'

const extractList = (res) => {
  const result = res.data?.result

  // 1) result가 바로 배열인 경우
  if (Array.isArray(result)) {
    return result
  }

  // 2) result 안에 data 배열이 있는 경우
  if (result && Array.isArray(result.data)) {
    return result.data
  }

  // 3) 안 맞으면 일단 로그 찍고 빈 배열
  console.warn('Unknown option response shape:', res.data)
  return []
}

// 1) 카테고리 목록
export const getContentTypeList = async () => {
  const res = await axios.get('/api/v1/attractions/content-type')
  const list = extractList(res)
  console.log('getContentTypeList ->', list)
  return list
}

// 2) 시·도 목록
export const getSidoList = async () => {
  const res = await axios.get('/api/v1/attractions/sido')
  const list = extractList(res)
  console.log('getSidoList ->', list)
  return list
}

// 3) 구·군 목록
export const getGugunList = async (sidoId) => {
  const res = await axios.get('/api/v1/attractions/gugun', { params: { sidoId } })
  const list = extractList(res)
  console.log('getGugunList ->', list)
  return list
}

// 4) 관광지 검색
// params: { contentTypeId, sidoId, gugunId, name, cursorId, size }
export const searchAttractions = async (params) => {
  const res = await axios.get('/api/v1/attractions', { params })

  const { content, hasNext, nextCursor } = res.data.result

  const mapped = content.map((item) => ({
    id: item.id,
    title: item.title,
    img: item.image1 || '/default.png',
    addr: item.addr1 || item.addr2 || '',
    category: item.contentTypeName || item.category || '기타',
    latitude: item.latitude,
    longitude: item.longitude,
    homepage: item.homepage || '-',
    overview: item.overview || '-',
  }))

  console.log('searchAttractions raw:', res.data)

  return {
    content: mapped,
    hasNext,
    nextCursor,
  }
}

// 관광지 이름 검색 API (커서 기반 페이지네이션)
export const searchAttractionsByName = async (name, cursorId = null, size = 5) => {
  const { data } = await axios.get('/api/v1/attractions/search', {
    params: { name, cursorId, size },
  })

  if (!data.isSuccess) {
    throw new Error(data.message || '관광지 검색 실패')
  }

  // result: SliceResponse<AttractionDto>
  // { content: [...], hasNext: boolean, nextCursor: Long }
  return data.result
}
