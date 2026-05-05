import { defineRouter } from '#q-app/wrappers'
import { createRouter, createMemoryHistory, createWebHistory, createWebHashHistory } from 'vue-router'
import routes from './routes'

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : (process.env.VUE_ROUTER_MODE === 'history' ? createWebHistory : createWebHashHistory)

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE)
  })

    Router.beforeEach((to, from, next) => {
    const loggedIn = !!localStorage.getItem('authToken')

    if (to.meta.requiresAuth && !loggedIn) {
      // User is not logged in, redirect to login page
      next({ path: '/login', query: { redirect: to.fullPath } })
    } else if (to.path === '/login' && loggedIn) {
      // If logged in, prevent going back to login page
      next('/')
    } else {
      next()
    }
  })

  return Router
})
