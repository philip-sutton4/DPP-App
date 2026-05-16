<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated>
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="toggleLeftDrawer"
        />

        <q-toolbar-title>
          DPP Administrator Panel
        </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      bordered
    >
      <q-list>
        <q-item-label header>
          Actions
        </q-item-label>

        <EssentialLink
          v-for="link in linksList"
          :key="link.title"
          v-bind="link"
        />

        <q-item clickable @click="logout">
          <q-item-section avatar>
            <q-icon name="exit_to_app" />
          </q-item-section>
          <q-item-section>
            <div>Logout</div>
          </q-item-section>
        </q-item>
      </q-list>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import EssentialLink from 'components/EssentialLink.vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const linksList = [
  {
    title: 'Home',
    caption: 'Home page',
    icon: 'home',
    to: '/'
  },
  {
    title: 'Upload',
    caption: 'Upload documents',
    icon: 'upload',
    to: '/upload'
  },
  {
    title: 'QR',
    caption: 'Download QR codes',
    icon: 'qr_code',
    to: '/qr'
  },
  {
    title: 'Users',
    caption: 'User administration',
    icon: 'person',
    to: '/users'
  },
  {
    title: 'Settings',
    caption: 'Application settings',
    icon: 'settings',
    to: '/settings'
  },
  {
    title: 'Access rights',
    caption: 'Manage access rights',
    icon: 'security',
    to: '/access-rights'
  }
]

const leftDrawerOpen = ref(false)

function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value
}

function logout() {
  localStorage.removeItem('authToken')
  router.push('/login')
}
</script>
