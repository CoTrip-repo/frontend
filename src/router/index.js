import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomePage,
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('../pages/SearchPage.vue'),
  },
  {
    path: '/hotplace/:id?',
    name: 'hotplace',
    component: () => import('../pages/HotPlacePage.vue'),
  },
  {
    path: '/schedules',
    name: 'schedules',
    component: () => import('../pages/SchedulesPage.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../pages/LoginPage.vue'),
  },
  {
    path: '/signup',
    name: 'signup',
    component: () => import('../pages/SignupPage.vue'),
  },
  {
    path: '/mypage',
    name: 'mypage',
    component: () => import('../pages/MyPage.vue'),
  },
  {
    path: '/my-posts',
    name: 'my-posts',
    component: () => import('../pages/MyPostsPage.vue'),
  },
  {
    path: '/plan/:planId?',
    name: 'plan',
    component: () => import('../pages/PlanPage.vue'),
  },
  {
    path: '/ai-recommendation',
    name: 'ai-recommendation',
    component: () => import('../pages/AIRecommendationPage.vue'),
  },
  {
    path: '/plan/:planId/settlement',
    name: 'settlement',
    component: () => import('../pages/SettlementPage.vue'),
  },
  {
    path: '/auth/callback',
    name: 'auth-callback',
    component: () => import('../pages/OAuthCallback.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  const accessToken = localStorage.getItem('accessToken')
  const isAuthenticated = !!accessToken

  const protectedRoutes = ['/mypage', '/my-posts', '/schedules', '/plan', '/settlement']

  const requiresAuth = protectedRoutes.some((route) => to.path.startsWith(route))

  if (requiresAuth && !isAuthenticated) {
    next('/login')
  } else if ((to.path === '/login' || to.path === '/signup') && isAuthenticated) {
    next('/')
  } else {
    next()
  }
})

export default router
