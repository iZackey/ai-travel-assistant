import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'home', component: () => import('../views/Home.vue'), meta: { showTabbar: true } },
  { path: '/detail', name: 'detail', component: () => import('../views/Detail.vue'), meta: { showTabbar: false } },
  { path: '/chat', name: 'chat', component: () => import('../views/Chat.vue'), meta: { showTabbar: false } },
  { path: '/profile', name: 'profile', component: () => import('../views/Profile.vue'), meta: { showTabbar: true } },
]

const router = createRouter({ history: createWebHistory(), routes })
export default router
