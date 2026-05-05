<template>
  <q-layout view="hHh lpR fFf" >
    <!-- No header, no footer, just the login page content -->
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script>
export default {
  name: 'LoginLayout'
};
</script>

<style scoped>
.q-layout {
  background-image: url('assets/bg_login.jpg'); /* Replace with your image */
  background-size: cover;
  background-position: center;
  background-attachment: fixed; /* Parallax effect */
  min-height: 100vh;
}
</style>




