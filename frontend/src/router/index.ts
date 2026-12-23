// One address per screen. An address says which screen, never what the citizen
// answered: no params, query or hash. The answers live in memory (useCase), and
// its guard sends a step that has nothing to show back to the start of the form.
import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import HowView from '@/views/HowView.vue'
import ProjectView from '@/views/ProjectView.vue'
import QuestionsView from '@/views/QuestionsView.vue'
import ResultView from '@/views/ResultView.vue'
import ReviewView from '@/views/ReviewView.vue'
import SizeView from '@/views/SizeView.vue'
import SourcesView from '@/views/SourcesView.vue'
import WorkView from '@/views/WorkView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** i18n key of the browser tab title. Home has none and shows only the app's name. */
    title?: string
    /** Lies beside the services: the citizen can return to where they were. */
    info?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/work', name: 'work', component: WorkView, meta: { title: 'home.serviceShort' } },
  { path: '/questions', name: 'questions', component: QuestionsView, meta: { title: 'chat.crumb' } },
  { path: '/project', name: 'project', component: ProjectView, meta: { title: 'steps.project' } },
  { path: '/size', name: 'size', component: SizeView, meta: { title: 'steps.size' } },
  { path: '/review', name: 'review', component: ReviewView, meta: { title: 'steps.review' } },
  { path: '/result', name: 'result', component: ResultView, meta: { title: 'steps.result' } },
  { path: '/how-to-use', name: 'how', component: HowView, meta: { title: 'nav.how', info: true } },
  { path: '/data-sources', name: 'sources', component: SourcesView, meta: { title: 'nav.sources', info: true } },
  { path: '/:unknown(.*)*', redirect: { name: 'home' } },
]

/** Tests pass their own memory history. */
export const createAppRouter = (history: RouterHistory = createWebHistory()) => createRouter({ history, routes })
