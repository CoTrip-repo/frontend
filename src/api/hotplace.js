// src/api/hotplace.js
import axios from '@/api/axios'

// 최근 핫플레이스 게시글 (지금 뜨는 여행 이야기)
// params: { cursorId, size }
export const getRecentPosts = async (cursorId = null, size = 3) => {
  const params = { size }
  if (cursorId !== null && cursorId !== undefined) {
    params.cursorId = cursorId
  }

  const res = await axios.get('/api/v1/posts/recent', { params })

  const slice = res.data?.result

  if (!slice) {
    console.warn('getRecentPosts: unexpected response shape', res.data)
    return {
      content: [],
      hasNext: false,
      nextCursor: null,
    }
  }

  const { content = [], hasNext, nextCursor } = slice

  const mapped = content.map((post) => ({
    id: post.id,
    title: post.title,
    content: post.content,
    createdAt: post.createdAt,
    attractionId: post.attractionId,
    attractionName: post.attractionName,
    attractionAddress: post.attractionAddress,
    userId: post.userId,
    userName: post.userName,
    imageUrls: post.imageUrls || [],
  }))

  console.log('getRecentPosts raw:', res.data)
  console.log('getRecentPosts mapped:', mapped)

  return {
    content: mapped,
    hasNext: !!hasNext,
    nextCursor: nextCursor ?? null,
  }
}

// 특정 핫플레이스 게시글 조회 (ID로)
export const getPostById = async (postId) => {
  const res = await axios.get(`/api/v1/posts/${postId}`)

  const post = res.data?.result

  if (!post) {
    console.warn('getPostById: unexpected response shape', res.data)
    throw new Error('Post not found')
  }

  return {
    id: post.id,
    title: post.title,
    content: post.content,
    createdAt: post.createdAt,
    attractionId: post.attractionId,
    attractionName: post.attractionName,
    attractionAddress: post.attractionAddress,
    userId: post.userId,
    userName: post.userName,
    imageUrls: post.imageUrls || [],
  }
}

// 내가 작성한 핫플레이스 게시글 조회
export const getMyPosts = async (cursorId = null, size = 6) => {
  const params = { size }
  if (cursorId !== null && cursorId !== undefined) {
    params.cursorId = cursorId
  }

  const res = await axios.get('/api/v1/posts/me', { params })

  const slice = res.data?.result

  if (!slice) {
    console.warn('getMyPosts: unexpected response shape', res.data)
    return {
      content: [],
      hasNext: false,
      nextCursor: null,
    }
  }

  const { content = [], hasNext, nextCursor } = slice

  const mapped = content.map((post) => ({
    id: post.id,
    title: post.title,
    content: post.content,
    createdAt: post.createdAt,
    attractionId: post.attractionId,
    attractionName: post.attractionName,
    attractionAddress: post.attractionAddress,
    userId: post.userId,
    userName: post.userName,
    imageUrls: post.imageUrls || [],
  }))

  console.log('getMyPosts raw:', res.data)
  console.log('getMyPosts mapped:', mapped)

  return {
    content: mapped,
    hasNext: !!hasNext,
    nextCursor: nextCursor ?? null,
  }
}

// 핫플레이스 게시글 등록
export const createPost = async (postData) => {
  const { title, content, attractionId, kakaoPlaceData, imageUrls } = postData

  const requestBody = {
    title,
    content,
    attractionId,
    kakaoPlaceData: kakaoPlaceData || null,
    imageUrls: imageUrls || [],
  }

  const res = await axios.post('/api/v1/posts', requestBody)
  return res.data
}

// 핫플레이스 게시글 수정
export const updatePost = async (postId, postData) => {
  const { title, content, attractionId, kakaoPlaceData, imageUrls } = postData

  const requestBody = {
    title,
    content,
    attractionId,
    kakaoPlaceData: kakaoPlaceData || null,
    imageUrls: imageUrls || [],
  }

  const res = await axios.put(`/api/v1/posts/${postId}`, requestBody)
  return res.data
}

// 핫플레이스 게시글 삭제
export const deletePost = async (postId) => {
  const res = await axios.delete(`/api/v1/posts/${postId}`)
  return res.data
}
